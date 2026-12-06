import { 
  ClothingItem, MotivationalQuote, UserProfile, ColorFamily, 
  GarmentType, Occasion, StreetstyleOutfit, CommunityPost, StoreRecommendation 
} from '../types/wardrobe';

export const COLOR_CONFIG: Record<ColorFamily, { hex: string; label: string; textDark?: boolean }> = {
  Blanco: { hex: '#F8F9FA', label: 'Blanco / Crudo', textDark: true },
  Negro: { hex: '#18181B', label: 'Negro Profundo' },
  Azul: { hex: '#2563EB', label: 'Azul / Denim' },
  Beige: { hex: '#D6C0A6', label: 'Beige / Camel', textDark: true },
  Gris: { hex: '#64748B', label: 'Gris Neutro' },
  Marrón: { hex: '#78350F', label: 'Marrón / Chocolate' },
  Verde: { hex: '#15803D', label: 'Verde / Oliva' },
  Rojo: { hex: '#B91C1C', label: 'Rojo / Borgoña' },
  Amarillo: { hex: '#EAB308', label: 'Amarillo / Mostaza', textDark: true },
  Rosa: { hex: '#F472B6', label: 'Rosa / Palo' },
  Multicolor: { hex: 'linear-gradient(135deg, #f43f5e 0%, #3b82f6 50%, #10b981 100%)', label: 'Estampado / Multicolor' },
};

export const GARMENT_TYPE_CONFIG: Record<GarmentType, { label: string; singular: string; iconName: string }> = {
  superior: { label: 'Partes Superiores', singular: 'Top / Polera', iconName: 'Shirt' },
  inferior: { label: 'Partes Inferiores', singular: 'Pantalón / Jeans', iconName: 'Layers' },
  abrigo: { label: 'Chaquetas y Abrigos', singular: 'Chaqueta / Capa', iconName: 'ShieldAlert' },
  calzado: { label: 'Calzado y Zapatillas', singular: 'Zapatillas / Botas', iconName: 'Footprints' },
  vestido: { label: 'Vestidos & Enteritos', singular: 'Vestido', iconName: 'Sparkles' },
  accesorio: { label: 'Gorros y Accesorios', singular: 'Accesorio', iconName: 'Watch' },
};

export const MOTIVATIONAL_QUOTES: MotivationalQuote[] = [
  {
    id: 'q1',
    quote: 'La moda es lo que compras, pero el estilo urbano es lo que haces con ella.',
    author: 'Iris Apfel',
    theme: 'estilo'
  },
  {
    id: 'q2',
    quote: 'Vístete como si hoy fueras a encontrarte con tu peor enemigo.',
    author: 'Coco Chanel',
    theme: 'actitud'
  },
  {
    id: 'q3',
    quote: 'La elegancia no consiste en llamar la atención, sino en ser recordado.',
    author: 'Giorgio Armani',
    theme: 'confianza'
  },
  {
    id: 'q4',
    quote: 'La belleza comienza en el momento en que decides ser tú misma.',
    author: 'Coco Chanel',
    theme: 'autenticidad'
  },
  {
    id: 'q5',
    quote: 'Tu ropa no define quién eres, pero sí proyecta la energía con la que pisas la calle.',
    author: 'Tu Look Street Editorial',
    theme: 'actitud'
  }
];

export const INITIAL_USER: UserProfile = {
  id: 'guest',
  name: 'Invitado',
  email: '',
  avatar: '',
  stylePersona: 'Streetwear & Urban Minimal',
  location: 'Santiago, CL',
  isLoggedIn: false,
  plan: 'free',
};

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'usr_1',
    name: 'Valentina Morales',
    email: 'valentina.m@estilo.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    stylePersona: 'Streetwear & Urban Minimal',
    location: 'Santiago, CL',
    isLoggedIn: true,
    plan: 'free',
  },
  {
    id: 'usr_2',
    name: 'Carlos Reyes',
    email: 'carlos.reyes@techwear.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    stylePersona: 'Oversize Skate & Techwear',
    location: 'Buenos Aires, AR',
    isLoggedIn: true,
    plan: 'premium',
  }
];

// SIEMPRE VACÍO POR DEFECTO PARA EL USUARIO (Requerimiento explícito)
export const INITIAL_CLOTHES: ClothingItem[] = [];

// Prendas de ejemplo por si el usuario quiere probar en 1 clic
export const SAMPLE_STARTER_PACK: ClothingItem[] = [
  {
    id: 'item_1',
    name: 'Polerón Hoodie Oversize Lavado',
    type: 'superior',
    typeName: 'Hoodie Oversize',
    colorFamily: 'Negro',
    colorHex: '#18181B',
    brand: 'Urban Outfit Co.',
    imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    season: ['otono', 'invierno', 'primavera'],
    occasions: ['casual', 'deportivo'],
    tags: ['hoodie', 'oversize', 'streetwear', 'comodo'],
    timesWorn: 8,
    lastWorn: 'Ayer',
    favorite: true,
    material: '100% Algodón Rústico',
    createdAt: '2026-10-15',
  },
  {
    id: 'item_2',
    name: 'Pantalón Cargo Wide-Leg con Bolsillos',
    type: 'inferior',
    typeName: 'Pantalón Cargo',
    colorFamily: 'Verde',
    colorHex: '#15803D',
    brand: 'Dickies Skate',
    imageUrl: 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=800&q=80',
    season: ['primavera', 'otono', 'invierno'],
    occasions: ['casual', 'cita'],
    tags: ['cargo', 'verde oliva', 'ancho', 'utilitario'],
    timesWorn: 12,
    lastWorn: 'Hace 3 días',
    favorite: true,
    material: 'Ripstop resistente',
    createdAt: '2026-09-10',
  },
  {
    id: 'item_3',
    name: 'Zapatillas Retro Skate Suela Goma',
    type: 'calzado',
    typeName: 'Sneakers Urbanos',
    colorFamily: 'Blanco',
    colorHex: '#F8F9FA',
    brand: 'Adidas Samba / Gazelle Style',
    imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    season: ['primavera', 'verano', 'otono', 'invierno'],
    occasions: ['casual', 'oficina', 'deportivo'],
    tags: ['sneakers', 'retro', 'blanco', 'goma'],
    timesWorn: 24,
    lastWorn: 'Hoy',
    favorite: true,
    material: 'Cuero y gamuza',
    createdAt: '2026-08-01',
  },
  {
    id: 'item_4',
    name: 'Chaqueta Cazadora Bomber Vintage',
    type: 'abrigo',
    typeName: 'Bomber Jacket',
    colorFamily: 'Negro',
    colorHex: '#18181B',
    brand: 'Alpha Thrifted',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    season: ['otono', 'invierno'],
    occasions: ['casual', 'cita', 'fiesta'],
    tags: ['bomber', 'vintage', 'segunda mano', 'capas'],
    timesWorn: 15,
    lastWorn: 'Hace 2 días',
    favorite: true,
    material: 'Nylon satinado',
    createdAt: '2026-08-20',
  }
];

export const DEMO_SCAN_PRESETS = [
  {
    name: 'Polera Gráfica Vintage 90s',
    type: 'superior' as GarmentType,
    typeName: 'T-Shirt Boxy Fit',
    colorFamily: 'Negro' as ColorFamily,
    colorHex: '#18181B',
    brand: 'Vintage Thrift',
    imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    season: ['primavera', 'verano'] as ('primavera' | 'verano' | 'otono' | 'invierno')[],
    occasions: ['casual', 'cita'] as Occasion[],
    tags: ['vintage', 'estampado', 'boxy', 'urbano'],
    material: 'Algodón pesado 260gsm',
  },
  {
    name: 'Baggy Jeans Desgastados',
    type: 'inferior' as GarmentType,
    typeName: 'Jeans Baggy 90s',
    colorFamily: 'Azul' as ColorFamily,
    colorHex: '#2563EB',
    brand: "Levi's Silvertab",
    imageUrl: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    season: ['primavera', 'verano', 'otono', 'invierno'] as ('primavera' | 'verano' | 'otono' | 'invierno')[],
    occasions: ['casual', 'deportivo'] as Occasion[],
    tags: ['baggy', 'denim', 'skate', 'holgado'],
    material: '100% Algodón',
  },
  {
    name: 'Chaqueta Rompevientos Colorblock',
    type: 'abrigo' as GarmentType,
    typeName: 'Windbreaker 90s',
    colorFamily: 'Azul' as ColorFamily,
    colorHex: '#2563EB',
    brand: 'Nike Vintage',
    imageUrl: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80',
    season: ['primavera', 'otono'] as ('primavera' | 'verano' | 'otono' | 'invierno')[],
    occasions: ['casual', 'deportivo'] as Occasion[],
    tags: ['windbreaker', 'retro', 'ligero', 'urbano'],
    material: 'Poliamida reciclada',
  },
  {
    name: 'Gorro Beanie de Punto Acanalado',
    type: 'accesorio' as GarmentType,
    typeName: 'Beanie Street',
    colorFamily: 'Beige' as ColorFamily,
    colorHex: '#D6C0A6',
    brand: 'Carhartt WIP',
    imageUrl: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=800&q=80',
    season: ['otono', 'invierno'] as ('primavera' | 'verano' | 'otono' | 'invierno')[],
    occasions: ['casual'] as Occasion[],
    tags: ['beanie', 'lana', 'gorro', 'skate'],
    material: 'Punto acrílico elástico',
  }
];

// OUTFITS URBANOS DE OTRAS PERSONAS (Inspiración Streetstyle de la comunidad)
export const STREETSTYLE_OUTFITS: StreetstyleOutfit[] = [
  {
    id: 'st_1',
    creator: {
      name: 'Matías Silva',
      handle: '@mati.urbanstyle',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
      city: 'Santiago Centro, CL',
    },
    title: 'Oversize 90s Grunge & Baggy Denim',
    urbanVibe: 'Streetwear 90s',
    description: 'Look relajado para caminar por la ciudad: polerón amplio sobre jeans anchos tiro medio y zapatillas skate desgastadas.',
    fullImageUrl: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=80',
    tags: ['oversize', 'baggy', 'retro-skate', 'street'],
    likes: 342,
    isLiked: false,
    pieces: [
      { name: 'Hoodie Washed Gris carbón', brand: 'Feria Vintage Barrio Italia', type: 'superior', isSecondHand: true },
      { name: 'Baggy Denim desgastado', brand: "Levi's 550", type: 'inferior', isSecondHand: true },
      { name: 'Sneakers Vans Knu Skool', brand: 'Vans Skate', type: 'calzado' },
    ]
  },
  {
    id: 'st_2',
    creator: {
      name: 'Javiera Gómez',
      handle: '@javi.layers',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
      city: 'Valparaíso, CL',
    },
    title: 'Tokyo Street Minimal & Trench Corto',
    urbanVibe: 'Tokyo Minimal',
    description: 'Capas limpias con pantalón sastre amplio y mocasines con suela track gruesa para contraste urbano.',
    fullImageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
    tags: ['minimal', 'sartorial-urbano', 'track-sole', 'capas'],
    likes: 519,
    isLiked: true,
    pieces: [
      { name: 'Trench corto cruzado beige', brand: 'Segunda Mano Bstar', type: 'abrigo', isSecondHand: true },
      { name: 'Pantalón pinzas grafito', brand: 'Sandro Archive', type: 'inferior' },
      { name: 'Zapatillas platform Chunky', brand: 'New Balance 550', type: 'calzado' },
    ]
  },
  {
    id: 'st_3',
    creator: {
      name: 'Diego Morales',
      handle: '@diego_thrift',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
      city: 'Buenos Aires, AR',
    },
    title: 'Cazadora Cuero Biker & Cargo Militar',
    urbanVibe: 'Utilitario Dark',
    description: 'Chaqueta de cuero rescatada en feria vintage combinada con pantalón cargo militar y beanie negro.',
    fullImageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80',
    tags: ['biker', 'cuero-vintage', 'cargo', 'dark-urban'],
    likes: 428,
    isLiked: false,
    pieces: [
      { name: 'Chaqueta Biker de Cuero 80s', brand: 'Feria San Telmo Vintage', type: 'abrigo', isSecondHand: true },
      { name: 'Pantalón Cargo Heavyweight', brand: 'Carhartt WIP', type: 'inferior' },
      { name: 'Botas Chelsea Suela Dentada', brand: 'Dr. Martens 2976', type: 'calzado' },
    ]
  },
  {
    id: 'st_4',
    creator: {
      name: 'Esteban Cruz',
      handle: '@esteban.skate',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      city: 'Santiago Poniente, CL',
    },
    title: 'Skater 90s con Polerón Boxy & Zapatillas Retro',
    urbanVibe: 'Skate 90s',
    description: 'Comodidad para patinar y recorrer la calle: polerón de algodón grueso lavado, bermudas cargo y zapatillas bajas.',
    fullImageUrl: 'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80',
    tags: ['skater', 'boxy-fit', 'sneakers', 'calle'],
    likes: 389,
    isLiked: true,
    pieces: [
      { name: 'Hoodie Boxy Gris Lavado', brand: 'Thrift Skate Shop', type: 'superior', isSecondHand: true },
      { name: 'Pantalón Chino Ancho Khaki', brand: 'Dickies 874', type: 'inferior' },
      { name: 'Zapatillas Retro Skate', brand: 'Adidas Skateboarding', type: 'calzado' },
    ]
  },
  {
    id: 'st_5',
    creator: {
      name: 'Lucas Varela',
      handle: '@lucas_techwear',
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
      city: 'Concepción, CL',
    },
    title: 'Techwear Urbano & Cazadora Utilitaria',
    urbanVibe: 'Techwear Urbano',
    description: 'Estilo funcional con bolsillos tácticos, polera básica heavyweight y zapatillas trail running para lluvia suave.',
    fullImageUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80',
    tags: ['techwear', 'utilitario', 'resistencia', 'urbano'],
    likes: 462,
    isLiked: false,
    pieces: [
      { name: 'Chaqueta Utilitaria Impermeable', brand: 'ACG Vintage', type: 'abrigo', isSecondHand: true },
      { name: 'Pantalón Técnico Negro Cordura', brand: 'Guerrilla Tech', type: 'inferior' },
      { name: 'Zapatillas Salomon XT-6 Style', brand: 'Trail Urbano', type: 'calzado' },
    ]
  },
  {
    id: 'st_6',
    creator: {
      name: 'Maya Chen',
      handle: '@maya.subculture',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      city: 'Valparaíso, CL',
    },
    title: 'Chaqueta Puffer Acolchada & Baggy Negro',
    urbanVibe: 'Streetwear Puffer',
    description: 'Silueta amplia con chaqueta acolchada corta sobre jeans anchos negros y bufanda de lana suave.',
    fullImageUrl: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=900&q=80',
    tags: ['puffer', 'volumen', 'calor', 'negro'],
    likes: 615,
    isLiked: true,
    pieces: [
      { name: 'Puffer Jacket Corta Acolchada', brand: 'The North Face Vintage', type: 'abrigo', isSecondHand: true },
      { name: 'Pantalón Baggy Denim Negro', brand: 'Levi’s Skate', type: 'inferior' },
      { name: 'Gorra Beanie Lana Gruesa', brand: 'Carhartt', type: 'accesorio' },
    ]
  },
  {
    id: 'st_7',
    creator: {
      name: 'Bastián Vega',
      handle: '@basti.drip',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      city: 'Providencia, CL',
    },
    title: 'Drip Heavyweight Mocha & Cargo Stacked',
    urbanVibe: 'Drip Urbano',
    description: 'Hoodie boxy lavado en tonos tierra, cargo stacked amplio y zapatillas retro de gamuza para presencia en calle.',
    fullImageUrl: 'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80',
    tags: ['drip', 'baggy', 'cargo', 'mocha'],
    likes: 534,
    isLiked: false,
    pieces: [
      { name: 'Hoodie Heavyweight Mocha', brand: 'Street Archive', type: 'superior', isSecondHand: true },
      { name: 'Pantalón Cargo Stacked Tierra', brand: 'Cargos Lab', type: 'inferior' },
      { name: 'Sneakers Gamuza Retro', brand: 'Archivo Street', type: 'calzado' },
    ]
  },
  {
    id: 'st_8',
    creator: {
      name: 'Antonia Paredes',
      handle: '@anto.y2k',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=200&q=80',
      city: 'Ñuñoa, CL',
    },
    title: 'Y2K Racing Jacket & Denim Lavado',
    urbanVibe: 'Y2K Revival',
    description: 'Chaqueta biker dosmilera rescatada de feria, jeans anchos tiro medio y runners plateados con gafas envolventes.',
    fullImageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80',
    tags: ['y2k', 'racing', 'denim', 'retro'],
    likes: 491,
    isLiked: true,
    pieces: [
      { name: 'Chaqueta Racing Vintage', brand: 'Feria Bandera', type: 'abrigo', isSecondHand: true },
      { name: 'Denim Ancho Tiro Medio', brand: 'Vintage 2000s', type: 'inferior', isSecondHand: true },
      { name: 'Runners Silver Mesh', brand: 'Archivo Y2K', type: 'calzado' },
    ]
  }
];

export interface CommunityZonePreset {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

export const COMMUNITY_ZONES: CommunityZonePreset[] = [
  { id: 'providencia', label: 'Providencia, Santiago', lat: -33.4288, lng: -70.6143 },
  { id: 'nunoa', label: 'Ñuñoa, Santiago', lat: -33.4569, lng: -70.6004 },
  { id: 'santiago_centro', label: 'Santiago Centro', lat: -33.4489, lng: -70.6693 },
  { id: 'las_condes', label: 'Las Condes, Santiago', lat: -33.4109, lng: -70.5752 },
  { id: 'maipu', label: 'Maipú, Santiago', lat: -33.5108, lng: -70.7574 },
  { id: 'valparaiso', label: 'Valparaíso / Viña', lat: -33.0472, lng: -71.6127 },
];

// PUBLICACIONES DE LA COMUNIDAD (Intercambios, Venta y Regalos para dar más vida a la ropa)
export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post_1',
    authorId: 'seed_camila',
    author: {
      name: 'Camila Rojas',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      location: 'Providencia, Santiago',
      rating: 4.9,
    },
    lat: -33.4265,
    lng: -70.6112,
    zoneLabel: 'Providencia, Santiago',
    type: 'intercambio',
    title: 'Chaqueta Bomber Vintage 90s (Swap por polerón o baggy denim)',
    description: 'La usé un par de veces, está en perfecto estado. Me encantaría darle una segunda vida con alguien cercano a cambio de un polerón con gorro o denim ancho talla M.',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    size: 'Talla M / Oversize S',
    condition: 'excelente',
    price: 'Intercambio directo (Swap)',
    tags: ['intercambio', 'vintage', 'bomber', 'circular'],
    likes: 27,
    isLiked: false,
    comments: [
      {
        id: 'c1',
        author: 'Nicolás B.',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        text: '¡Hola Camila! Tengo un hoodie negro talla M que no uso, ¿te tinca intercambiar cerca de Metro Los Leones?',
        time: 'Hace 2 horas',
      },
      {
        id: 'c2',
        author: 'Camila Rojas',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        text: '¡Me encanta! Coordinamos entrega en la tarde.',
        time: 'Hace 45 min',
      },
    ],
    createdAt: 'Hoy a las 10:30',
  },
  {
    id: 'post_2',
    authorId: 'seed_ignacio',
    author: {
      name: 'Ignacio Fuentes',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      location: 'Ñuñoa, Santiago',
      rating: 5.0,
    },
    lat: -33.4552,
    lng: -70.5988,
    zoneLabel: 'Ñuñoa, Santiago',
    type: 'regalo',
    title: 'Camisa de franela a cuadros grunge (Regalo comunitario)',
    description: 'La camisa está impecable pero me quedó chica. Prefiero regalarla a alguien del barrio que le sirva para su clóset en vez de tenerla guardada.',
    imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
    size: 'Talla S',
    condition: 'buen_estado',
    price: 'Gratis (Regalo comunitario)',
    tags: ['regalo', 'donacion', 'franela', 'segunda-vida'],
    likes: 45,
    isLiked: true,
    comments: [
      {
        id: 'c3',
        author: 'Sofía M.',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        text: '¡Qué buena iniciativa Ignacio! Estoy cerca de Plaza Ñuñoa, ¿puedo pasar hoy?',
        time: 'Hace 1 hora',
      },
    ],
    createdAt: 'Ayer',
  },
  {
    id: 'post_3',
    authorId: 'seed_florencia',
    author: {
      name: 'Florencia Vidal',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
      location: 'Las Condes, Santiago',
      rating: 4.8,
    },
    lat: -33.4126,
    lng: -70.5789,
    zoneLabel: 'Las Condes, Santiago',
    type: 'venta',
    title: 'Zapatillas Retro Blancas Vintage en excelente estado',
    description: 'Puestas solo 3 veces. Las vendo a precio accesible para que alguien de la zona las aproveche y sigan circulando.',
    imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    size: '38 EU / 7 US',
    condition: 'como_nuevo',
    price: '$18.000 CLP (Negociable)',
    tags: ['venta-consciente', 'zapatillas', 'sneakers', 'reutilizar'],
    likes: 31,
    isLiked: false,
    comments: [
      {
        id: 'c4',
        author: 'Martina P.',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=150&q=80',
        text: '¿Entregas en estación Escuela Militar?',
        time: 'Hace 3 horas',
      },
    ],
    createdAt: 'Hace 2 días',
  },
  {
    id: 'post_4',
    authorId: 'seed_tomas',
    author: {
      name: 'Tomás Herrera',
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
      location: 'Santiago Centro',
      rating: 4.9,
    },
    lat: -33.4438,
    lng: -70.6542,
    zoneLabel: 'Santiago Centro',
    type: 'intercambio',
    title: 'Jeans Baggy Denim Azul Lavado Talla 32',
    description: 'Corte ancho estilo 90s en muy buen estado. Busco intercambiar por chaqueta ligera o camiseta boxy.',
    imageUrl: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    size: 'Talla 32 / M',
    condition: 'buen_estado',
    price: 'Intercambio (Barrio Lastarria / Centro)',
    tags: ['denim', 'baggy', 'swap', 'centro'],
    likes: 19,
    isLiked: false,
    comments: [],
    createdAt: 'Hace 5 horas',
  },
];

// TIENDAS DE SEGUNDA MANO Y MODA CIRCULAR RECOMENDADAS SI FALTA UNA PRENDA
export const SECOND_HAND_STORES: StoreRecommendation[] = [
  {
    id: 'store_1',
    storeName: 'Renueva Tu Clóset & Vinted Latam',
    type: 'segunda_mano',
    headline: 'Comunidad de compra y venta de ropa pre-amada',
    description: 'Encuentra chaquetas, hoodies y denim de segunda mano garantizados y a precios accesibles.',
    badge: '♻️ 100% Moda Circular',
    url: 'https://www.renuevatucloset.com',
    priceLevel: '$',
  },
  {
    id: 'store_2',
    storeName: 'Ferias Vintage & Tiendas de Segunda Mano Locales',
    type: 'vintage',
    headline: 'Piezas únicas rescatadas de los 80s y 90s',
    description: 'Encuentra prendas urbanas exclusivas, chaquetas de cuero y bombers con historia.',
    badge: '⚡ Streetwear Auténtico',
    url: 'https://www.instagram.com/explore/tags/vintagestreetwear',
    priceLevel: '$$',
  },
  {
    id: 'store_3',
    storeName: 'Vestiaire Collective / Depop Urbano',
    type: 'moda_circular',
    headline: 'Ropa urbana y marcas icónicas verificadas',
    description: 'Ropa de marcas skate y streetwear de segunda mano con envío seguro.',
    badge: '✨ Piezas Verificadas',
    url: 'https://www.depop.com',
    priceLevel: '$$',
  },
  {
    id: 'store_4',
    storeName: 'Zalando Pre-Owned / ASOS Circular',
    type: 'online_sostenible',
    headline: 'Sección circular de tiendas online oficiales',
    description: 'Prendas con garantía de durabilidad y política de retorno circular.',
    badge: '🌿 Eco Friendly',
    url: 'https://www.asos.com/discover/circular-collection',
    priceLevel: '$$',
  }
];
