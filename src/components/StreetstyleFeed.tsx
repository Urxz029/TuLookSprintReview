import React, { useState, useMemo } from 'react';
import { Heart, MapPin, Search, X, Sparkles } from 'lucide-react';
import { StreetstyleOutfit } from '../types/wardrobe';
import { STREETSTYLE_OUTFITS } from '../data/initialWardrobe';
import { SafeImage } from './SafeImage';

interface StreetstyleFeedProps {
  onInspireWithOutfit?: (outfit: StreetstyleOutfit) => void;
  isDark?: boolean;
}

const QUICK_VIBE_FILTERS = ['Todo', 'Drip', 'Y2K', 'Baggy', 'Skate', 'Techwear', 'Minimal'];

export const StreetstyleFeed: React.FC<StreetstyleFeedProps> = ({
  onInspireWithOutfit,
  isDark = false,
}) => {
  const [outfits, setOutfits] = useState<StreetstyleOutfit[]>(STREETSTYLE_OUTFITS);
  const [searchKeyboardText, setSearchKeyboardText] = useState('');

  const handleToggleLike = (id: string) => {
    setOutfits((prev) =>
      prev.map((o) => {
        if (o.id === id) {
          const nextLiked = !o.isLiked;
          return {
            ...o,
            isLiked: nextLiked,
            likes: Math.max(0, nextLiked ? o.likes + 1 : o.likes - 1),
          };
        }
        return o;
      })
    );
  };

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-[0_6px_24px_-10px_rgba(67,56,202,0.1)]';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const filtered = useMemo(() => {
    if (!searchKeyboardText.trim()) return outfits;
    const q = searchKeyboardText.toLowerCase();
    return outfits.filter((o) => {
      const matchTitle = o.title.toLowerCase().includes(q);
      const matchVibe = o.urbanVibe.toLowerCase().includes(q);
      const matchDesc = o.description.toLowerCase().includes(q);
      const matchCreator =
        o.creator.name.toLowerCase().includes(q) || o.creator.city.toLowerCase().includes(q);
      const matchTags = o.tags.some((t) => t.toLowerCase().includes(q));
      const matchPieces = o.pieces.some(
        (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
      );
      return matchTitle || matchVibe || matchDesc || matchCreator || matchTags || matchPieces;
    });
  }, [outfits, searchKeyboardText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-rose-600 dark:text-rose-400">
            Lookbook Urbano
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mt-0.5">
            Explorar Streetstyle
          </h2>
          <p className={`text-sm ${textMuted} mt-1`}>
            Descubre tendencias Drip, Y2K, Baggy o Minimal y créalas con tu propio estilo.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className={`w-4 h-4 absolute left-3.5 top-3 ${textMuted}`} />
          <input
            type="text"
            value={searchKeyboardText}
            onChange={(e) => setSearchKeyboardText(e.target.value)}
            placeholder="Buscar estilo, prenda o ciudad..."
            className={`w-full pl-10 pr-9 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
              isDark
                ? 'bg-[#161726] border-indigo-950 text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-indigo-100 text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {searchKeyboardText && (
            <button
              type="button"
              onClick={() => setSearchKeyboardText('')}
              aria-label="Limpiar búsqueda"
              className={`absolute right-3 top-3 ${textMuted}`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        {QUICK_VIBE_FILTERS.map((label) => {
          const val = label === 'Todo' ? '' : label;
          const active =
            label === 'Todo'
              ? searchKeyboardText.trim() === ''
              : searchKeyboardText.toLowerCase() === label.toLowerCase();

          return (
            <button
              key={label}
              type="button"
              onClick={() => setSearchKeyboardText(val)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-semibold shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-100 hover:bg-indigo-950/60'
                  : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className={`p-10 text-center rounded-2xl border ${cardBg}`}>
          <p className={`text-sm ${textMuted}`}>
            No hay looks que coincidan con &ldquo;{searchKeyboardText}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchKeyboardText('')}
            className="mt-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Ver todos los looks
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((outfit) => (
            <article
              key={outfit.id}
              className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 ${cardBg}`}
            >
              <div>
                <div className="relative aspect-[3/4] bg-slate-950 overflow-hidden">
                  <SafeImage
                    src={outfit.fullImageUrl}
                    alt={outfit.title}
                    fallbackLabel={outfit.title}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                  <button
                    type="button"
                    onClick={() => handleToggleLike(outfit.id)}
                    aria-label={outfit.isLiked ? 'Quitar me gusta' : 'Me gusta'}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                      outfit.isLiked
                        ? 'bg-rose-500 text-white'
                        : 'bg-black/45 text-white hover:bg-black/65'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${outfit.isLiked ? 'fill-current' : ''}`} />
                  </button>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SafeImage
                        src={outfit.creator.avatar}
                        alt={outfit.creator.name}
                        fallbackLabel={outfit.creator.name.charAt(0)}
                        className="w-8 h-8 rounded-full object-cover border border-white/40 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{outfit.creator.name}</p>
                        <p className="text-[11px] text-white/80 flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 flex-shrink-0" />
                          <span>{outfit.creator.city}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-white/90">
                      {outfit.likes} likes
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {outfit.urbanVibe}
                  </div>
                  <h3 className="text-base font-semibold leading-snug">{outfit.title}</h3>
                  <p className={`text-xs ${textMuted} leading-relaxed`}>{outfit.description}</p>

                  <div
                    className={`pt-2 border-t text-xs space-y-1 ${
                      isDark ? 'border-indigo-950/80' : 'border-indigo-100'
                    }`}
                  >
                    {outfit.pieces.slice(0, 3).map((piece, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="truncate">{piece.name}</span>
                        <span
                          className={`text-[11px] flex-shrink-0 ${
                            piece.isSecondHand
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : textMuted
                          }`}
                        >
                          {piece.isSecondHand ? '2da mano' : piece.brand}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {onInspireWithOutfit && (
                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onInspireWithOutfit(outfit)}
                    className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Crear mi versión con IA</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
