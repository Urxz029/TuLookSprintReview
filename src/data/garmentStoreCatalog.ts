import { ColorFamily, GarmentType, StyleArchetypeId, StyleOriginPreference } from '../types/wardrobe';

import hoodieStreetImg from '../assets/images/garment_hoodie_street_1796575267930.jpg';
import knitTopImg from '../assets/images/garment_knit_top_1796575269606.jpg';
import cargoOliveImg from '../assets/images/garment_cargo_olive_1796575268131.jpg';
import baggyDenimImg from '../assets/images/garment_baggy_denim_1796575268819.jpg';
import racingLeatherImg from '../assets/images/garment_racing_leather_1796575269383.jpg';
import tailoredBlazerImg from '../assets/images/garment_tailored_blazer_1796575269401.jpg';
import retroSneakersImg from '../assets/images/garment_retro_sneakers_1796575269698.jpg';
import chunkyBootsImg from '../assets/images/garment_chunky_boots_1796575269580.jpg';
import wideTrousersImg from '../assets/images/garment_wide_trousers_1796575283559.jpg';
import y2kTopImg from '../assets/images/garment_y2k_top_1796575282726.jpg';
import techJacketImg from '../assets/images/garment_tech_jacket_1796575283134.jpg';
import skateSneakersImg from '../assets/images/garment_skate_sneakers_1796575282745.jpg';

export interface StoreCatalogGarment {
  id: string;
  slot: GarmentType;
  imageUrl: string;
  storeName: string;
  countryOrigin: string;
  originGroup: 'chile' | 'international';
  styleTags: string[];
  colorHints: ColorFamily[];
}

export const STORE_GARMENT_CATALOG: StoreCatalogGarment[] = [
  {
    id: 'cat_hoodie_chile',
    slot: 'superior',
    imageUrl: hoodieStreetImg,
    storeName: 'Nostalgic Calle Bandera',
    countryOrigin: 'Santiago, Chile',
    originGroup: 'chile',
    styleTags: ['drip', 'baggy', 'urbano', 'hoodie', 'poleron'],
    colorHints: ['Azul', 'Negro', 'Gris'],
  },
  {
    id: 'cat_knit_chile',
    slot: 'superior',
    imageUrl: knitTopImg,
    storeName: 'Barrio Italia Diseño Local',
    countryOrigin: 'Providencia, Chile',
    originGroup: 'chile',
    styleTags: ['old_money', 'minimal', 'urbano', 'polo', 'camisa', 'beige', 'blanco'],
    colorHints: ['Beige', 'Marrón', 'Blanco'],
  },
  {
    id: 'cat_y2k_korea',
    slot: 'superior',
    imageUrl: y2kTopImg,
    storeName: 'Hongdae Studio Seoul',
    countryOrigin: 'Seúl, Corea del Sur',
    originGroup: 'international',
    styleTags: ['y2k', 'minimal', 'coquette', 'pastel', 'top', 'polera', 'rosa', 'blanco'],
    colorHints: ['Rosa', 'Blanco', 'Rojo'],
  },
  {
    id: 'cat_cargo_chile',
    slot: 'inferior',
    imageUrl: cargoOliveImg,
    storeName: 'Feria Vintage Franklin',
    countryOrigin: 'Santiago, Chile',
    originGroup: 'chile',
    styleTags: ['drip', 'techwear', 'gorpcore', 'cargo', 'verde', 'urbano'],
    colorHints: ['Verde', 'Negro', 'Marrón'],
  },
  {
    id: 'cat_baggy_nyc',
    slot: 'inferior',
    imageUrl: baggyDenimImg,
    storeName: 'SoHo Archive Denim',
    countryOrigin: 'Nueva York, EE.UU.',
    originGroup: 'international',
    styleTags: ['baggy', 'y2k', 'skate', 'vintage', 'jeans', 'denim', 'azul'],
    colorHints: ['Azul', 'Gris'],
  },
  {
    id: 'cat_trousers_paris',
    slot: 'inferior',
    imageUrl: wideTrousersImg,
    storeName: 'Le Marais Atelier',
    countryOrigin: 'París, Francia',
    originGroup: 'international',
    styleTags: ['old_money', 'minimal', 'sastre', 'chino', 'pinzas', 'beige'],
    colorHints: ['Beige', 'Marrón', 'Blanco'],
  },
  {
    id: 'cat_racing_london',
    slot: 'abrigo',
    imageUrl: racingLeatherImg,
    storeName: 'Brick Lane Vintage',
    countryOrigin: 'Londres, Reino Unido',
    originGroup: 'international',
    styleTags: ['y2k', 'vintage', 'drip', 'motomami', 'cuero', 'racing', 'rojo', 'marron'],
    colorHints: ['Rojo', 'Marrón', 'Negro'],
  },
  {
    id: 'cat_blazer_chile',
    slot: 'abrigo',
    imageUrl: tailoredBlazerImg,
    storeName: 'Galería Drugstore',
    countryOrigin: 'Providencia, Chile',
    originGroup: 'chile',
    styleTags: ['minimal', 'old_money', 'urbano', 'blazer', 'sastre', 'gris', 'formal'],
    colorHints: ['Gris', 'Negro', 'Blanco'],
  },
  {
    id: 'cat_tech_chile',
    slot: 'abrigo',
    imageUrl: techJacketImg,
    storeName: 'Austral Outdoor & Andes',
    countryOrigin: 'Puerto Varas, Chile',
    originGroup: 'chile',
    styleTags: ['techwear', 'gorpcore', 'urbano', 'cyberpunk', 'cortavientos', 'shell', 'negro'],
    colorHints: ['Negro', 'Gris', 'Verde'],
  },
  {
    id: 'cat_retro_sneakers_tokyo',
    slot: 'calzado',
    imageUrl: retroSneakersImg,
    storeName: 'Shimokitazawa Kicks',
    countryOrigin: 'Tokio, Japón',
    originGroup: 'international',
    styleTags: ['drip', 'urbano', 'vintage', 'retro', 'sneakers', 'zapatillas', 'blanco', 'verde'],
    colorHints: ['Blanco', 'Verde', 'Rojo'],
  },
  {
    id: 'cat_skate_sneakers_chile',
    slot: 'calzado',
    imageUrl: skateSneakersImg,
    storeName: 'Parque Bustamante Skate',
    countryOrigin: 'Santiago, Chile',
    originGroup: 'chile',
    styleTags: ['baggy', 'y2k', 'skate', 'grunge', 'zapatillas', 'negro'],
    colorHints: ['Negro', 'Blanco', 'Gris'],
  },
  {
    id: 'cat_boots_ba',
    slot: 'calzado',
    imageUrl: chunkyBootsImg,
    storeName: 'Palermo Soho Calzado',
    countryOrigin: 'Buenos Aires, Argentina',
    originGroup: 'international',
    styleTags: ['old_money', 'minimal', 'vintage', 'goth', 'botas', 'mocasines', 'marron', 'negro'],
    colorHints: ['Marrón', 'Negro'],
  },
];

export interface ResolvedStoreGarment {
  imageUrl: string;
  storeOrigin: string;
  countryOrigin: string;
}

export function resolveStoreGarmentVisual(params: {
  slot: GarmentType;
  colorFamily?: ColorFamily;
  archetype?: StyleArchetypeId | null;
  prompt?: string;
  styleOrigin?: StyleOriginPreference;
}): ResolvedStoreGarment {
  const { slot, colorFamily, archetype, prompt = '', styleOrigin = 'mixed' } = params;
  const targetSlot: GarmentType = slot === 'vestido' || slot === 'accesorio' ? 'superior' : slot;
  const lower = prompt.toLowerCase();

  let candidates = STORE_GARMENT_CATALOG.filter((c) => c.slot === targetSlot);
  if (candidates.length === 0) {
    candidates = STORE_GARMENT_CATALOG;
  }

  if (styleOrigin === 'chile') {
    const chilePool = candidates.filter((c) => c.originGroup === 'chile');
    if (chilePool.length > 0) candidates = chilePool;
  } else if (styleOrigin === 'international') {
    const intlPool = candidates.filter((c) => c.originGroup === 'international');
    if (intlPool.length > 0) candidates = intlPool;
  }

  let best = candidates[0];
  let bestScore = -1;

  for (const cand of candidates) {
    let score = 0;
    if (colorFamily && cand.colorHints.includes(colorFamily)) {
      score += 4;
    }
    if (archetype && archetype !== 'custom' && cand.styleTags.includes(archetype)) {
      score += 3;
    }
    for (const tag of cand.styleTags) {
      if (lower.includes(tag)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return {
    imageUrl: best.imageUrl,
    storeOrigin: best.storeName,
    countryOrigin: best.countryOrigin,
  };
}

export const CHILE_STORE_REFERENCES = [
  'Nostalgic Calle Bandera (Santiago Vintage & Streetwear)',
  'Feria Barrio Italia & Galería Drugstore (Providencia Diseño Local)',
  'Feria Franklin Retro (Archivo Denim & Cargo Urbano)',
  'Outdoor Austral Sur de Chile (Capas Técnicas & Montaña)',
  'Parque Bustamante Skate Spot (Baggy & Streetwear Chileno)',
];

export const INTERNATIONAL_STORE_REFERENCES = [
  'Shimokitazawa & Harajuku (Tokio, Japón — Archivo Street & Sneakers)',
  'Hongdae Studio (Seúl, Corea del Sur — Minimalismo & Y2K Capas)',
  'SoHo Street Archive (Nueva York, EE.UU. — Drip & Baggy Carpenter)',
  'Brick Lane Vintage (Londres, Reino Unido — Cuero Retro & Biker)',
  'Le Marais & Palermo Soho (París / Buenos Aires — Sastrería & Botas)',
];
