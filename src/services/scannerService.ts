import { ClothingItem, ColorFamily, GarmentType, Occasion } from '../types/wardrobe';

export interface ScanResult {
  name: string;
  type: GarmentType;
  typeName: string;
  brand?: string;
  colorFamily: ColorFamily;
  colorHex: string;
  secondaryColorHex: string;
  material: string;
  occasions: Occasion[];
  season: ('primavera' | 'verano' | 'otono' | 'invierno')[];
  tags: string[];
  confidence: number;
  stylingTips: string[];
  aiDetected?: boolean;
}

const VALID_TYPES: GarmentType[] = ['superior', 'inferior', 'abrigo', 'calzado', 'vestido', 'accesorio'];
const VALID_COLORS: ColorFamily[] = [
  'Blanco',
  'Negro',
  'Azul',
  'Beige',
  'Gris',
  'Marrón',
  'Verde',
  'Rojo',
  'Amarillo',
  'Rosa',
  'Multicolor',
];
const VALID_OCCASIONS: Occasion[] = ['casual', 'oficina', 'elegante', 'cita', 'deportivo', 'fiesta'];
const VALID_SEASONS: ('primavera' | 'verano' | 'otono' | 'invierno')[] = ['primavera', 'verano', 'otono', 'invierno'];

const COLOR_FAMILY_DEFAULT_HEX: Record<ColorFamily, string> = {
  Blanco: '#F8F9FA',
  Negro: '#18181B',
  Azul: '#2563EB',
  Beige: '#D6C0A6',
  Gris: '#64748B',
  Marrón: '#78350F',
  Verde: '#15803D',
  Rojo: '#B91C1C',
  Amarillo: '#EAB308',
  Rosa: '#F472B6',
  Multicolor: '#EC4899',
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return [h, s * 100, l * 100];
}

function classifyRgbToColorFamily(r: number, g: number, b: number): ColorFamily {
  const [h, s, l] = rgbToHsl(r, g, b);

  if (l <= 18) return 'Negro';
  if (l >= 82 && s <= 25) return 'Blanco';
  if (s <= 14) {
    if (l < 30) return 'Negro';
    if (l > 75) return 'Blanco';
    return 'Gris';
  }
  // Warm low/mid saturation neutrals (Beige / Marrón)
  if (h >= 15 && h <= 52 && s <= 55) {
    if (l >= 55) return 'Beige';
    return 'Marrón';
  }
  if (h >= 15 && h <= 45 && l < 42) {
    return 'Marrón';
  }
  if (h < 15 || h >= 340) {
    return l > 65 && s < 75 ? 'Rosa' : 'Rojo';
  }
  if (h >= 15 && h < 42) {
    return l > 65 ? 'Beige' : 'Marrón';
  }
  if (h >= 42 && h < 70) {
    return l > 72 && s < 45 ? 'Beige' : 'Amarillo';
  }
  if (h >= 70 && h < 168) {
    return 'Verde';
  }
  if (h >= 168 && h < 260) {
    return 'Azul';
  }
  if (h >= 260 && h < 340) {
    return 'Rosa';
  }
  return 'Multicolor';
}

/**
 * Redimensiona y comprime fotos tomadas con la cámara o subidas desde el móvil/PC
 * para que se guarden de inmediato en el armario sin superar límites de memoria ni localStorage.
 */
export async function resizeAndCompressImage(
  fileOrDataUrl: File | string,
  maxDimension = 800,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    const processImage = (src: string) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } else {
            resolve(src);
          }
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };

    if (typeof fileOrDataUrl === 'string') {
      processImage(fileOrDataUrl);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) processImage(result);
        else resolve('');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}

// Extract dominant garment color from center pixels of image using HTML Canvas + HSL
export async function extractDominantColor(imageUrl: string): Promise<{ hex: string; family: ColorFamily; secondaryHex: string }> {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = { hex: '#64748B', family: 'Gris' as ColorFamily, secondaryHex: '#F8F9FA' };

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, 1800);

    const img = new Image();
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }

        const size = 64;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);

        // Estimate background color from outer border pixels (top/bottom edges)
        const fullPixels = ctx.getImageData(0, 0, size, size).data;
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        let bgCount = 0;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const isBorder = x < 5 || x >= size - 5 || y < 5 || y >= size - 5;
            if (!isBorder) continue;
            const idx = (y * size + x) * 4;
            if (fullPixels[idx + 3] < 128) continue;
            bgR += fullPixels[idx];
            bgG += fullPixels[idx + 1];
            bgB += fullPixels[idx + 2];
            bgCount++;
          }
        }
        const hasBorderBg = bgCount > 0;
        const avgBgR = hasBorderBg ? bgR / bgCount : 255;
        const avgBgG = hasBorderBg ? bgG / bgCount : 255;
        const avgBgB = hasBorderBg ? bgB / bgCount : 255;

        // Sample the center 50% region (x: 16..48, y: 16..48) where the garment is focused
        const imageData = ctx.getImageData(16, 16, 32, 32);
        const data = imageData.data;

        const collectCounts = (skipBackground: boolean) => {
          const familyCounts: Record<ColorFamily, { count: number; rSum: number; gSum: number; bSum: number }> = {} as any;
          let totalCount = 0;

          for (let i = 0; i < data.length; i += 4) {
            const red = data[i];
            const green = data[i + 1];
            const blue = data[i + 2];
            const alpha = data[i + 3];
            if (alpha < 128) continue;

            if (skipBackground && hasBorderBg) {
              const dist = Math.hypot(red - avgBgR, green - avgBgG, blue - avgBgB);
              if (dist < 32) continue;
            }

            const fam = classifyRgbToColorFamily(red, green, blue);
            if (!familyCounts[fam]) {
              familyCounts[fam] = { count: 0, rSum: 0, gSum: 0, bSum: 0 };
            }
            familyCounts[fam].count++;
            familyCounts[fam].rSum += red;
            familyCounts[fam].gSum += green;
            familyCounts[fam].bSum += blue;
            totalCount++;
          }

          return { familyCounts, totalCount };
        };

        let { familyCounts, totalCount } = collectCounts(true);
        // If skipping background removed almost everything (e.g. garment fills the whole frame in same hue), sample all center pixels
        if (totalCount < 80) {
          ({ familyCounts, totalCount } = collectCounts(false));
        }

        if (totalCount === 0) {
          resolve({ hex: '#18181B', family: 'Negro', secondaryHex: '#F8F9FA' });
          return;
        }

        // Rank detected color families by pixel presence
        const sortedFamilies = (Object.entries(familyCounts) as [ColorFamily, { count: number; rSum: number; gSum: number; bSum: number }][])
          .sort((a, b) => b[1].count - a[1].count);

        const [topFamily, topStats] = sortedFamilies[0];
        const avgR = Math.round(topStats.rSum / topStats.count);
        const avgG = Math.round(topStats.gSum / topStats.count);
        const avgB = Math.round(topStats.bSum / topStats.count);

        const toHex = (c: number) => c.toString(16).padStart(2, '0');
        const dominantHex = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`;

        // If the garment has multiple prominent vibrant hues, consider Multicolor
        const significantFamilies = sortedFamilies.filter(([, st]) => st.count / totalCount > 0.2);
        const finalFamily = significantFamilies.length >= 3 ? 'Multicolor' : topFamily;

        resolve({
          hex: dominantHex,
          family: finalFamily,
          secondaryHex: COLOR_FAMILY_DEFAULT_HEX[finalFamily] || '#F8F9FA',
        });
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ hex: '#18181B', family: 'Negro', secondaryHex: '#F8F9FA' });
      }
    };
    img.src = imageUrl;
  });
}

/**
 * Intelligent visual garment scan: uses Gemini multimodal vision on the server
 * to inspect the photo directly and automatically assign garment type and color.
 * Falls back gracefully to center-cropped HSL analysis if offline or unconfigured.
 */
export async function analyzeGarmentImage(
  imageUrl: string,
  fileNameHint?: string
): Promise<ScanResult> {
  // 1. Try visual inspection with Gemini multimodal vision endpoint
  try {
    const response = await fetch('/api/analyze-garment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl }),
    });

    if (response.ok) {
      const payload = await response.json();
      const aiData = payload?.result;

      if (aiData && typeof aiData === 'object') {
        const validType: GarmentType = VALID_TYPES.includes(aiData.type) ? aiData.type : 'superior';
        const validColor: ColorFamily = VALID_COLORS.includes(aiData.colorFamily) ? aiData.colorFamily : 'Negro';
        const validHex = typeof aiData.colorHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(aiData.colorHex)
          ? aiData.colorHex
          : COLOR_FAMILY_DEFAULT_HEX[validColor];
        const validSecondaryHex = typeof aiData.secondaryColorHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(aiData.secondaryColorHex)
          ? aiData.secondaryColorHex
          : COLOR_FAMILY_DEFAULT_HEX[validColor];

        const occasions = Array.isArray(aiData.occasions)
          ? aiData.occasions.filter((o: any): o is Occasion => VALID_OCCASIONS.includes(o))
          : [];
        const season = Array.isArray(aiData.season)
          ? aiData.season.filter((s: any): s is 'primavera' | 'verano' | 'otono' | 'invierno' => VALID_SEASONS.includes(s))
          : [];

        return {
          name: typeof aiData.name === 'string' && aiData.name.trim()
            ? aiData.name.trim()
            : `${aiData.typeName || 'Prenda'} ${validColor}`,
          type: validType,
          typeName: typeof aiData.typeName === 'string' && aiData.typeName.trim() ? aiData.typeName.trim() : 'Prenda Escaneada',
          brand: typeof aiData.brand === 'string' ? aiData.brand.trim() : '',
          colorFamily: validColor,
          colorHex: validHex,
          secondaryColorHex: validSecondaryHex,
          material: typeof aiData.material === 'string' && aiData.material.trim() ? aiData.material.trim() : 'Algodón y fibras mixtas',
          occasions: occasions.length > 0 ? occasions : ['casual'],
          season: season.length > 0 ? season : ['primavera', 'otono'],
          tags: Array.isArray(aiData.tags) && aiData.tags.length > 0 ? aiData.tags.slice(0, 5) : ['escaneado-ia', validType],
          confidence: typeof aiData.confidence === 'number' ? Math.min(99, Math.max(85, Math.round(aiData.confidence))) : 96,
          stylingTips: Array.isArray(aiData.stylingTips) && aiData.stylingTips.length > 0
            ? aiData.stylingTips
            : [`El tono ${validColor} combina fácilmente con básicos neutros como blanco, negro o denim.`],
          aiDetected: true,
        };
      }
    }
  } catch (err) {
    console.warn('Usando analizador visual local por fallback:', err);
  }

  // 2. Local HSL + hint fallback
  const extractedColor = await extractDominantColor(imageUrl);
  const hintLower = (fileNameHint || '').toLowerCase();

  let detectedType: GarmentType = 'superior';
  let detectedTypeName = 'Prenda Superior';
  let detectedMaterial = 'Algodón y fibras mixtas';
  let occasions: Occasion[] = ['casual', 'oficina'];
  let seasons: ('primavera' | 'verano' | 'otono' | 'invierno')[] = ['primavera', 'verano'];
  const tags: string[] = ['escaneado-ia', 'nueva-prenda'];

  if (hintLower.includes('jean') || hintLower.includes('pantalon') || hintLower.includes('falda') || hintLower.includes('short') || hintLower.includes('cargo') || hintLower.includes('trousers')) {
    detectedType = 'inferior';
    detectedTypeName = hintLower.includes('falda') ? 'Falda Midi Elegante' : hintLower.includes('jean') ? 'Pantalón Jeans Straight' : 'Pantalón Moderno';
    detectedMaterial = hintLower.includes('jean') ? '100% Denim de Algodón' : 'Algodón y sarga';
    occasions = ['casual', 'oficina', 'cita'];
    seasons = ['primavera', 'verano', 'otono', 'invierno'];
    tags.push('silueta-recta', 'fondo-de-armario');
  } else if (hintLower.includes('blazer') || hintLower.includes('chaqueta') || hintLower.includes('abrigo') || hintLower.includes('jacket') || hintLower.includes('coat') || hintLower.includes('puffer') || hintLower.includes('bomber')) {
    detectedType = 'abrigo';
    detectedTypeName = hintLower.includes('blazer') ? 'Blazer Estructurado' : hintLower.includes('abrigo') ? 'Abrigo Clásico de Paño' : 'Chaqueta Versátil';
    detectedMaterial = 'Lana virgen y poliéster reciclado';
    occasions = ['oficina', 'elegante', 'cita'];
    seasons = ['otono', 'invierno', 'primavera'];
    tags.push('tercera-pieza', 'sofisticado');
  } else if (hintLower.includes('zapato') || hintLower.includes('sneaker') || hintLower.includes('bota') || hintLower.includes('shoe') || hintLower.includes('mocas') || hintLower.includes('zapatilla')) {
    detectedType = 'calzado';
    detectedTypeName = hintLower.includes('bota') ? 'Botas / Botines' : hintLower.includes('mocas') ? 'Mocasines de Cuero' : 'Sneakers Urbanos';
    detectedMaterial = 'Cuero de grano fino y caucho';
    occasions = ['casual', 'oficina'];
    seasons = ['primavera', 'verano', 'otono', 'invierno'];
    tags.push('confortable', 'calzado-esencial');
  } else if (hintLower.includes('vestido') || hintLower.includes('dress') || hintLower.includes('enterito')) {
    detectedType = 'vestido';
    detectedTypeName = 'Vestido Estilizado';
    detectedMaterial = 'Viscosa satinada suave';
    occasions = ['cita', 'elegante', 'fiesta'];
    seasons = ['primavera', 'verano'];
    tags.push('una-pieza', 'versatil');
  } else if (hintLower.includes('bolso') || hintLower.includes('bag') || hintLower.includes('cinturon') || hintLower.includes('gafas') || hintLower.includes('bufanda') || hintLower.includes('gorro')) {
    detectedType = 'accesorio';
    detectedTypeName = hintLower.includes('bolso') ? 'Bolso de Hombro' : hintLower.includes('gafas') ? 'Gafas de Sol' : 'Accesorio de Estilo';
    detectedMaterial = 'Piel genuina y detalles metálicos';
    occasions = ['casual', 'oficina', 'cita'];
    tags.push('accesorio-clave');
  } else {
    detectedType = 'superior';
    detectedTypeName = hintLower.includes('hoodie') || hintLower.includes('poleron') ? 'Hoodie Oversize' : 'Camisa / Top Urbano';
    detectedMaterial = 'Algodón peinado orgánico';
    occasions = ['casual', 'oficina', 'cita'];
    seasons = ['primavera', 'verano', 'otono'];
    tags.push('básico-chic', 'corte-actual');
  }

  const tips: string[] = [
    `El tono ${extractedColor.family} funciona excelente con paletas neutras (blanco, beige o negro) para balancear el contraste.`,
    `Añade una tercera pieza como blazer o chaqueta estructurada para elevar el look.`,
    `Combínalo con accesorios discretos según el tono de tu calzado para lograr armonía visual.`,
  ];

  const generatedName = `${detectedTypeName} en tono ${extractedColor.family}`;

  return {
    name: generatedName,
    type: detectedType,
    typeName: detectedTypeName,
    brand: '',
    colorFamily: extractedColor.family,
    colorHex: extractedColor.hex,
    secondaryColorHex: extractedColor.secondaryHex,
    material: detectedMaterial,
    occasions,
    season: seasons,
    tags,
    confidence: 90,
    stylingTips: tips,
    aiDetected: false,
  };
}

/**
 * Find matching items from existing wardrobe for a given item
 */
export function findMatchingWardrobeItems(
  targetItem: { type: GarmentType; colorFamily: ColorFamily },
  wardrobe: ClothingItem[]
): ClothingItem[] {
  return wardrobe
    .filter((w) => {
      if (w.type === targetItem.type) return false;

      const c1 = targetItem.colorFamily;
      const c2 = w.colorFamily;

      if (c1 === 'Blanco' || c1 === 'Negro' || c1 === 'Gris' || c2 === 'Blanco' || c2 === 'Negro' || c2 === 'Gris') return true;
      if (c1 === 'Beige' && (c2 === 'Azul' || c2 === 'Verde' || c2 === 'Marrón' || c2 === 'Rojo')) return true;
      if (c1 === 'Azul' && (c2 === 'Beige' || c2 === 'Marrón' || c2 === 'Rosa')) return true;
      if (c1 === 'Verde' && (c2 === 'Beige' || c2 === 'Marrón')) return true;
      if (c1 === c2) return true;

      return false;
    })
    .slice(0, 4);
}
