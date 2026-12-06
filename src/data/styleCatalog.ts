import {
  ColorFamily,
  ColorimetrySeason,
  ContrastLevel,
  FashionInfluencer,
  SkinUndertone,
  StyleArchetypeId,
  UserColorimetry,
} from '../types/wardrobe';

import bellaVintageImg from '../assets/images/influencer_bella_vintage_1796354884582.jpg';
import haileyMinimalImg from '../assets/images/influencer_hailey_minimal_1796354885033.jpg';
import asapSartorialImg from '../assets/images/influencer_asap_sartorial_1796354886128.jpg';
import soraMonochromeImg from '../assets/images/influencer_sora_monochrome_1796354885657.jpg';
import badBunnyUrbanoImg from '../assets/images/influencer_badbunny_urbano_1796572026415.jpg';
import duaLipaY2kImg from '../assets/images/influencer_dualipa_y2k_1796572026838.jpg';
import travisDripImg from '../assets/images/influencer_travis_drip_1796572027107.jpg';
import jennieMinimalImg from '../assets/images/influencer_jennie_minimal_1796572027986.jpg';
import zendayaEditorialImg from '../assets/images/influencer_zendaya_editorial_1796572028621.jpg';
import rosaliaMotomamiImg from '../assets/images/influencer_rosalia_motomami_1796572028091.jpg';

export interface StyleArchetypeDefinition {
  id: StyleArchetypeId;
  label: string;
  shortDesc: string;
  silhouetteCue: string;
  keyPieces: string[];
  accentColor: string;
}

export const STYLE_ARCHETYPES: StyleArchetypeDefinition[] = [
  {
    id: 'drip',
    label: 'Drip',
    shortDesc: 'Capas con actitud, hoodie boxy, joyería metálica y sneakers llamativos',
    silhouetteCue:
      'Drip streetwear aesthetic: heavy boxy hoodie or varsity/bomber jacket, stacked relaxed cargos or distressed denim, statement retro sneakers, subtle chain and cap accessories',
    keyPieces: ['Hoodie Heavyweight o Varsity Jacket', 'Pantalón Cargo Stacked / Denim Lavado', 'Sneakers Chunky Statement'],
    accentColor: '#E11D48',
  },
  {
    id: 'y2k',
    label: 'Y2K',
    shortDesc: 'Dosmilero, cuero ligero, denim tiro bajo/medio y gafas envolventes',
    silhouetteCue:
      'Authentic Y2K 2000s urban revival aesthetic: fitted ribbed baby tee or racing leather zip jacket, wide-leg washed denim or track pants, chunky 2000s runners or platform boots, wrap-around sunglasses',
    keyPieces: ['Chaqueta Racing / Top Ajustado', 'Jeans Anchos 2000s o Cargo Nylon', 'Sneakers Runner 2000s'],
    accentColor: '#DB2777',
  },
  {
    id: 'baggy',
    label: 'Baggy',
    shortDesc: 'Volumen holgado 90s, caída amplia de hombros a zapatillas skate',
    silhouetteCue:
      'Relaxed baggy 90s skate silhouette: dropped-shoulder oversized crewneck or washed tee layered over long sleeves, ultra-wide-leg baggy carpenter jeans or wide chinos, puffy skate sneakers',
    keyPieces: ['Polera o Hoodie Boxy Dropped-Shoulder', 'Jeans Baggy Carpenter Anchos', 'Zapatillas Skate Acolchadas'],
    accentColor: '#4338CA',
  },
  {
    id: 'urbano',
    label: 'Urbano',
    shortDesc: 'Streetwear diario versátil con capas limpias y zapatillas clásicas',
    silhouetteCue:
      'Contemporary everyday urban streetwear: crisp overshirt or bomber layered over heavyweight cotton tee, straight relaxed trousers, clean court sneakers',
    keyPieces: ['Sobrecamisa o Bomber Urbana', 'Jeans Rectos / Chino Relajado', 'Zapatillas Urbanas Limpias'],
    accentColor: '#0D9488',
  },
  {
    id: 'techwear',
    label: 'Techwear',
    shortDesc: 'Cortavientos técnico, bolsillos utilitarios y zapatillas trail',
    silhouetteCue:
      'Functional urban techwear look: weather-resistant shell anorak or technical utility vest, articulated multi-pocket cargo pants, rugged trail running sneakers',
    keyPieces: ['Cortavientos Técnico Shell', 'Cargo Articulado Multi-bolsillo', 'Zapatillas Trail'],
    accentColor: '#059669',
  },
  {
    id: 'minimal',
    label: 'Minimal',
    shortDesc: 'Cortes limpios, cero ruido visual y proporciones modernas',
    silhouetteCue:
      'Clean architectural minimalism: relaxed structured blazer or fine knit sweater, tailored wide-leg trousers with clean drape, minimalist leather sneakers or loafers',
    keyPieces: ['Blazer Relajado o Tejido Fino', 'Pantalón Sastre Fluido', 'Sneakers Minimalistas / Mocasines'],
    accentColor: '#4F46E5',
  },
  {
    id: 'vintage',
    label: 'Vintage 90s',
    shortDesc: 'Cuero envejecido, denim gastado y prendas rescatadas de archivo',
    silhouetteCue:
      'Curated 90s thrift archive look: worn patina leather or suede jacket, crisp cotton tee, classic vintage medium-rise straight denim, retro boots or low-top sneakers',
    keyPieces: ['Chaqueta Cuero Vintage', 'Denim Recto Clásico', 'Botines o Retro Sneakers'],
    accentColor: '#D97706',
  },
  {
    id: 'old_money',
    label: 'Old Money',
    shortDesc: 'Sastrería suave, polo de punto, tonos arena y mocasines clásicos',
    silhouetteCue:
      'Refined effortless heritage tailoring: breathable linen shirt or knit polo with sweater draped on shoulders, pleated tailored chinos, suede loafers and classic sunglasses',
    keyPieces: ['Polo Tejido o Camisa Lino', 'Pantalón Pinzas Estructurado', 'Mocasines Clásicos'],
    accentColor: '#B45309',
  },
];

export interface ColorimetryProfilePreset {
  season: ColorimetrySeason;
  seasonLabel: string;
  tagline: string;
  undertone: SkinUndertone;
  undertoneLabel: string;
  contrast: ContrastLevel;
  palette: string[];
  paletteNames: string[];
  bestColorFamilies: ColorFamily[];
  avoidHint: string;
  advice: string;
  featuresCue: string;
}

export const COLORIMETRY_PROFILES: Record<ColorimetrySeason, ColorimetryProfilePreset> = {
  invierno: {
    season: 'invierno',
    seasonLabel: 'Invierno Profundo',
    tagline: 'Contraste nítido, blancos puros y tonos joya fríos',
    undertone: 'frio',
    undertoneLabel: 'Subtono Frío / Azulino',
    contrast: 'alto',
    palette: ['#111114', '#F8FAFC', '#1D4ED8', '#881337', '#64748B'],
    paletteNames: ['Negro Ónix', 'Blanco Puro', 'Azul Cobalto', 'Borgoña Frío', 'Grafito'],
    bestColorFamilies: ['Negro', 'Blanco', 'Azul', 'Gris', 'Rojo'],
    avoidHint: 'Evita tonos mostaza muy terrosos o naranjas apagados cerca del rostro.',
    advice:
      'Tu piel brilla con contrastes marcados: combina negro profundo con blanco óptico, azul cobalto o vino intenso.',
    featuresCue: 'Venas azuladas o violetas, piel fría o contraste alto entre cabello y tez.',
  },
  verano: {
    season: 'verano',
    seasonLabel: 'Verano Suave',
    tagline: 'Pasteles empolvados, grises piedra y denim lavado',
    undertone: 'neutro',
    undertoneLabel: 'Subtono Neutro-Frío Rosado',
    contrast: 'bajo',
    palette: ['#E2E8F0', '#94A3B8', '#60A5FA', '#F472B6', '#F8F6F2'],
    paletteNames: ['Niebla Gris', 'Pizarra Suave', 'Azul Cielo', 'Rosa Empolvado', 'Marfil Frío'],
    bestColorFamilies: ['Blanco', 'Gris', 'Azul', 'Rosa'],
    avoidHint: 'Evita negros demasiado rígidos o amarillos neón que endurecen las facciones.',
    advice:
      'Armonizas mejor con transiciones suaves: denim claro lavado, gris perla, blanco hueso frío y acentos rosa humo.',
    featuresCue: 'Contraste suave, piel neutra o rosada, brilla más con plata que con dorado fuerte.',
  },
  otono: {
    season: 'otono',
    seasonLabel: 'Otoño Cálido',
    tagline: 'Tonos tierra, cuero chocolate, oliva y camel tostado',
    undertone: 'calido',
    undertoneLabel: 'Subtono Cálido / Dorado',
    contrast: 'medio',
    palette: ['#78350F', '#D6C0A6', '#15803D', '#B45309', '#FAF3E7'],
    paletteNames: ['Chocolate Archival', 'Camel Arena', 'Verde Oliva', 'Terracota', 'Crudo Cálido'],
    bestColorFamilies: ['Marrón', 'Beige', 'Verde', 'Amarillo', 'Blanco'],
    avoidHint: 'Evita pasteles muy helados o fucsias neón; reemplázalos por crema y borgoña cálido.',
    advice:
      'Potencia tu calidez natural con chaquetas en cuero café, verde oliva militar, beige arena y tejidos crudos.',
    featuresCue: 'Piel dorada, oliva cálida o bronceada; favorece el oro viejo, tonos tierra y oliva.',
  },
  primavera: {
    season: 'primavera',
    seasonLabel: 'Primavera Luminosa',
    tagline: 'Tonos claros luminosos, marfil, coral y denim fresco',
    undertone: 'calido',
    undertoneLabel: 'Subtono Cálido / Luminoso',
    contrast: 'medio',
    palette: ['#FAF6EE', '#EAB308', '#FB7185', '#3B82F6', '#D6C0A6'],
    paletteNames: ['Crema Marfil', 'Sol Suave', 'Coral Claro', 'Azul Cielo Vivo', 'Avena'],
    bestColorFamilies: ['Blanco', 'Beige', 'Amarillo', 'Rosa', 'Azul'],
    avoidHint: 'Evita combinaciones totalmente oscuras sin un punto de luz cercano al cuello.',
    advice:
      'Tu rostro se ilumina con capas claras: blanco marfil, camel suave, azul limpio y acentos cálidos frescos.',
    featuresCue: 'Luminosidad natural cálida, ojos expresivos y mejor respuesta a tonos claros vivos.',
  },
};

export const UNDERTONE_OPTIONS: {
  id: SkinUndertone;
  label: string;
  hint: string;
  swatch: string;
}[] = [
  {
    id: 'frio',
    label: 'Frío',
    hint: 'Venas azuladas · Te favorece plata y tonos puros',
    swatch: '#93C5FD',
  },
  {
    id: 'calido',
    label: 'Cálido',
    hint: 'Venas verdosas · Te favorece dorado y tonos tierra',
    swatch: '#D97706',
  },
  {
    id: 'neutro',
    label: 'Neutro',
    hint: 'Mixto · Equilibrio entre marfil, gris y azul suave',
    swatch: '#CBD5E1',
  },
  {
    id: 'oliva',
    label: 'Oliva',
    hint: 'Subtono mediterráneo · Verde oliva, crudo y chocolate',
    swatch: '#65A30D',
  },
];

export const CONTRAST_OPTIONS: {
  id: ContrastLevel;
  label: string;
  hint: string;
}[] = [
  { id: 'alto', label: 'Alto', hint: 'Gran diferencia entre tono de piel y cabello' },
  { id: 'medio', label: 'Medio', hint: 'Armonía balanceada entre cabello, ojos y piel' },
  { id: 'bajo', label: 'Suave', hint: 'Tonos cercanos y transición delicada' },
];

export function resolveColorimetryFromManual(
  undertone: SkinUndertone,
  contrast: ContrastLevel,
  source: 'manual' | 'estacion' = 'manual'
): UserColorimetry {
  let season: ColorimetrySeason = 'otono';

  if (undertone === 'frio') {
    season = contrast === 'bajo' ? 'verano' : 'invierno';
  } else if (undertone === 'neutro') {
    season = contrast === 'alto' ? 'invierno' : 'verano';
  } else if (undertone === 'oliva') {
    season = contrast === 'alto' ? 'invierno' : 'otono';
  } else {
    season = contrast === 'bajo' ? 'primavera' : 'otono';
  }

  const preset = COLORIMETRY_PROFILES[season];
  const undertoneLabel =
    UNDERTONE_OPTIONS.find((u) => u.id === undertone)?.label || preset.undertoneLabel;

  return {
    season,
    seasonLabel: preset.seasonLabel,
    undertone,
    undertoneLabel: `Tonalidad ${undertoneLabel}`,
    contrast,
    source,
    palette: preset.palette,
    bestColorFamilies: preset.bestColorFamilies,
    avoidHint: preset.avoidHint,
    advice: preset.advice,
  };
}

export function buildColorimetryFromSeason(season: ColorimetrySeason): UserColorimetry {
  const preset = COLORIMETRY_PROFILES[season];
  return {
    season: preset.season,
    seasonLabel: preset.seasonLabel,
    undertone: preset.undertone,
    undertoneLabel: preset.undertoneLabel,
    contrast: preset.contrast,
    source: 'estacion',
    palette: preset.palette,
    bestColorFamilies: preset.bestColorFamilies,
    avoidHint: preset.avoidHint,
    advice: preset.advice,
  };
}

export const FAMOUS_INFLUENCERS: FashionInfluencer[] = [
  {
    id: 'inf_badbunny',
    name: 'Bad Bunny',
    handle: '@badbunnypr',
    role: 'Ícono Global · Baggy & Urbano',
    styleTag: 'Baggy · Drip',
    styleDna: 'Polerones boxy, cargos anchos, gafas retro y gorros tejidos',
    signaturePieces: [
      'Sobrecamisa o hoodie boxy de peso pesado',
      'Pantalón cargo o baggy denim ultra ancho',
      'Zapatillas colaborativas suela robusta',
    ],
    colorimetrySeason: 'otono',
    colorimetryLabel: 'Otoño Cálido',
    imageUrl: badBunnyUrbanoImg,
    bio: 'Referente latino mundial del streetwear sin etiquetas: mezcla siluetas baggy, tonos tierra cálidos y piezas vintage llamativas.',
    circularPick: 'Cargo Baggy Oliva & Hoodie Boxy',
    promptPreset:
      'Estilo Baggy Urbano inspirado en Bad Bunny: hoodie boxy heavyweight, pantalón cargo muy ancho, gafas vintage estrechas y sneakers retro',
    paletteHexes: ['#78350F', '#15803D', '#D6C0A6', '#18181B'],
  },
  {
    id: 'inf_dualipa',
    name: 'Dua Lipa',
    handle: '@dualipa',
    role: 'Artista & Musa · Y2K Nocturno',
    styleTag: 'Y2K · Cuero',
    styleDna: 'Denim tiro medio dosmilero, chaqueta racing y botas chunky',
    signaturePieces: [
      'Chaqueta corta estilo racing o cuero vintage',
      'Jeans anchos lavado 2000s',
      'Botas o sneakers de aire dosmilero',
    ],
    colorimetrySeason: 'invierno',
    colorimetryLabel: 'Invierno Profundo',
    imageUrl: duaLipaY2kImg,
    bio: 'Embajadora del Y2K contemporáneo con piezas de archivo, contrastes fríos y denim relajado con actitud nocturna.',
    circularPick: 'Chaqueta Racing Vintage & Baggy Denim',
    promptPreset:
      'Estilo Y2K inspirado en Dua Lipa: chaqueta racing de cuero, top ajustado rib, jeans baggy 2000s y gafas envolventes',
    paletteHexes: ['#111114', '#E11D48', '#1D4ED8', '#F8FAFC'],
  },
  {
    id: 'inf_travis',
    name: 'Travis Scott',
    handle: '@travisscott',
    role: 'Director Creativo · Drip & Archivo',
    styleTag: 'Drip · Tierra',
    styleDna: 'Tonos chocolate, polerones gastados, cargos y sneakers icónicos',
    signaturePieces: [
      'Polerón heavyweight lavado estilo archival',
      'Pantalón carpenter o cargo café/negro',
      'Zapatillas bajas gamuza tonos tierra',
    ],
    colorimetrySeason: 'otono',
    colorimetryLabel: 'Otoño Cálido',
    imageUrl: travisDripImg,
    bio: 'Arquitecto del drip moderno: fusiona tonos mocha y oliva con piezas utilitarias de trabajo y zapatillas de culto.',
    circularPick: 'Carpenter Pants Mocha & Zapatillas Gamuza',
    promptPreset:
      'Estilo Drip Urbano inspirado en Travis Scott: chaqueta utilitaria mocha, polera gráfica lavada, cargo carpenter ancho y sneakers gamuza',
    paletteHexes: ['#78350F', '#27272A', '#D6C0A6', '#FAF3E7'],
  },
  {
    id: 'inf_bella',
    name: 'Bella Hadid',
    handle: '@bellahadid',
    role: 'Supermodelo · Archivo Vintage 90s',
    styleTag: 'Vintage · Y2K',
    styleDna: 'Chaqueta cuero vintage, denim recto y gafas estrechas',
    signaturePieces: [
      'Chaqueta biker cuero café envejecido',
      'Top básico blanco ajustado',
      'Jeans rectos tiro medio',
    ],
    colorimetrySeason: 'otono',
    colorimetryLabel: 'Otoño Cálido',
    imageUrl: bellaVintageImg,
    bio: 'Referente global en rescatar piezas de archivo noventeras y dar nueva vida a chaquetas de cuero de segunda mano.',
    circularPick: 'Cazadora Vintage de Cuero & Denim Recto',
    promptPreset:
      'Estilo Vintage 90s inspirado en Bella Hadid: chaqueta de cuero marrón envejecido, polera blanca limpia, jeans oscuros rectos y gafas estrechas',
    paletteHexes: ['#78350F', '#FAF6EE', '#1E3A5F', '#18181B'],
  },
  {
    id: 'inf_rosalia',
    name: 'Rosalía',
    handle: '@rosalia.vt',
    role: 'Ícono Motomami · Cuero & Urbano',
    styleTag: 'Drip · Motomami',
    styleDna: 'Cazadora biker cuero bicolor, gafas deportivas y denim amplio',
    signaturePieces: [
      'Chaqueta biker estructurada rojo/negro o cuero vintage',
      'Pantalón ancho tiro medio o falda cargo',
      'Botas chunky o sneakers técnicos',
    ],
    colorimetrySeason: 'invierno',
    colorimetryLabel: 'Invierno Profundo',
    imageUrl: rosaliaMotomamiImg,
    bio: 'Referente hispana de estética Motomami y ropa urbana audaz que mezcla cuero reutilizado con contrastes vibrantes.',
    circularPick: 'Cazadora Biker Cuero & Gafas Rápidas',
    promptPreset:
      'Estilo Drip Motomami inspirado en Rosalía: cazadora biker cuero estructurada, camiseta limpia, cargo amplio o denim oscuro y botas chunky',
    paletteHexes: ['#111114', '#E11D48', '#F8FAFC', '#3F3F46'],
  },
  {
    id: 'inf_jennie',
    name: 'Jennie Kim',
    handle: '@jennierubyjane',
    role: 'Artista & Modelo · Clean Minimal',
    styleTag: 'Minimal · Soft',
    styleDna: 'Suéter de punto suave, blazer relajado y denim limpio',
    signaturePieces: [
      'Cárdigan o sweater corto de punto suave',
      'Pantalón sastre amplio caída fluida',
      'Zapatillas minimalistas o Mary Janes',
    ],
    colorimetrySeason: 'verano',
    colorimetryLabel: 'Verano Suave',
    imageUrl: jennieMinimalImg,
    bio: 'Maestra del minimalismo chic asiático: equilibrio perfecto entre básicos de punto, tonos empolvados y corte impecable.',
    circularPick: 'Cárdigan Punto Suave & Sastre Fluido',
    promptPreset:
      'Estilo Clean Minimal inspirado en Jennie Kim: sweater punto marfil suave, pantalón sastre amplio gris pizarra y zapatillas minimalistas',
    paletteHexes: ['#E2E8F0', '#94A3B8', '#F472B6', '#F8F6F2'],
  },
  {
    id: 'inf_hailey',
    name: 'Hailey Bieber',
    handle: '@haileybieber',
    role: 'Modelo · Minimalismo Oversize',
    styleTag: 'Minimal · Oversize',
    styleDna: 'Blazer amplio masculino, básicos blancos y mocasines',
    signaturePieces: [
      'Blazer estructurado gris carbón oversize',
      'Camiseta blanca rib limpia',
      'Denim relajado y gafas ovaladas',
    ],
    colorimetrySeason: 'verano',
    colorimetryLabel: 'Verano Suave',
    imageUrl: haileyMinimalImg,
    bio: 'Icono del "quiet street luxury": siluetas amplias sobre prendas atemporales que cualquier armario circular puede replicar.',
    circularPick: 'Blazer Lana Oversize & Denim Relajado',
    promptPreset:
      'Estilo Minimalista Urbano inspirado en Hailey Bieber: blazer gris carbón oversize, top blanco minimal, jeans relajados y gafas ovaladas',
    paletteHexes: ['#334155', '#F8FAFC', '#64748B', '#18181B'],
  },
  {
    id: 'inf_zendaya',
    name: 'Zendaya',
    handle: '@zendaya',
    role: 'Actriz & Ícono Moda · Sartorial Libre',
    styleTag: 'Old Money · Urbano',
    styleDna: 'Sastrería fresca luminosa, camisas abiertas y corte impecable',
    signaturePieces: [
      'Blazer o chaleco sastre estructurado luminoso',
      'Camisa popelina abierta sobre top limpio',
      'Pantalón pinzas de caída larga',
    ],
    colorimetrySeason: 'primavera',
    colorimetryLabel: 'Primavera Luminosa',
    imageUrl: zendayaEditorialImg,
    bio: 'Referente internacional de elegancia fresca: mezcla piezas sastre luminosas con aire relajado de pasarela callejera.',
    circularPick: 'Sastrería Fluida Marfil & Camisa Popelina',
    promptPreset:
      'Estilo Sartorial Fresco inspirado en Zendaya: blazer fluido luminoso, camisa abierta marfil, pantalón pinzas amplio y calzado limpio',
    paletteHexes: ['#FAF6EE', '#EAB308', '#FB7185', '#3B82F6'],
  },
  {
    id: 'inf_asap',
    name: 'A$AP Rocky',
    handle: '@asaprocky',
    role: 'Ícono Streetwear · Sartorial Circular',
    styleTag: 'Drip · Sartorial',
    styleDna: 'Sastrería vintage cruzada mezclada con denim urbano',
    signaturePieces: [
      'Blazer tweed vintage o bomber archival',
      'Polo tejido o camisa abierta',
      'Pantalón amplio con pliegues',
    ],
    colorimetrySeason: 'otono',
    colorimetryLabel: 'Otoño Cálido',
    imageUrl: asapSartorialImg,
    bio: 'Referente de la fusión entre sastrería de archivo, texturas tweed y actitud callejera sin reglas rígidas.',
    circularPick: 'Saco Tweed Vintage & Pantalón de Pliegues',
    promptPreset:
      'Estilo Sartorial Streetwear inspirado en A$AP Rocky: chaqueta tweed vintage cruzada sobre tejido fino, jeans amplios y botas clásicas',
    paletteHexes: ['#57534E', '#D6C0A6', '#1E293B', '#78350F'],
  },
  {
    id: 'inf_sora',
    name: 'Sora Choi',
    handle: '@sola5532',
    role: 'Top Model · Avant-Garde Monocromo',
    styleTag: 'Tech · Monocromo',
    styleDna: 'Capas negras arquitectónicas, cuero y botas chunky',
    signaturePieces: [
      'Abrigo o chaqueta corta negra estructurada',
      'Pantalón sastre ancho caída fluida',
      'Botas de cuero de suela gruesa',
    ],
    colorimetrySeason: 'invierno',
    colorimetryLabel: 'Invierno Profundo',
    imageUrl: soraMonochromeImg,
    bio: 'Musa de pasarela reconocida por su uniforme urbano arquitectónico con cuero resistente y botas duraderas.',
    circularPick: 'Chaqueta Cuero Arquitectónica & Pantalón Ancho',
    promptPreset:
      'Estilo Avant-Garde Urbano inspirado en Sora Choi: chaqueta corta estructurada, pantalón sastre ancho fluido y botas suela chunky',
    paletteHexes: ['#09090B', '#27272A', '#E4E4E7', '#52525B'],
  },
];
