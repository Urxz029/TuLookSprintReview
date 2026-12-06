import React, { useState, useMemo } from 'react';
import {
  Search,
  Camera,
  Heart,
  Trash2,
  Shirt,
  X,
  ArrowUpDown,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ClothingItem, ColorFamily, GarmentType, UserPlan } from '../types/wardrobe';
import { COLOR_CONFIG, GARMENT_TYPE_CONFIG } from '../data/initialWardrobe';
import { SafeImage } from './SafeImage';

interface WardrobeGalleryProps {
  clothes: ClothingItem[];
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onMarkWorn: (id: string) => void;
  onOpenScanner: () => void;
  onSelectForOutfit?: (item: ClothingItem) => void;
  onLoadSampleWardrobe?: () => void;
  userPlan?: UserPlan;
  onOpenPremium?: () => void;
  isDark?: boolean;
}

type SortByOption = 'recent' | 'type' | 'color' | 'most_worn' | 'favorites';

const TYPE_ORDER: GarmentType[] = [
  'superior',
  'inferior',
  'abrigo',
  'calzado',
  'vestido',
  'accesorio',
];

const TYPE_SHORT_LABELS: Record<GarmentType, string> = {
  superior: 'Camisetas',
  inferior: 'Pantalones',
  abrigo: 'Chaquetas',
  calzado: 'Calzado',
  vestido: 'Vestidos',
  accesorio: 'Accesorios',
};

const COLOR_ORDER = Object.keys(COLOR_CONFIG) as ColorFamily[];

const SORT_OPTIONS: { id: SortByOption; label: string }[] = [
  { id: 'recent', label: 'Recientes' },
  { id: 'type', label: 'Por tipo' },
  { id: 'color', label: 'Por color' },
  { id: 'most_worn', label: 'Más usadas' },
  { id: 'favorites', label: 'Favoritas' },
];

export const WardrobeGallery: React.FC<WardrobeGalleryProps> = ({
  clothes,
  onToggleFavorite,
  onDeleteItem,
  onMarkWorn,
  onOpenScanner,
  onSelectForOutfit,
  onLoadSampleWardrobe,
  userPlan = 'free',
  onOpenPremium,
  isDark = false,
}) => {
  const [selectedType, setSelectedType] = useState<GarmentType | 'all'>('all');
  const [selectedColor, setSelectedColor] = useState<ColorFamily | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortByOption>('recent');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showColorStrip, setShowColorStrip] = useState(false);
  const [selectedItemDetail, setSelectedItemDetail] = useState<ClothingItem | null>(null);

  const maxCapacity = userPlan === 'premium' ? 250 : 50;

  const filteredClothes = useMemo(() => {
    const filtered = clothes.filter((item) => {
      if (selectedType !== 'all' && item.type !== selectedType) return false;
      if (selectedColor !== 'all' && item.colorFamily !== selectedColor) return false;
      if (onlyFavorites && !item.favorite) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesBrand = item.brand?.toLowerCase().includes(q) || false;
        const matchesMaterial = item.material?.toLowerCase().includes(q) || false;
        const matchesTypeName = item.typeName?.toLowerCase().includes(q) || false;
        const matchesColor = item.colorFamily.toLowerCase().includes(q);
        const matchesTag = item.tags.some((t) => t.toLowerCase().includes(q));
        if (
          !matchesName &&
          !matchesBrand &&
          !matchesMaterial &&
          !matchesTypeName &&
          !matchesColor &&
          !matchesTag
        ) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'type') {
        const typeDiff = TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type);
        if (typeDiff !== 0) return typeDiff;
        return COLOR_ORDER.indexOf(a.colorFamily) - COLOR_ORDER.indexOf(b.colorFamily);
      }
      if (sortBy === 'color') {
        const colorDiff = COLOR_ORDER.indexOf(a.colorFamily) - COLOR_ORDER.indexOf(b.colorFamily);
        if (colorDiff !== 0) return colorDiff;
        return TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type);
      }
      if (sortBy === 'most_worn') {
        return b.timesWorn - a.timesWorn;
      }
      if (sortBy === 'favorites') {
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [clothes, selectedType, selectedColor, onlyFavorites, searchQuery, sortBy]);

  const groupedSections = useMemo(() => {
    if (sortBy === 'type') {
      return TYPE_ORDER.map((t) => ({
        key: t,
        title: TYPE_SHORT_LABELS[t] || t,
        colorHex: undefined as string | undefined,
        items: filteredClothes.filter((item) => item.type === t),
      })).filter((group) => group.items.length > 0);
    }
    if (sortBy === 'color') {
      return COLOR_ORDER.map((c) => ({
        key: c,
        title: c,
        colorHex: COLOR_CONFIG[c]?.hex,
        items: filteredClothes.filter((item) => item.colorFamily === c),
      })).filter((group) => group.items.length > 0);
    }
    return null;
  }, [filteredClothes, sortBy]);

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-[0_6px_24px_-10px_rgba(67,56,202,0.1)]';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const hasActiveFilters =
    selectedType !== 'all' ||
    selectedColor !== 'all' ||
    onlyFavorites ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'recent';

  const resetAllFilters = () => {
    setSelectedType('all');
    setSelectedColor('all');
    setSortBy('recent');
    setOnlyFavorites(false);
    setSearchQuery('');
  };

  const renderGarmentCard = (item: ClothingItem) => {
    const colorConf = COLOR_CONFIG[item.colorFamily];

    return (
      <article
        key={item.id}
        onClick={() => setSelectedItemDetail(item)}
        className={`group rounded-2xl border overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${cardBg} ${
          isDark ? 'hover:border-indigo-600/70' : 'hover:border-indigo-300'
        }`}
      >
        <div className="relative aspect-[4/5] bg-slate-950 overflow-hidden">
          <SafeImage
            src={item.imageUrl}
            alt={item.name}
            fallbackLabel={item.name}
            accentColor={item.colorHex}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            loading="lazy"
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
            aria-label={item.favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              item.favorite
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-black/40 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${item.favorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="p-3 space-y-1">
          <p className="text-xs sm:text-sm font-semibold truncate leading-snug">{item.name}</p>
          <div className={`flex items-center gap-1.5 text-[11px] ${textMuted} truncate`}>
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-black/15 dark:border-white/20"
              style={{ background: item.colorHex || colorConf?.hex }}
            />
            <span>{item.colorFamily}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{item.typeName || GARMENT_TYPE_CONFIG[item.type]?.singular}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums flex-shrink-0">{item.timesWorn}u</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Encabezado colorido y ordenado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-indigo-600 dark:text-indigo-400">
            Colección Personal
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mt-0.5">
            Mi Armario
          </h2>
          <p className={`text-xs sm:text-sm ${textMuted} mt-1 flex items-center gap-2 tabular-nums`}>
            <span>
              {clothes.length} de {maxCapacity} prendas guardadas
            </span>
            {userPlan === 'free' && onOpenPremium && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline transition-colors"
                >
                  Ampliar capacidad
                </button>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenScanner}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all self-start sm:self-auto whitespace-nowrap bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white shadow-sm"
        >
          <Camera className="w-4 h-4" />
          <span>Subir o escanear prenda</span>
        </button>
      </div>

      {clothes.length === 0 ? (
        <div className={`rounded-3xl border p-8 sm:p-14 text-center max-w-lg mx-auto space-y-4 my-4 ${cardBg}`}>
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
            <Shirt className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-serif font-bold">Tu armario está vacío</h3>
            <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
              Sube una foto o usa tu cámara. Detectamos automáticamente el tipo y el color de tu prenda.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenScanner}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-rose-600 text-white shadow-sm"
            >
              <Camera className="w-4 h-4" />
              <span>Escanear primera prenda</span>
            </button>
            {onLoadSampleWardrobe && (
              <button
                type="button"
                onClick={onLoadSampleWardrobe}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium border ${
                  isDark
                    ? 'border-indigo-900 text-slate-200 hover:bg-indigo-950/60'
                    : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                Cargar prendas de ejemplo
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Barra ordenada: búsqueda + orden + color + favoritas */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className={`w-4 h-4 absolute left-3.5 top-3 ${textMuted}`} />
                <input
                  type="text"
                  placeholder="Buscar por nombre, marca o color..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-9 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
                    isDark
                      ? 'bg-[#161726] border-indigo-950 text-slate-100 placeholder:text-slate-500'
                      : 'bg-white border-indigo-100 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                    className={`absolute right-3 top-3 ${textMuted}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                <div
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs whitespace-nowrap ${
                    isDark
                      ? 'bg-[#161726] border-indigo-950 text-slate-200'
                      : 'bg-white border-indigo-100 text-slate-800'
                  }`}
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-500" />
                  <select
                    aria-label="Ordenar prendas"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortByOption)}
                    className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option
                        key={opt.id}
                        value={opt.id}
                        className={isDark ? 'bg-[#161726] text-slate-100' : 'bg-white text-slate-900'}
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowColorStrip((v) => !v)}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    selectedColor !== 'all' || showColorStrip
                      ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                      : isDark
                      ? 'bg-[#161726] border-indigo-950 text-slate-300 hover:border-indigo-700'
                      : 'bg-white border-indigo-100 text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{selectedColor !== 'all' ? selectedColor : 'Color'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyFavorites((v) => !v)}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    onlyFavorites
                      ? 'bg-rose-600 text-white border-rose-600'
                      : isDark
                      ? 'bg-[#161726] border-indigo-950 text-slate-300 hover:border-indigo-700'
                      : 'bg-white border-indigo-100 text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
                  <span>Favoritas</span>
                </button>
              </div>
            </div>

            {/* Tira única de categorías por tipo */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedType === 'all'
                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-100 hover:bg-indigo-950/60'
                    : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                Todas ({clothes.length})
              </button>

              {TYPE_ORDER.map((t) => {
                const count = clothes.filter((c) => c.type === t).length;
                const active = selectedType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(active ? 'all' : t)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-100 hover:bg-indigo-950/60'
                        : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
                    }`}
                  >
                    {TYPE_SHORT_LABELS[t]}
                    {count > 0 && <span className="ml-1 opacity-75 tabular-nums">{count}</span>}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-auto px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap"
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* Paleta de colores expandible */}
            {showColorStrip && (
              <div className={`p-3 rounded-2xl border flex flex-wrap items-center gap-2 ${cardBg}`}>
                <button
                  type="button"
                  onClick={() => setSelectedColor('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    selectedColor === 'all'
                      ? 'bg-indigo-600 text-white'
                      : textMuted
                  }`}
                >
                  Todos
                </button>
                {COLOR_ORDER.map((col) => {
                  const conf = COLOR_CONFIG[col];
                  const active = selectedColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedColor(active ? 'all' : col)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : isDark
                          ? 'border-indigo-950 text-slate-300 hover:border-indigo-700'
                          : 'border-indigo-100 text-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ background: conf.hex }}
                      />
                      <span>{col}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grilla limpia */}
          {filteredClothes.length === 0 ? (
            <div className={`p-10 text-center rounded-2xl border ${cardBg}`}>
              <p className={`text-sm ${textMuted}`}>No hay prendas con estos filtros.</p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Mostrar todo mi armario
              </button>
            </div>
          ) : groupedSections ? (
            <div className="space-y-7 pt-1">
              {groupedSections.map((group) => (
                <section key={group.key} className="space-y-3">
                  <div
                    className={`flex items-center justify-between pb-2 border-b ${
                      isDark ? 'border-indigo-950' : 'border-indigo-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {group.colorHex && (
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ background: group.colorHex }}
                        />
                      )}
                      <h3 className="text-base font-serif font-bold">{group.title}</h3>
                    </div>
                    <span className={`text-xs tabular-nums ${textMuted}`}>{group.items.length}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {group.items.map(renderGarmentCard)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 pt-1">
              {filteredClothes.map(renderGarmentCard)}
            </div>
          )}
        </div>
      )}

      {/* Modal de detalle con botón directo a Estilista IA */}
      {selectedItemDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className={`relative w-full max-w-sm rounded-3xl border p-5 shadow-2xl ${cardBg}`}>
            <button
              type="button"
              onClick={() => setSelectedItemDetail(null)}
              aria-label="Cerrar detalle"
              className={`absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center ${
                isDark ? 'hover:bg-indigo-950 text-slate-400' : 'hover:bg-indigo-50 text-slate-500'
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-square rounded-2xl overflow-hidden bg-slate-950 mb-4">
              <SafeImage
                src={selectedItemDetail.imageUrl}
                alt={selectedItemDetail.name}
                fallbackLabel={selectedItemDetail.name}
                accentColor={selectedItemDetail.colorHex}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1.5 mb-5">
              <div className={`text-xs ${textMuted} flex items-center gap-1.5`}>
                <span>{selectedItemDetail.colorFamily}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedItemDetail.typeName ||
                    GARMENT_TYPE_CONFIG[selectedItemDetail.type]?.singular}
                </span>
                {selectedItemDetail.brand && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{selectedItemDetail.brand}</span>
                  </>
                )}
              </div>
              <h3 className="text-lg font-serif font-bold leading-snug">
                {selectedItemDetail.name}
              </h3>
              {selectedItemDetail.material && (
                <p className={`text-xs ${textMuted}`}>
                  Material: {selectedItemDetail.material}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {onSelectForOutfit && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedItemDetail;
                    setSelectedItemDetail(null);
                    onSelectForOutfit(target);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Usar en Estilista IA</span>
                </button>
              )}

              <div
                className={`flex items-center justify-between pt-3 border-t ${
                  isDark ? 'border-indigo-950' : 'border-indigo-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onDeleteItem(selectedItemDetail.id);
                    setSelectedItemDetail(null);
                  }}
                  className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1.5 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkWorn(selectedItemDetail.id);
                      setSelectedItemDetail((prev) =>
                        prev ? { ...prev, timesWorn: prev.timesWorn + 1 } : null
                      );
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                      isDark
                        ? 'border-indigo-900 text-slate-200 hover:bg-indigo-950/60'
                        : 'border-indigo-200 text-slate-800 hover:bg-indigo-50'
                    }`}
                  >
                    +1 uso hoy
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedItemDetail(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
