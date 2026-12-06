import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Security Firewall: Rate Limiter, Same-Origin Check & Input Sanitization ---
interface RateBucket {
  timestamps: number[];
}

const apiRateBuckets = new Map<string, RateBucket>();
const aiRateBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(
  store: Map<string, RateBucket>,
  key: string,
  windowMs: number,
  maxRequests: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = store.get(key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    store.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  store.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

setInterval(() => {
  const cutoff = Date.now() - 120_000;
  for (const [k, v] of apiRateBuckets.entries()) {
    v.timestamps = v.timestamps.filter((t) => t > cutoff);
    if (v.timestamps.length === 0) apiRateBuckets.delete(k);
  }
  for (const [k, v] of aiRateBuckets.entries()) {
    v.timestamps = v.timestamps.filter((t) => t > cutoff);
    if (v.timestamps.length === 0) aiRateBuckets.delete(k);
  }
}, 60_000).unref();

const DANGEROUS_PATTERNS = [
  /<\s*script\b/i,
  /javascript\s*:/i,
  /on(?:error|load|click|mouseover|focus)\s*=/i,
  /data\s*:\s*text\/html/i,
  /\0/,
];

function sanitizeJsonPayload(value: unknown, depth = 0): { clean: unknown; blocked: boolean } {
  if (depth > 6) return { clean: null, blocked: true };
  if (value === null || value === undefined) return { clean: value, blocked: false };

  if (typeof value === 'string') {
    for (const pattern of DANGEROUS_PATTERNS) {
      if (pattern.test(value)) {
        return { clean: null, blocked: true };
      }
    }
    return { clean: value, blocked: false };
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return { clean: value, blocked: false };
  }

  if (Array.isArray(value)) {
    if (value.length > 100) return { clean: null, blocked: true };
    const nextArr: unknown[] = [];
    for (const item of value) {
      const res = sanitizeJsonPayload(item, depth + 1);
      if (res.blocked) return { clean: null, blocked: true };
      nextArr.push(res.clean);
    }
    return { clean: nextArr, blocked: false };
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const cleanObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        return { clean: null, blocked: true };
      }
      const res = sanitizeJsonPayload(v, depth + 1);
      if (res.blocked) return { clean: null, blocked: true };
      cleanObj[k] = res.clean;
    }
    return { clean: cleanObj, blocked: false };
  }

  return { clean: null, blocked: true };
}

function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
}

function apiFirewallMiddleware(req: Request, res: Response, next: NextFunction) {
  const ip = getClientIp(req);

  const generalCheck = checkRateLimit(apiRateBuckets, ip, 60_000, 45);
  if (!generalCheck.allowed) {
    res.setHeader('Retry-After', String(generalCheck.retryAfterSec));
    return res.status(429).json({
      error: 'Demasiadas solicitudes seguidas. Espera unos segundos antes de intentar de nuevo.',
      reason: 'rate_limit_exceeded',
    });
  }

  // CSRF / External-Origin guard: block cross-origin browser requests from foreign domains
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({
          error: 'Origen externo bloqueado por el firewall.',
          reason: 'forbidden_origin',
        });
      }
    } catch {
      return res.status(403).json({
        error: 'Cabecera de origen inválida.',
        reason: 'invalid_origin',
      });
    }
  }

  if (req.method === 'POST') {
    const aiCheck = checkRateLimit(aiRateBuckets, `${ip}:${req.path}`, 60_000, 16);
    if (!aiCheck.allowed) {
      res.setHeader('Retry-After', String(aiCheck.retryAfterSec));
      return res.status(429).json({
        error: 'Límite temporal de solicitudes de IA alcanzado. Inténtalo en unos segundos.',
        reason: 'ai_rate_limit_exceeded',
      });
    }

    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'Formato inválido. Se requiere application/json.' });
    }

    const sanitized = sanitizeJsonPayload(req.body);
    if (sanitized.blocked) {
      return res.status(400).json({
        error: 'La solicitud contiene caracteres o estructuras bloqueadas por seguridad.',
        reason: 'firewall_blocked_payload',
      });
    }
    req.body = sanitized.clean;
  }

  return next();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; reason: string; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();

  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      status: 403,
      reason: 'paid_key_required',
      message: 'Este modelo visual requiere una clave Gemini con facturación habilitada en Settings > Secrets.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      reason: 'quota_exceeded',
      message: 'Cuota temporal de generación de IA alcanzada. Intenta nuevamente en un momento.',
    };
  }
  return {
    status: 502,
    reason: 'upstream_ai_error',
    message: 'No se pudo completar la generación con la IA en este momento. Inténtalo otra vez.',
  };
}

async function resolveImageToInlineData(imageUrl: string): Promise<{ mimeType: string; data: string } | null> {
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return null;
    if (match[2].length > 9_000_000) return null;
    return { mimeType: match[1] || 'image/jpeg', data: match[2] };
  }

  if (imageUrl.startsWith('https://')) {
    try {
      const parsed = new URL(imageUrl);
      const allowedHosts = ['images.unsplash.com', 'firebasestorage.googleapis.com', 'lh3.googleusercontent.com'];
      if (!allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`))) {
        return null;
      }
      const resp = await fetch(imageUrl);
      if (!resp.ok) return null;
      const mimeType = resp.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
      if (!mimeType.startsWith('image/')) return null;
      const arrayBuffer = await resp.arrayBuffer();
      if (arrayBuffer.byteLength > 8_000_000) return null;
      const data = Buffer.from(arrayBuffer).toString('base64');
      return { mimeType, data };
    } catch {
      return null;
    }
  }

  return null;
}

const ARCHETYPE_ENGLISH_DIRECTIVES: Record<string, string> = {
  drip: 'DRIP streetwear aesthetic: heavyweight boxy hoodie or statement varsity/bomber jacket, stacked cargo trousers or distressed street denim, standout retro sneakers, subtle chain necklace and clean cap',
  y2k: 'Y2K 2000s urban revival aesthetic: fitted ribbed baby tee or leather racing jacket, wide-leg washed 2000s denim or parachute cargo pants, retro chunky runner sneakers, wraparound sunglasses',
  baggy: 'BAGGY 90s skate aesthetic: ultra-relaxed dropped-shoulder boxy tee layered over long sleeves or oversized crewneck, wide-leg baggy carpenter denim, puffy skate sneakers',
  urbano: 'Contemporary URBANO streetstyle: clean overshirt or bomber jacket over heavyweight cotton tee, straight relaxed denim or tailored cargo, crisp court sneakers',
  techwear: 'Functional TECHWEAR look: weatherproof technical shell jacket, articulated utility cargo trousers with subtle straps, rugged trail-running sneakers',
  minimal: 'Clean MINIMAL editorial look: relaxed structured blazer or fine knit sweater, wide tailored trousers with sharp drape, minimalist court sneakers or loafers',
  vintage: 'VINTAGE 90s thrift archive aesthetic: worn patina leather or suede jacket, vintage washed cotton tee, medium-rise straight retro denim, leather boots or retro low sneakers',
  old_money: 'OLD MONEY heritage casual look: fine knit polo or crisp linen shirt, pleated tailored chinos, suede loafers, classic understated sunglasses',
};

const ARCHETYPE_SPANISH_GUIDES: Record<string, string> = {
  drip: 'Drip urbano: hoodies heavyweight o chaqueta varsity/bomber, pantalones cargo stacked o denim lavado con caída sobre zapatillas llamativas y accesorio cadena/gorra.',
  y2k: 'Y2K dosmilero: chaqueta racing o top ajustado, jeans anchos tiro medio o pantalón paracaídas, zapatillas chunky estilo 2000 y gafas estrechas/envolventes.',
  baggy: 'Baggy 90s: polera o polerón boxy de hombros caídos, jeans carpenter muy holgados de pierna ancha y zapatillas skate acolchadas.',
  urbano: 'Urbano moderno: sobrecamisa o bomber equilibrada, polera algodón grueso, pantalón recto o cargo limpio y sneakers urbanos.',
  techwear: 'Techwear funcional: cortavientos técnico impermeable, pantalón utilitario multibolsillo y zapatillas estilo trail running.',
  minimal: 'Minimalista limpio: blazer relajado o tejido fino sin estampados ruidosos, pantalón sastre fluido y calzado de líneas puras.',
  vintage: 'Vintage 90s: cazadora de cuero envejecido o denim vintage rescatado, camiseta lavada y calzado retro.',
  old_money: 'Old Money clásico: polo de punto o camisa de lino respirable, pantalón con pinzas y mocasines clásicos.',
};

const LIVE_SCENE_VARIATIONS = [
  'standing relaxed on a sunlit concrete sidewalk beside clean modernist architecture, three-quarter angle natural walking stride',
  'candid full-body streetstyle pose near a warm stone loft courtyard in crisp golden hour light',
  'standing effortlessly at a wide urban pedestrian plaza with crisp shadows, 50mm fashion editorial lens',
  'mid-step street lookbook shot on a clean city avenue with warm natural daylight',
  'relaxed editorial stance outside a sunlit corner cafe terrace, authentic fabric drape and realistic texture',
];

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '12mb' }));
  app.use('/api', apiFirewallMiddleware);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, firewall: 'active' });
  });

  // 1. Visual Garment Scanner Endpoint
  app.post('/api/analyze-garment', async (req, res) => {
    try {
      const { imageUrl } = req.body as { imageUrl?: unknown };
      if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.length > 10_000_000) {
        return res.status(400).json({ error: 'imageUrl válido es requerido' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.json({ result: null, reason: 'no_api_key' });
      }

      const inlineImage = await resolveImageToInlineData(imageUrl);
      if (!inlineImage) {
        return res.json({ result: null, reason: 'invalid_image_format' });
      }

      const prompt = `Observa con atención la fotografía y analiza únicamente la PRENDA DE VESTIR, CALZADO o ACCESORIO principal que aparece en la imagen (ignora fondo, pared, suelo o piel).
Determina automáticamente:
1. "type": uno exacto de: "superior", "inferior", "abrigo", "calzado", "vestido", "accesorio".
2. "colorFamily": color predominante EXACTO DE LA PRENDA entre: "Blanco", "Negro", "Azul", "Beige", "Gris", "Marrón", "Verde", "Rojo", "Amarillo", "Rosa", "Multicolor".
3. "colorHex": HEX exacto (#RRGGBB).
4. "secondaryColorHex": HEX armonizado (#RRGGBB).
5. "name": nombre corto y natural en español de la prenda.
6. "typeName": subtipo concreto en español.
7. "brand": marca visible o "".
8. "material": material textil probable en español.
9. "occasions": lista entre ["casual", "oficina", "elegante", "cita", "deportivo", "fiesta"].
10. "season": lista entre ["primavera", "verano", "otono", "invierno"].
11. "tags": 3 a 5 etiquetas cortas en minúsculas.
12. "stylingTips": 2 consejos breves en español sobre cómo combinarla.
13. "confidence": entero 88-99.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [{ inlineData: inlineImage }, { text: prompt }],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              type: {
                type: Type.STRING,
                enum: ['superior', 'inferior', 'abrigo', 'calzado', 'vestido', 'accesorio'],
              },
              typeName: { type: Type.STRING },
              brand: { type: Type.STRING },
              colorFamily: {
                type: Type.STRING,
                enum: ['Blanco', 'Negro', 'Azul', 'Beige', 'Gris', 'Marrón', 'Verde', 'Rojo', 'Amarillo', 'Rosa', 'Multicolor'],
              },
              colorHex: { type: Type.STRING },
              secondaryColorHex: { type: Type.STRING },
              material: { type: Type.STRING },
              occasions: { type: Type.ARRAY, items: { type: Type.STRING } },
              season: { type: Type.ARRAY, items: { type: Type.STRING } },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              stylingTips: { type: Type.ARRAY, items: { type: Type.STRING } },
              confidence: { type: Type.INTEGER },
            },
            required: [
              'name', 'type', 'typeName', 'brand', 'colorFamily', 'colorHex',
              'secondaryColorHex', 'material', 'occasions', 'season', 'tags', 'stylingTips', 'confidence',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      if (!rawText) return res.json({ result: null, reason: 'empty_response' });

      const parsed = JSON.parse(rawText);
      return res.json({
        result: {
          ...parsed,
          brand: typeof parsed?.brand === 'string' ? parsed.brand.trim() : '',
        },
        source: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.warn('Visual garment analysis fallback:', classified.reason);
      return res.json({ result: null, reason: 'api_fallback' });
    }
  });

  // 1b. Personal Colorimetry Photo Analysis Endpoint
  app.post('/api/analyze-colorimetry', async (req, res) => {
    try {
      const { imageUrl } = req.body as { imageUrl?: unknown };
      if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.length > 10_000_000) {
        return res.status(400).json({ error: 'imageUrl válido es requerido' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          result: null,
          reason: 'no_api_key',
          message: 'Motor de visión sin clave configurada en Settings > Secrets.',
        });
      }

      const inlineImage = await resolveImageToInlineData(imageUrl);
      if (!inlineImage) {
        return res.status(400).json({ error: 'Formato de imagen no válido' });
      }

      const prompt = `Eres un asesor experto en colorimetría personal y estilismo.
Observa el rostro, cuello o muñeca en la fotografía (con luz natural disponible) y analiza:
1. "undertone": UNO de: "frio", "calido", "neutro", "oliva".
2. "contrast": UNO de: "alto", "medio", "bajo".
3. "season": UNO de: "invierno", "verano", "otono", "primavera".
4. "seasonLabel": nombre legible en español (ej. "Invierno Profundo", "Otoño Cálido").
5. "undertoneLabel": descripción corta del subtono.
6. "skinToneLabel": descripción respetuosa y precisa de la tonalidad observada en español.
7. "palette": 5 códigos HEX (#RRGGBB) de ropa que iluminen su rostro.
8. "bestColorFamilies": 3 a 5 familias exactas de: "Blanco", "Negro", "Azul", "Beige", "Gris", "Marrón", "Verde", "Rojo", "Amarillo", "Rosa".
9. "avoidHint": 1 frase breve con tonos a moderar cerca del rostro.
10. "advice": 1 o 2 frases prácticas en español.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [{ inlineData: inlineImage }, { text: prompt }],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              season: { type: Type.STRING, enum: ['invierno', 'verano', 'otono', 'primavera'] },
              seasonLabel: { type: Type.STRING },
              undertone: { type: Type.STRING, enum: ['frio', 'calido', 'neutro', 'oliva'] },
              undertoneLabel: { type: Type.STRING },
              contrast: { type: Type.STRING, enum: ['alto', 'medio', 'bajo'] },
              skinToneLabel: { type: Type.STRING },
              palette: { type: Type.ARRAY, items: { type: Type.STRING } },
              bestColorFamilies: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  enum: ['Blanco', 'Negro', 'Azul', 'Beige', 'Gris', 'Marrón', 'Verde', 'Rojo', 'Amarillo', 'Rosa'],
                },
              },
              avoidHint: { type: Type.STRING },
              advice: { type: Type.STRING },
            },
            required: [
              'season', 'seasonLabel', 'undertone', 'undertoneLabel', 'contrast',
              'skinToneLabel', 'palette', 'bestColorFamilies', 'avoidHint', 'advice',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      if (!rawText) return res.status(502).json({ result: null, reason: 'empty_response' });

      return res.json({ result: JSON.parse(rawText), source: 'gemini-4-hydrogen' });
    } catch (err) {
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        result: null,
        reason: classified.reason,
        message: classified.message,
      });
    }
  });

  // 2. Live AI Outfit Stylist Recommendation Endpoint (Strict Style Archetype + Colorimetry)
  app.post('/api/recommend-outfit', async (req, res) => {
    try {
      const {
        prompt,
        styleArchetype,
        preferredItemId,
        wardrobe,
        weather,
        recentTitles,
        colorimetry,
        influencerInspiration,
        colorMode,
        styleOrigin,
      } = req.body as {
        prompt?: string;
        styleArchetype?: string;
        preferredItemId?: string;
        wardrobe?: Array<{
          id: string;
          name: string;
          type: string;
          typeName: string;
          colorFamily: string;
          colorHex: string;
          material?: string;
          tags?: string[];
        }>;
        weather?: string;
        recentTitles?: string[];
        colorimetry?: {
          seasonLabel?: string;
          undertoneLabel?: string;
          bestColorFamilies?: string[];
          palette?: string[];
          avoidHint?: string;
        } | null;
        influencerInspiration?: {
          name?: string;
          handle?: string;
          styleDna?: string;
          signaturePieces?: string[];
        } | null;
        colorMode?: 'varied' | 'monochrome';
        styleOrigin?: 'mixed' | 'chile' | 'international';
      };

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 300) : '';
      const cleanArchetype = typeof styleArchetype === 'string' ? styleArchetype.toLowerCase().trim() : '';
      const cleanPreferredId = typeof preferredItemId === 'string' ? preferredItemId.trim() : '';
      const cleanWeather = typeof weather === 'string' ? weather.trim().slice(0, 120) : 'Templado 21°C';
      const safeWardrobe = Array.isArray(wardrobe) ? wardrobe.slice(0, 40) : [];
      const avoidTitles = Array.isArray(recentTitles) ? recentTitles.slice(0, 8) : [];
      const cleanColorMode = colorMode === 'monochrome' ? 'monochrome' : 'varied';
      const cleanOrigin =
        styleOrigin === 'chile' || styleOrigin === 'international' ? styleOrigin : 'mixed';

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          recommendation: null,
          reason: 'no_api_key',
          message: 'El motor de IA no tiene clave configurada en Settings > Secrets.',
        });
      }

      const wardrobeSummary = safeWardrobe.length > 0
        ? safeWardrobe
            .map(
              (item) =>
                `- id="${item.id}" | tipo="${item.type}" | nombre="${item.name}" | color="${item.colorFamily}" (${item.colorHex})${item.material ? ` | material="${item.material}"` : ''}`
            )
            .join('\n')
        : 'Armario vacío: sugiere piezas virtuales exactas al estilo y colorimetría solicitados.';

      const isCustomStyle = cleanArchetype === 'custom';
      const archetypeGuide = !isCustomStyle && cleanArchetype && ARCHETYPE_SPANISH_GUIDES[cleanArchetype]
        ? `\nArquetipo de estilo elegido por el usuario (${cleanArchetype.toUpperCase()}):
- ${ARCHETYPE_SPANISH_GUIDES[cleanArchetype]}
Cada prenda sugerida o elegida DEBE respetar fielmente la silueta, corte y actitud de "${cleanArchetype}"${cleanPrompt ? ` integrando además los detalles escritos: "${cleanPrompt}"` : ''}.`
        : `\nEstilo PERSONALIZADO escrito directamente por el usuario (PRIORIDAD ABSOLUTA):
- "${cleanPrompt || 'Estilo libre contemporáneo'}"
Interpreta exactamente esta descripción, estética, época, cortes, texturas, colores o contexto mencionado por el usuario sin sustituirlo por otro estilo genérico.`;

      const colorimetryBlock = colorimetry?.seasonLabel
        ? `\nColorimetría personal del usuario (OBLIGATORIO APLICARLA):
- Estación y tonalidad: ${colorimetry.seasonLabel} (${colorimetry.undertoneLabel || 'equilibrada'}).
- Familias de colores favorecedoras OBLIGATORIAS para las piezas sugeridas: ${(colorimetry.bestColorFamilies || []).join(', ')}.
- Códigos HEX exactos de su paleta personal: ${(colorimetry.palette || []).join(', ')}.
- Evitar cerca del rostro: ${colorimetry.avoidHint || 'tonos fuera de su estación'}.
Usa estos colores exactos en "suggestedNewPieces" (sobre todo en parte superior/abrigo cerca del rostro) y explica detalladamente en "colorTheory" cómo armonizan con ${colorimetry.seasonLabel}.`
        : '';

      const influencerBlock = influencerInspiration?.name
        ? `\nReferente real de inspiración elegido:
- ${influencerInspiration.name} (${influencerInspiration.handle || ''})
- ADN de estilo: ${influencerInspiration.styleDna || ''}
- Prendas clave: ${(influencerInspiration.signaturePieces || []).join(', ')}
Combina la silueta y actitud de este referente con el estilo solicitado y la colorimetría del usuario.`
        : '';

      const preferredBlock = cleanPreferredId
        ? `\nPrenda ancla seleccionada por el usuario: id="${cleanPreferredId}" (DEBE estar incluida en "selectedWardrobeIds" en su categoría correspondiente).`
        : '';

      const originGuide =
        cleanOrigin === 'chile'
          ? `\nInspiración de tiendas y moda CHILENA (OBLIGATORIO): Basa los nombres, siluetas y curaduría en tiendas y escenas reales de Chile (ej. Nostalgic Calle Bandera, Barrio Italia, Galería Drugstore Providencia, Feria Franklin, diseño independiente y capas del sur de Chile).`
          : cleanOrigin === 'international'
          ? `\nInspiración de tiendas y moda INTERNACIONAL (OBLIGATORIO): Basa los cortes y curaduría en escenas y tiendas icónicas del mundo (ej. Shimokitazawa Tokio, Hongdae Seúl, SoHo Nueva York, Brick Lane Londres, Le Marais París, Palermo Buenos Aires).`
          : `\nInspiración de tiendas CHILENAS e INTERNACIONALES: Mezcla referentes reales de tiendas chilenas (Calle Bandera, Barrio Italia, Drugstore) con tendencias globales (Tokio, Seúl, Londres, Nueva York, Buenos Aires).`;

      const colorHarmonyRule =
        cleanColorMode === 'monochrome'
          ? `\nModo de color MONOCROMÁTICO solicitado: Mantén TODAS las prendas en distintas texturas y matices de UN SOLO color dominante (el color pedido por el usuario, o el principal de su colorimetría).`
          : `\nModo de COLORES VARIADOS (OBLIGATORIO SALVO QUE EL USUARIO PIDA UN SOLO COLOR EN SU TEXTO): Combina al menos 3 colores DISTINTOS y armónicos entre "superior", "inferior", "abrigo" y "calzado" (usa varios colores de su paleta o contrastes equilibrados; NUNCA pongas todas las prendas del mismo color a menos que el usuario escriba explícitamente "todo negro", "un solo color" o similar).`;

      const stylingPrompt = `Eres el estilista editorial jefe de "Tu Look". Diseña UN outfit cohesivo, exacto al estilo que pidió o escribió el usuario y cero genérico.
Petición o estilo escrito por el usuario: "${cleanPrompt || 'Look urbano contemporáneo'}"
Clima actual: ${cleanWeather}
${avoidTitles.length > 0 ? `Evita repetir títulos recientes: ${avoidTitles.join(' | ')}` : ''}${archetypeGuide}${colorimetryBlock}${influencerBlock}${preferredBlock}${originGuide}${colorHarmonyRule}

Prendas reales en el armario del usuario:
${wardrobeSummary}

Reglas estrictas:
1. Usa IDs reales del armario en "selectedWardrobeIds" SOLO cuando calcen bien con lo que escribió o eligió el usuario y su colorimetría; NO forces prendas que rompan el estilo pedido (si su armario no tiene una pieza acorde al estilo escrito, deja ese slot sin ID y créala en "suggestedNewPieces").
2. Para todo slot faltante ("superior", "inferior", "calzado", y "abrigo" o "accesorio" si aporta al estilo/clima), crea prendas específicas y realistas en "suggestedNewPieces" fieles al estilo escrito, con colores VARIADOS (distintos entre prendas salvo pedido expreso de un solo color) y respetando los HEX de la colorimetría activa.
3. En "visualSceneCue" (en inglés, máx 200 caracteres), describe una locación acorde al estilo escrito y origen (${cleanOrigin === 'chile' ? 'urban Santiago Chile street or Barrio Italia terrace' : cleanOrigin === 'international' ? 'Tokyo / Seoul / Paris / NYC street editorial setting' : 'authentic global or Santiago Chile editorial street location'}) y pose natural de cuerpo entero distinta cada vez.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: stylingPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              styleAdvice: { type: Type.STRING },
              colorTheory: { type: Type.STRING },
              aiCustomNote: { type: Type.STRING },
              urbanVibe: { type: Type.STRING },
              score: { type: Type.INTEGER },
              visualSceneCue: { type: Type.STRING },
              selectedWardrobeIds: {
                type: Type.OBJECT,
                properties: {
                  superior: { type: Type.STRING },
                  inferior: { type: Type.STRING },
                  abrigo: { type: Type.STRING },
                  calzado: { type: Type.STRING },
                  accesorio: { type: Type.STRING },
                  vestido: { type: Type.STRING },
                },
              },
              suggestedNewPieces: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slot: { type: Type.STRING, enum: ['superior', 'inferior', 'abrigo', 'calzado', 'accesorio'] },
                    name: { type: Type.STRING },
                    typeName: { type: Type.STRING },
                    colorFamily: {
                      type: Type.STRING,
                      enum: ['Blanco', 'Negro', 'Azul', 'Beige', 'Gris', 'Marrón', 'Verde', 'Rojo', 'Amarillo', 'Rosa', 'Multicolor'],
                    },
                    colorHex: { type: Type.STRING },
                    material: { type: Type.STRING },
                  },
                  required: ['slot', 'name', 'typeName', 'colorFamily', 'colorHex'],
                },
              },
            },
            required: [
              'title', 'description', 'styleAdvice', 'colorTheory', 'aiCustomNote',
              'urbanVibe', 'score', 'visualSceneCue', 'selectedWardrobeIds', 'suggestedNewPieces',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      if (!rawText) return res.status(502).json({ recommendation: null, reason: 'empty_response' });

      return res.json({ recommendation: JSON.parse(rawText), source: 'gemini-4-hydrogen' });
    } catch (err) {
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        recommendation: null,
        reason: classified.reason,
        message: classified.message,
      });
    }
  });

  // 3. Live On-Demand Full-Body Outfit Image Generation (Archetype + Colorimetry + Real User Pieces Only)
  app.post('/api/generate-outfit-image', async (req, res) => {
    try {
      const {
        prompt,
        styleArchetype,
        items,
        weather,
        visualSceneCue,
        generationNonce,
        colorimetry,
        influencerInspiration,
        colorMode,
        styleOrigin,
      } = req.body as {
        prompt?: string;
        styleArchetype?: string;
        items?: Array<{
          slot?: string;
          name?: string;
          typeName?: string;
          colorFamily?: string;
          colorHex?: string;
          material?: string;
          imageUrl?: string;
          isSuggested?: boolean;
        }>;
        weather?: string;
        visualSceneCue?: string;
        generationNonce?: string;
        colorimetry?: {
          seasonLabel?: string;
          undertoneLabel?: string;
          skinToneLabel?: string;
          palette?: string[];
        } | null;
        influencerInspiration?: {
          name?: string;
          styleDna?: string;
        } | null;
        colorMode?: 'varied' | 'monochrome';
        styleOrigin?: 'mixed' | 'chile' | 'international';
      };

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 300) : '';
      const cleanArchetype = typeof styleArchetype === 'string' ? styleArchetype.toLowerCase().trim() : '';
      const outfitItems = Array.isArray(items) ? items : [];
      const cleanColorMode = colorMode === 'monochrome' ? 'monochrome' : 'varied';
      const cleanOrigin =
        styleOrigin === 'chile' || styleOrigin === 'international' ? styleOrigin : 'mixed';

      if (!cleanPrompt && outfitItems.length === 0) {
        return res.status(400).json({ error: 'Prompt o prendas requeridas' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          imageUrl: null,
          reason: 'no_api_key',
          message: 'Configura GEMINI_API_KEY en Settings > Secrets para generar fotos reales al instante.',
        });
      }

      const garmentParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
      const garmentDescriptions: string[] = [];

      for (const item of outfitItems.slice(0, 5)) {
        if (!item || typeof item !== 'object') continue;
        const slotName = item.slot || 'garment';
        const pieceDesc = `${slotName}: ${item.name || item.typeName || 'garment'} in ${item.colorFamily || 'neutral'} (${item.colorHex || ''}${item.material ? `, ${item.material}` : ''})`;
        garmentDescriptions.push(pieceDesc);

        // CRITICAL FIX: attach image reference ONLY for real user wardrobe items (never suggested placeholder thumbnails)
        if (!item.isSuggested && garmentParts.length < 4 && typeof item.imageUrl === 'string' && item.imageUrl) {
          const inline = await resolveImageToInlineData(item.imageUrl);
          if (inline) {
            garmentParts.push({ inlineData: inline });
          }
        }
      }

      const isCustomVisualStyle = cleanArchetype === 'custom';
      const archetypeDirective =
        !isCustomVisualStyle && cleanArchetype && ARCHETYPE_ENGLISH_DIRECTIVES[cleanArchetype]
          ? `Preset fashion archetype: ${ARCHETYPE_ENGLISH_DIRECTIVES[cleanArchetype]}.`
          : '';

      const styleContext = cleanPrompt
        ? isCustomVisualStyle
          ? `PRIMARY CUSTOM STYLE WRITTEN BY USER (HIGHEST VISUAL PRIORITY — DO NOT OVERRIDE): Faithfully style the outfit, garment cuts, fabrics, accessories, hair/attitude, and environment to embody this exact written description: "${cleanPrompt}".`
          : `User written customization (IMPORTANT): "${cleanPrompt}".`
        : '';

      const piecesContext =
        garmentDescriptions.length > 0
          ? `The model MUST be clearly wearing this exact outfit head-to-toe: ${garmentDescriptions.join('; ')}.`
          : '';

      const colorimetryContext = colorimetry?.seasonLabel
        ? `Personal colorimetry (STRICT): Model undertone/complexion matches "${colorimetry.skinToneLabel || colorimetry.undertoneLabel || colorimetry.seasonLabel}" wearing cohesive tones from exact palette [${(colorimetry.palette || []).slice(0, 5).join(', ')}].`
        : '';

      const influencerContext = influencerInspiration?.name
        ? `Silhouette and editorial styling attitude inspired by ${influencerInspiration.name} (${influencerInspiration.styleDna || ''}), naturally blended with the requested style.`
        : '';

      const weatherContext = typeof weather === 'string' && weather ? `Weather mood: ${weather}.` : '';

      const randomVariation =
        typeof visualSceneCue === 'string' && visualSceneCue.trim()
          ? visualSceneCue.trim().slice(0, 220)
          : LIVE_SCENE_VARIATIONS[Math.floor(Math.random() * LIVE_SCENE_VARIATIONS.length)];

      const uniqueSeedTag =
        typeof generationNonce === 'string' && generationNonce
          ? generationNonce.slice(0, 48)
          : `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

      const colorDiversityDirective =
        cleanColorMode === 'monochrome'
          ? 'Color styling: intentional tonal monochrome look across all garments with varied fabric textures.'
          : 'Color styling (IMPORTANT): wear distinct, harmonious multi-color pieces as specified per garment above — keep clear visual color separation between top, pants, outerwear, and sneakers (NOT monochrome unless explicitly written in user style).';

      const originVisualMood =
        cleanOrigin === 'chile'
          ? 'Cultural fashion inspiration: authentic Chilean boutique & vintage streetwear aesthetic (Barrio Italia / Calle Bandera Santiago vibe).'
          : cleanOrigin === 'international'
          ? 'Cultural fashion inspiration: global streetstyle boutique curation (Tokyo Shimokitazawa, Seoul Hongdae, NYC SoHo, or London Soho lookbook mood).'
          : 'Cultural fashion inspiration: cohesive blend of Chilean independent boutique styling and international street editorial fashion.';

      const detailedPrompt = [
        'Freshly photographed full-body fashion lookbook portrait of a stylish person, framed completely from head to shoes so every garment and footwear is fully visible.',
        styleContext,
        archetypeDirective,
        piecesContext,
        colorDiversityDirective,
        originVisualMood,
        `Scene (${uniqueSeedTag}): ${randomVariation}.`,
        colorimetryContext,
        influencerContext,
        weatherContext,
        garmentParts.length > 0
          ? 'Preserve faithfully the colors, textures, logos, and silhouettes of the attached real wardrobe garment photos worn together.'
          : '',
        'Realistic natural photography, crisp textile folds, authentic skin texture, NO collages, NO split screens, NO text watermarks.',
      ]
        .filter(Boolean)
        .join(' ');

      const parts = [...garmentParts, { text: detailedPrompt }];

      const tryGenerateWithModel = async (modelName: string) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: { parts },
          config: {
            imageConfig: { aspectRatio: '3:4' },
          },
        });

        for (const part of response.candidates?.[0]?.content?.parts ?? []) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType ?? 'image/png';
            return {
              imageUrl: `data:${mime};base64,${part.inlineData.data}`,
              source: modelName,
              generatedAt: new Date().toISOString(),
            };
          }
        }
        return null;
      };

      let lastErr: unknown = null;
      let generated = null;

      try {
        generated = await tryGenerateWithModel('gemini-3.1-flash-lite-image');
      } catch (primaryErr) {
        lastErr = primaryErr;
        try {
          generated = await tryGenerateWithModel('gemini-nano-banana-2.1');
        } catch (secondaryErr) {
          lastErr = secondaryErr;
        }
      }

      if (generated) {
        res.setHeader('Cache-Control', 'no-store');
        return res.json(generated);
      }

      if (lastErr) {
        const classified = classifyGeminiError(lastErr);
        return res.status(classified.status).json({
          imageUrl: null,
          reason: classified.reason,
          message: classified.message,
        });
      }

      return res.status(502).json({
        imageUrl: null,
        reason: 'no_inline_image',
        message: 'La IA no devolvió una imagen válida en este intento. Intenta regenerar.',
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        imageUrl: null,
        reason: classified.reason,
        message: classified.message,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
