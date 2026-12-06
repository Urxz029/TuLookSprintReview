import {
  ClothingItem,
  ColorFamily,
  ColorVariationMode,
  FashionInfluencer,
  GarmentType,
  Occasion,
  Outfit,
  StyleArchetypeId,
  StyleOriginPreference,
  UserColorimetry,
  WeatherType,
} from '../types/wardrobe';
import { resolveStoreGarmentVisual } from '../data/garmentStoreCatalog';

export interface OutfitGenerationParams {
  wardrobe: ClothingItem[];
  occasion?: Occasion;
  weather?: WeatherType;
  preferredItemId?: string;
  userPrompt?: string;
  styleArchetype?: StyleArchetypeId | null;
  styleModifier?: string;
  colorimetry?: UserColorimetry | null;
  influencer?: FashionInfluencer | null;
  colorMode?: ColorVariationMode;
  styleOrigin?: StyleOriginPreference;
}

const COLOR_HEX_BY_FAMILY: Record<ColorFamily, string> = {
  Blanco: '#F8FAFC',
  Negro: '#18181B',
  Azul: '#2563EB',
  Beige: '#D6C0A6',
  Gris: '#64748B',
  Marrón: '#78350F',
  Verde: '#15803D',
  Rojo: '#B91C1C',
  Amarillo: '#D97706',
  Rosa: '#DB2777',
  Multicolor: '#4338CA',
};

const COLOR_KEYWORDS: { family: ColorFamily; keywords: string[] }[] = [
  { family: 'Negro', keywords: ['negro', 'negra', 'black', 'oscuro'] },
  { family: 'Blanco', keywords: ['blanco', 'blanca', 'white', 'crudo', 'marfil'] },
  { family: 'Azul', keywords: ['azul', 'denim', 'celeste', 'navy', 'marino'] },
  { family: 'Beige', keywords: ['beige', 'arena', 'camel', 'crema', 'caqui'] },
  { family: 'Verde', keywords: ['verde', 'oliva', 'militar', 'esmeralda'] },
  { family: 'Rojo', keywords: ['rojo', 'roja', 'burdeo', 'borgoña', 'vino'] },
  { family: 'Marrón', keywords: ['marrón', 'marron', 'café', 'cafe', 'chocolate', 'mocha'] },
  { family: 'Gris', keywords: ['gris', 'plomo', 'grafito'] },
  { family: 'Rosa', keywords: ['rosa', 'rosado', 'pastel', 'fucsia'] },
  { family: 'Amarillo', keywords: ['amarillo', 'mostaza', 'dorado'] },
];

export function detectColorIntent(
  promptText: string,
  explicitMode?: ColorVariationMode
): { mode: ColorVariationMode; singleColor: ColorFamily | null } {
  const lower = (promptText || '').toLowerCase();

  // Check if user wrote an explicit single-color phrase
  const singlePhrases = [
    'un solo color',
    'monocrom',
    'all black',
    'all white',
    'todo negro',
    'toda negra',
    'todo blanco',
    'toda blanca',
    'todo azul',
    'todo beige',
    'todo verde',
    'todo rojo',
    'todo gris',
    'todo rosa',
    'todo café',
    'todo marrón',
    'todo marron',
    'entero negro',
    'entero blanco',
    'mismo color',
  ];

  const wantsSingleFromPrompt = singlePhrases.some((ph) => lower.includes(ph));
  let detectedColor: ColorFamily | null = null;

  if (wantsSingleFromPrompt || explicitMode === 'monochrome') {
    for (const entry of COLOR_KEYWORDS) {
      if (entry.keywords.some((kw) => lower.includes(kw))) {
        detectedColor = entry.family;
        break;
      }
    }
    return {
      mode: 'monochrome',
      singleColor: detectedColor,
    };
  }

  return {
    mode: explicitMode || 'varied',
    singleColor: null,
  };
}

function pickVariedColor(params: {
  preferredDefault: ColorFamily;
  colorimetry?: UserColorimetry | null;
  usedColors: ColorFamily[];
  forcedSingleColor?: ColorFamily | null;
  slotIndex?: number;
}): { colorFamily: ColorFamily; colorHex: string } {
  const { preferredDefault, colorimetry, usedColors, forcedSingleColor, slotIndex = 0 } = params;

  // Monochrome override (only when requested)
  if (forcedSingleColor) {
    return {
      colorFamily: forcedSingleColor,
      colorHex: COLOR_HEX_BY_FAMILY[forcedSingleColor],
    };
  }

  // Varied colors using active colorimetry palette
  if (colorimetry && colorimetry.bestColorFamilies.length > 0) {
    const unusedFromColorimetry = colorimetry.bestColorFamilies.filter(
      (fam) => !usedColors.includes(fam)
    );
    const pool = unusedFromColorimetry.length > 0 ? unusedFromColorimetry : colorimetry.bestColorFamilies;
    const chosen =
      pool.includes(preferredDefault) && !usedColors.includes(preferredDefault)
        ? preferredDefault
        : pool[slotIndex % pool.length];
    const famIdx = Math.max(0, colorimetry.bestColorFamilies.indexOf(chosen));
    const paletteHex = colorimetry.palette[famIdx % colorimetry.palette.length];
    return {
      colorFamily: chosen,
      colorHex: paletteHex || COLOR_HEX_BY_FAMILY[chosen],
    };
  }

  // Default varied contrast pool
  const variedPool: ColorFamily[] = [
    preferredDefault,
    'Azul',
    'Beige',
    'Verde',
    'Negro',
    'Blanco',
    'Rojo',
    'Marrón',
    'Gris',
  ];
  const freshColor = variedPool.find((c) => !usedColors.includes(c)) || preferredDefault;
  return {
    colorFamily: freshColor,
    colorHex: COLOR_HEX_BY_FAMILY[freshColor],
  };
}

export interface SuggestedPieceOptions {
  colorimetry?: UserColorimetry | null;
  archetype?: StyleArchetypeId | null;
  usedColors?: ColorFamily[];
  forcedSingleColor?: ColorFamily | null;
  styleOrigin?: StyleOriginPreference;
  slotIndex?: number;
}

export function createSuggestedPiece(
  type: GarmentType,
  promptText: string,
  weather: WeatherType,
  colorimetry?: UserColorimetry | null,
  archetype?: StyleArchetypeId | null,
  extraOptions?: Omit<SuggestedPieceOptions, 'colorimetry' | 'archetype'>
): ClothingItem {
  const p = promptText.toLowerCase();
  const isCustom = archetype === 'custom';
  const isDrip = archetype === 'drip' || p.includes('drip') || p.includes('travis') || p.includes('motomami');
  const isY2k = archetype === 'y2k' || p.includes('y2k') || p.includes('2000') || p.includes('dosmil');
  const isBaggy = archetype === 'baggy' || p.includes('baggy') || p.includes('skate') || p.includes('holgad');
  const isTech = archetype === 'techwear' || p.includes('techwear') || p.includes('tactic') || p.includes('cyber');
  const isMinimal = archetype === 'minimal' || p.includes('minimal') || p.includes('clean');
  const isOldMoney =
    archetype === 'old_money' ||
    p.includes('old money') ||
    p.includes('sartorial') ||
    p.includes('formal') ||
    p.includes('gala') ||
    p.includes('elegante');
  const isVintage =
    archetype === 'vintage' ||
    p.includes('vintage') ||
    p.includes('cuero') ||
    p.includes('goth') ||
    p.includes('rock') ||
    p.includes('grunge');
  const isSport = p.includes('deport') || p.includes('gym') || p.includes('athleisure') || p.includes('running');
  const customShortTag = isCustom && promptText.trim() ? promptText.trim().split(/[,.;]+/)[0].slice(0, 34) : '';

  const usedColors = extraOptions?.usedColors || [];
  const forcedSingleColor = extraOptions?.forcedSingleColor || null;
  const styleOrigin = extraOptions?.styleOrigin || 'mixed';
  const slotIndex = extraOptions?.slotIndex ?? 0;

  const mkItem = (
    name: string,
    typeName: string,
    defaultColor: ColorFamily,
    material: string,
    tags: string[],
    occasions: Occasion[] = ['casual']
  ): ClothingItem => {
    const resolved = pickVariedColor({
      preferredDefault: defaultColor,
      colorimetry,
      usedColors,
      forcedSingleColor,
      slotIndex,
    });
    usedColors.push(resolved.colorFamily);

    const storeVisual = resolveStoreGarmentVisual({
      slot: type,
      colorFamily: resolved.colorFamily,
      archetype,
      prompt: `${promptText} ${name} ${resolved.colorFamily}`,
      styleOrigin,
    });

    return {
      id: `sug_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      type,
      typeName,
      colorFamily: resolved.colorFamily,
      colorHex: resolved.colorHex,
      brand: `${storeVisual.storeOrigin}`,
      storeOrigin: storeVisual.storeOrigin,
      countryOrigin: storeVisual.countryOrigin,
      imageUrl: storeVisual.imageUrl,
      season: weather === 'frio' ? ['invierno', 'otono'] : ['primavera', 'otono', 'verano'],
      occasions,
      tags,
      timesWorn: 0,
      favorite: false,
      material,
      createdAt: new Date().toISOString(),
      isSuggested: true,
    };
  };

  if (type === 'superior') {
    if (isDrip) {
      return mkItem(
        'Hoodie Boxy Heavyweight Drip',
        'Hoodie Boxy',
        'Azul',
        'Algodón rústico 420gsm',
        ['drip', 'boxy', 'heavyweight'],
        ['casual', 'fiesta']
      );
    }
    if (isY2k) {
      return mkItem(
        'Top Rib Ajustado Estilo Y2K',
        'Top Dosmilero',
        'Rosa',
        'Algodón rib elastizado',
        ['y2k', '2000s', 'retro'],
        ['casual', 'cita', 'fiesta']
      );
    }
    if (isBaggy) {
      return mkItem(
        'Polera Oversize Hombros Caídos 90s',
        'Polera Baggy',
        'Blanco',
        'Algodón lavado 280gsm',
        ['baggy', '90s', 'skate'],
        ['casual']
      );
    }
    if (isOldMoney) {
      return mkItem(
        'Polo Tejido Fino Cuello Abierto',
        'Polo Knit',
        'Beige',
        'Algodón y lino peinado',
        ['old_money', 'sartorial', 'clasico'],
        ['casual', 'oficina', 'cita']
      );
    }
    if (isMinimal) {
      return mkItem(
        'Camiseta Estructurada Corte Limpio',
        'Top Minimal',
        'Blanco',
        'Algodón supima compacto',
        ['minimal', 'clean', 'basico'],
        ['casual', 'oficina']
      );
    }
    if (isSport) {
      return mkItem(
        'Polera Técnica Athleisure Respirable',
        'Top Deportivo',
        'Gris',
        'Microfibra técnica',
        ['deportivo', 'athleisure'],
        ['deportivo', 'casual']
      );
    }
    if (customShortTag) {
      return mkItem(
        `Prenda Superior (${customShortTag})`,
        'Superior Personalizado',
        p.includes('blanco')
          ? 'Blanco'
          : p.includes('rojo')
          ? 'Rojo'
          : p.includes('rosa')
          ? 'Rosa'
          : p.includes('verde')
          ? 'Verde'
          : 'Azul',
        'Textil seleccionado según tu descripción',
        ['personalizado', 'ia'],
        ['casual']
      );
    }
    return mkItem(
      'Polera Boxy Urbana de Algodón',
      'Polera Urbana',
      'Blanco',
      '100% Algodón',
      ['urbano', 'boxy'],
      ['casual']
    );
  }

  if (type === 'inferior') {
    if (isDrip || isTech) {
      return mkItem(
        isTech ? 'Pantalón Cargo Técnico Cordura' : 'Cargo Stacked Multibolsillo',
        'Cargo Urbano',
        'Verde',
        'Ripstop técnico',
        ['cargo', isTech ? 'techwear' : 'drip', 'utilitario'],
        ['casual', 'deportivo']
      );
    }
    if (isY2k) {
      return mkItem(
        'Jeans Anchos Lavado 2000s Tiro Medio',
        'Denim Y2K',
        'Azul',
        'Denim lavado vintage',
        ['y2k', 'denim', 'wide-leg'],
        ['casual', 'fiesta']
      );
    }
    if (isBaggy) {
      return mkItem(
        'Jeans Baggy Carpenter Pierna Ancha',
        'Jeans Baggy',
        'Azul',
        'Denim grueso 14oz',
        ['baggy', 'carpenter', 'skate'],
        ['casual']
      );
    }
    if (isMinimal || isOldMoney) {
      return mkItem(
        'Pantalón Pinzas Fluido Corte Recto',
        'Pantalón Sastre',
        'Beige',
        'Lana fría y viscosa',
        ['sartorial', 'minimal', 'elegante'],
        ['oficina', 'elegante', 'cita']
      );
    }
    return mkItem(
      'Jeans Rectos Lavado Limpio',
      'Denim Urbano',
      'Azul',
      'Denim algodón',
      ['urbano', 'denim', 'versatil'],
      ['casual']
    );
  }

  if (type === 'calzado') {
    if (isDrip) {
      return mkItem(
        'Sneakers Retro Bicolor Suela Goma',
        'Sneakers Drip',
        'Blanco',
        'Cuero y gamuza premium',
        ['drip', 'sneakers', 'statement']
      );
    }
    if (isY2k) {
      return mkItem(
        'Zapatillas Runner 2000s Contrastadas',
        'Runner Y2K',
        'Gris',
        'Malla técnica y gamuza',
        ['y2k', 'runner', '2000s']
      );
    }
    if (isBaggy) {
      return mkItem(
        'Zapatillas Skate Lengüeta Acolchada',
        'Skate Sneakers',
        'Negro',
        'Gamuza resistente y caucho',
        ['baggy', 'skate', 'suede']
      );
    }
    if (isOldMoney) {
      return mkItem(
        'Mocasines Clásicos de Gamuza',
        'Mocasines',
        'Marrón',
        'Gamuza suave y suela cuero',
        ['old_money', 'mocasines'],
        ['oficina', 'elegante', 'cita']
      );
    }
    if (isVintage) {
      return mkItem(
        'Botines Cuero Suela Track',
        'Botines Cuero',
        'Negro',
        'Cuero natural',
        ['vintage', 'botas'],
        ['casual', 'fiesta']
      );
    }
    return mkItem(
      'Zapatillas Urbanas Retro Limpias',
      'Court Sneakers',
      'Blanco',
      'Cuero liso',
      ['urbano', 'minimal', 'sneakers'],
      ['casual', 'oficina']
    );
  }

  // Abrigo / capa exterior
  if (isY2k || isVintage || isDrip) {
    return mkItem(
      isY2k ? 'Chaqueta Racing Corta Cuero Vintage' : 'Cazadora Racing / Bomber Urbana',
      'Chaqueta Urbana',
      'Rojo',
      'Cuero patina y sarga pesada',
      ['chaqueta', isY2k ? 'y2k' : 'drip', 'street'],
      ['casual', 'fiesta']
    );
  }
  if (isMinimal || isOldMoney) {
    return mkItem(
      'Blazer Relajado Semi-Estructurado',
      'Blazer Casual',
      'Gris',
      'Mezcla lana ligera',
      ['blazer', 'minimal', 'sartorial'],
      ['oficina', 'elegante', 'casual']
    );
  }
  return mkItem(
    'Cortavientos Técnico Urbano',
    'Chaqueta Shell',
    'Negro',
    'Nylon ripstop impermeable',
    ['urbano', 'capas', 'tech'],
    ['casual']
  );
}

export function generateDailyOutfit(params: OutfitGenerationParams): Outfit {
  const {
    wardrobe,
    occasion,
    weather,
    preferredItemId,
    userPrompt,
    styleArchetype,
    styleModifier,
    colorimetry,
    influencer,
    colorMode: explicitColorMode,
    styleOrigin = 'mixed',
  } = params;

  const effectiveOccasion: Occasion = occasion || 'casual';
  const effectiveWeather: WeatherType = weather || 'templado';

  const fullText = [
    styleArchetype || '',
    userPrompt || '',
    styleModifier || '',
    influencer?.promptPreset || '',
  ]
    .join(' ')
    .toLowerCase()
    .trim();

  const colorIntent = detectColorIntent(userPrompt || '', explicitColorMode);
  const effectiveSingleColor =
    colorIntent.mode === 'monochrome'
      ? colorIntent.singleColor || colorimetry?.bestColorFamilies[0] || 'Negro'
      : null;

  const usedColors: ColorFamily[] = [];

  const pickItemVaried = (list: ClothingItem[]) => {
    if (list.length === 0) return undefined;

    if (effectiveSingleColor) {
      const sameColor = list.filter((i) => i.colorFamily === effectiveSingleColor);
      if (sameColor.length > 0) return sameColor[Math.floor(Math.random() * sameColor.length)];
    }

    let candidates = list;
    if (colorimetry && colorimetry.bestColorFamilies.length > 0) {
      const aligned = list.filter((i) => colorimetry.bestColorFamilies.includes(i.colorFamily));
      if (aligned.length > 0) candidates = aligned;
    }

    // Prefer colors NOT yet used in previous slots so outfits stay varied unless monochrome
    const distinctCandidates = candidates.filter((i) => !usedColors.includes(i.colorFamily));
    const pool = distinctCandidates.length > 0 ? distinctCandidates : candidates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) usedColors.push(picked.colorFamily);
    return picked;
  };

  let selectedSuperior: ClothingItem | undefined;
  let selectedInferior: ClothingItem | undefined;
  let selectedVestido: ClothingItem | undefined;
  let selectedCalzado: ClothingItem | undefined;
  let selectedAbrigo: ClothingItem | undefined;
  let selectedAccesorio: ClothingItem | undefined;

  const anchorItem = preferredItemId ? wardrobe.find((i) => i.id === preferredItemId) : undefined;
  if (anchorItem) {
    usedColors.push(anchorItem.colorFamily);
    if (anchorItem.type === 'superior') selectedSuperior = anchorItem;
    if (anchorItem.type === 'inferior') selectedInferior = anchorItem;
    if (anchorItem.type === 'abrigo') selectedAbrigo = anchorItem;
    if (anchorItem.type === 'calzado') selectedCalzado = anchorItem;
    if (anchorItem.type === 'vestido') selectedVestido = anchorItem;
    if (anchorItem.type === 'accesorio') selectedAccesorio = anchorItem;
  }

  selectedSuperior = selectedSuperior || pickItemVaried(wardrobe.filter((i) => i.type === 'superior'));
  selectedInferior = selectedInferior || pickItemVaried(wardrobe.filter((i) => i.type === 'inferior'));

  const needsCoat =
    effectiveWeather === 'frio' ||
    effectiveWeather === 'lluvioso' ||
    effectiveWeather === 'fresco' ||
    styleArchetype === 'drip' ||
    styleArchetype === 'y2k' ||
    styleArchetype === 'techwear' ||
    Boolean(influencer);

  if (needsCoat && !selectedAbrigo) {
    selectedAbrigo = pickItemVaried(wardrobe.filter((i) => i.type === 'abrigo'));
  }
  if (!selectedCalzado) {
    selectedCalzado = pickItemVaried(wardrobe.filter((i) => i.type === 'calzado'));
  }
  const accesorios = wardrobe.filter((i) => i.type === 'accesorio');
  if (!selectedAccesorio && accesorios.length > 0) {
    selectedAccesorio = pickItemVaried(accesorios);
  }

  if (!selectedSuperior && !selectedVestido) {
    selectedSuperior = createSuggestedPiece('superior', fullText, effectiveWeather, colorimetry, styleArchetype, {
      usedColors,
      forcedSingleColor: effectiveSingleColor,
      styleOrigin,
      slotIndex: 0,
    });
  }
  if (!selectedInferior && !selectedVestido) {
    selectedInferior = createSuggestedPiece('inferior', fullText, effectiveWeather, colorimetry, styleArchetype, {
      usedColors,
      forcedSingleColor: effectiveSingleColor,
      styleOrigin,
      slotIndex: 1,
    });
  }
  if (needsCoat && !selectedAbrigo) {
    selectedAbrigo = createSuggestedPiece('abrigo', fullText, effectiveWeather, colorimetry, styleArchetype, {
      usedColors,
      forcedSingleColor: effectiveSingleColor,
      styleOrigin,
      slotIndex: 2,
    });
  }
  if (!selectedCalzado) {
    selectedCalzado = createSuggestedPiece('calzado', fullText, effectiveWeather, colorimetry, styleArchetype, {
      usedColors,
      forcedSingleColor: effectiveSingleColor,
      styleOrigin,
      slotIndex: 3,
    });
  }

  const styleLabel =
    styleArchetype && styleArchetype !== 'custom'
      ? styleArchetype.toUpperCase().replace('_', ' ')
      : userPrompt?.trim()
      ? userPrompt.trim().slice(0, 32)
      : 'Estilo Libre';
  const outfitTitle =
    userPrompt?.trim()
      ? userPrompt.trim().charAt(0).toUpperCase() + userPrompt.trim().slice(1, 56)
      : styleLabel && influencer
      ? `${styleLabel} · Inspiración ${influencer.name}`
      : styleLabel
      ? `Look ${styleLabel} Personalizado`
      : influencer
      ? `Look Inspirado en ${influencer.name}`
      : 'Look Urbano Curado';

  const originDesc =
    styleOrigin === 'chile'
      ? 'con curaduría de tiendas y estilo chileno'
      : styleOrigin === 'international'
      ? 'con inspiración de capitales de moda internacionales'
      : 'inspirado en tiendas chilenas e internacionales';

  const colorTheoryExplanation = effectiveSingleColor
    ? `Look monocromático en ${effectiveSingleColor}: contrastamos siluetas y texturas dentro de un solo tono para lograr impacto limpio.`
    : colorimetry
    ? `Colores variados dentro de tu paleta ${colorimetry.seasonLabel}: combinamos contrastes armónicos sin repetir el mismo tono en todas las prendas.`
    : 'Combinación multicolor equilibrada entre prendas contrastantes y punto focal en el calzado.';

  return {
    id: `outfit_${Date.now()}`,
    title: outfitTitle,
    description: influencer
      ? `Silueta ${styleLabel || 'editorial'} ${originDesc}, inspirada en ${influencer.name}${colorimetry ? ` (${colorimetry.seasonLabel})` : ''}.`
      : `Propuesta ${originDesc} para el clima actual (${effectiveWeather}).`,
    styleAdvice: influencer
      ? `Clave de ${influencer.name}: ${influencer.styleDna}.`
      : 'Mantén equilibrio visual en proporciones y texturas entre cada prenda.',
    colorTheory: colorTheoryExplanation,
    occasion: effectiveOccasion,
    weather: effectiveWeather,
    items: {
      superior: selectedSuperior,
      inferior: selectedInferior,
      abrigo: selectedAbrigo,
      calzado: selectedCalzado,
      accesorio: selectedAccesorio,
      vestido: selectedVestido,
    },
    compositeLookUrl: undefined,
    aiCustomNote: effectiveSingleColor
      ? `Estética monocromática en ${effectiveSingleColor}.`
      : 'Paleta variada multi-tono con curaduría de tiendas.',
    urbanVibe: styleLabel || (influencer ? `Inspiración ${influencer.name}` : 'Estilo Libre'),
    styleArchetype: styleArchetype || undefined,
    colorMode: colorIntent.mode,
    styleOrigin,
    score: 96,
    createdAt: new Date().toISOString(),
    isDailyRecommendation: true,
    generatedPrompt: userPrompt?.trim() || undefined,
    appliedColorimetry: colorimetry
      ? {
          seasonLabel: colorimetry.seasonLabel,
          undertoneLabel: colorimetry.undertoneLabel,
          palette: colorimetry.palette,
        }
      : undefined,
    inspiredByInfluencer: influencer
      ? {
          id: influencer.id,
          name: influencer.name,
          handle: influencer.handle,
          styleDna: influencer.styleDna,
        }
      : undefined,
  };
}
