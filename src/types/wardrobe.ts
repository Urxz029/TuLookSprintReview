export type GarmentType =
  | 'superior' // Tops, Camisas, Poleras, Sweaters
  | 'inferior' // Pantalones, Jeans, Faldas, Shorts
  | 'abrigo' // Chaquetas, Blazers, Abrigos
  | 'calzado' // Zapatillas, Botas, Zapatos, Mocasines
  | 'vestido' // Vestidos, Enteritos
  | 'accesorio'; // Bolsos, Cinturones, Gorros, Bufandas

export type ColorFamily =
  | 'Blanco'
  | 'Negro'
  | 'Azul'
  | 'Beige'
  | 'Gris'
  | 'Marrón'
  | 'Verde'
  | 'Rojo'
  | 'Amarillo'
  | 'Rosa'
  | 'Multicolor';

export type Occasion = 'casual' | 'oficina' | 'elegante' | 'cita' | 'deportivo' | 'fiesta';

export type WeatherType = 'soleado' | 'templado' | 'fresco' | 'lluvioso' | 'frio';

export type ComfortLevel = 'ultra_comodo' | 'equilibrado' | 'estructurado';

export type UrbanStylePreference = string;

export type StyleArchetypeId =
  | 'drip'
  | 'y2k'
  | 'baggy'
  | 'urbano'
  | 'techwear'
  | 'minimal'
  | 'vintage'
  | 'old_money'
  | 'custom';

export type UserPlan = 'free' | 'premium';

export interface DailyUsage {
  date: string;
  outfitsGenerated: number; // Max 2 in free
  weatherChecks: number; // Max 1 in free
}

export interface ClothingItem {
  id: string;
  name: string;
  type: GarmentType;
  typeName: string;
  colorFamily: ColorFamily;
  colorHex: string;
  secondaryColorHex?: string;
  brand?: string;
  imageUrl: string;
  season: ('primavera' | 'verano' | 'otono' | 'invierno')[];
  occasions: Occasion[];
  tags: string[];
  timesWorn: number;
  lastWorn?: string;
  favorite: boolean;
  material?: string;
  createdAt: string;
  isSuggested?: boolean;
  storeOrigin?: string;
  countryOrigin?: string;
}

export type ColorimetrySeason = 'invierno' | 'verano' | 'otono' | 'primavera';

export type SkinUndertone = 'frio' | 'calido' | 'neutro' | 'oliva';

export type ContrastLevel = 'alto' | 'medio' | 'bajo';

export type ColorVariationMode = 'varied' | 'monochrome';

export type StyleOriginPreference = 'mixed' | 'chile' | 'international';

export interface UserColorimetry {
  season: ColorimetrySeason;
  seasonLabel: string;
  undertone: SkinUndertone;
  undertoneLabel: string;
  contrast: ContrastLevel;
  source: 'estacion' | 'manual' | 'photo_ai' | 'photo_optical';
  palette: string[];
  bestColorFamilies: ColorFamily[];
  avoidHint: string;
  advice: string;
  skinToneLabel?: string;
  samplePhotoUrl?: string;
}

export interface FashionInfluencer {
  id: string;
  name: string;
  handle: string;
  role: string;
  styleTag: string;
  styleDna: string;
  signaturePieces: string[];
  colorimetrySeason: ColorimetrySeason;
  colorimetryLabel: string;
  imageUrl: string;
  bio: string;
  circularPick: string;
  promptPreset: string;
  paletteHexes: string[];
}

export interface Outfit {
  id: string;
  title: string;
  description: string;
  styleAdvice: string;
  colorTheory: string;
  occasion: Occasion;
  weather: WeatherType;
  items: {
    superior?: ClothingItem;
    inferior?: ClothingItem;
    abrigo?: ClothingItem;
    calzado?: ClothingItem;
    accesorio?: ClothingItem;
    vestido?: ClothingItem;
  };
  score: number;
  createdAt: string;
  isDailyRecommendation?: boolean;
  compositeLookUrl?: string;
  aiCustomNote?: string;
  urbanVibe?: string;
  comfortLevel?: ComfortLevel;
  isAiGenerated?: boolean;
  generatedPrompt?: string;
  visualSceneCue?: string;
  aiNotice?: string;
  styleArchetype?: StyleArchetypeId;
  colorMode?: ColorVariationMode;
  styleOrigin?: StyleOriginPreference;
  appliedColorimetry?: {
    seasonLabel: string;
    undertoneLabel: string;
    palette: string[];
  };
  inspiredByInfluencer?: {
    id: string;
    name: string;
    handle: string;
    styleDna: string;
  };
}

export type AuthProviderType =
  | 'google'
  | 'password'
  | 'anonymous'
  | 'github'
  | 'apple'
  | 'microsoft'
  | 'email_link';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  stylePersona: string;
  location: string;
  isLoggedIn: boolean;
  plan?: UserPlan;
  authProvider?: AuthProviderType;
}

export interface MotivationalQuote {
  id: string;
  quote: string;
  author: string;
  theme: 'confianza' | 'estilo' | 'autenticidad' | 'actitud';
}

export interface CommunityComment {
  id: string;
  authorId?: string;
  author: string;
  avatar: string;
  text: string;
  time: string;
}

export interface CommunityPost {
  id: string;
  authorId?: string;
  author: {
    name: string;
    avatar: string;
    location: string;
    rating: number;
  };
  lat: number;
  lng: number;
  zoneLabel: string;
  type: 'intercambio' | 'venta' | 'regalo';
  title: string;
  description: string;
  imageUrl: string;
  size: string;
  condition: 'como_nuevo' | 'excelente' | 'buen_estado' | 'vintage';
  price?: string;
  tags: string[];
  likes: number;
  isLiked?: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export interface StreetstyleOutfit {
  id: string;
  creator: {
    name: string;
    handle: string;
    avatar: string;
    city: string;
  };
  title: string;
  urbanVibe: string;
  description: string;
  fullImageUrl: string;
  tags: string[];
  likes: number;
  isLiked?: boolean;
  pieces: {
    name: string;
    brand: string;
    type: GarmentType;
    isSecondHand?: boolean;
  }[];
}

export interface StoreRecommendation {
  id: string;
  storeName: string;
  type: 'segunda_mano' | 'moda_circular' | 'vintage' | 'online_sostenible';
  headline: string;
  description: string;
  badge: string;
  url: string;
  priceLevel: '$' | '$$' | '$$$';
}

export interface TravelDestination {
  id: string;
  city: string;
  country: string;
  climateName: string;
  tempAverage: string;
  weatherType: WeatherType;
  packingAdvice: string;
  heroImage: string;
}
