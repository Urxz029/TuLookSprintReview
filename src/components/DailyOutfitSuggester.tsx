import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Sun,
  Camera,
  Check,
  Bookmark,
  Send,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  Edit3,
  X,
  Shirt,
  Crown,
  Plane,
  Clock,
  LayoutGrid,
  Eye,
  AlertCircle,
  Palette,
  Wand2,
  PenLine,
  Globe,
} from 'lucide-react';
import {
  ClothingItem,
  ColorFamily,
  ColorVariationMode,
  FashionInfluencer,
  GarmentType,
  Outfit,
  StyleArchetypeId,
  StyleOriginPreference,
  WeatherType,
  UserPlan,
  DailyUsage,
  UserColorimetry,
} from '../types/wardrobe';
import {
  createSuggestedPiece,
  detectColorIntent,
  generateDailyOutfit,
} from '../services/outfitEngine';
import { SECOND_HAND_STORES } from '../data/initialWardrobe';
import { FAMOUS_INFLUENCERS, STYLE_ARCHETYPES } from '../data/styleCatalog';
import { ColorimetryPanel } from './ColorimetryPanel';
import { SafeImage } from './SafeImage';
import { safeExternalUrl, sanitizeTextInput } from '../utils/security';
import confetti from 'canvas-confetti';

interface DailyOutfitSuggesterProps {
  wardrobe: ClothingItem[];
  onMarkOutfitWorn: (items: ClothingItem[]) => void;
  savedOutfits: Outfit[];
  onSaveOutfit: (outfit: Outfit) => void;
  onOpenScanner: () => void;
  onLoadSampleWardrobe?: () => void;
  onSwitchToBuilder?: () => void;
  userPlan: UserPlan;
  dailyUsage: DailyUsage;
  onIncrementOutfitUsage: () => void;
  onIncrementWeatherCheck: () => void;
  onResetDailyUsage?: () => void;
  onOpenPremium: () => void;
  onOpenTravelPlanner: () => void;
  initialPrompt?: string;
  preferredItem?: ClothingItem | null;
  onClearPreferredItem?: () => void;
  userColorimetry: UserColorimetry | null;
  onChangeColorimetry: (next: UserColorimetry | null) => void;
  selectedInfluencerId: string | null;
  onSelectInfluencerId: (id: string | null) => void;
  isDark?: boolean;
}

interface AiRecommendResponse {
  recommendation?: {
    title: string;
    description: string;
    styleAdvice: string;
    colorTheory: string;
    aiCustomNote: string;
    urbanVibe: string;
    score: number;
    visualSceneCue: string;
    selectedWardrobeIds?: {
      superior?: string;
      inferior?: string;
      abrigo?: string;
      calzado?: string;
      accesorio?: string;
      vestido?: string;
    };
    suggestedNewPieces?: Array<{
      slot: 'superior' | 'inferior' | 'abrigo' | 'calzado' | 'accesorio';
      name: string;
      typeName: string;
      colorFamily: ColorFamily;
      colorHex: string;
      material?: string;
    }>;
  } | null;
  message?: string;
  reason?: string;
}

function getTimeUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, midnight.getTime() - now.getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    diffMs,
    formatted: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}

export const DailyOutfitSuggester: React.FC<DailyOutfitSuggesterProps> = ({
  wardrobe,
  onMarkOutfitWorn,
  savedOutfits,
  onSaveOutfit,
  onOpenScanner,
  onLoadSampleWardrobe,
  userPlan,
  dailyUsage,
  onIncrementOutfitUsage,
  onResetDailyUsage,
  onOpenPremium,
  onOpenTravelPlanner,
  initialPrompt = '',
  preferredItem = null,
  onClearPreferredItem,
  userColorimetry,
  onChangeColorimetry,
  selectedInfluencerId,
  onSelectInfluencerId,
  isDark = false,
}) => {
  const [localWeather] = useState<{
    city: string;
    temp: string;
    condition: string;
    weatherType: WeatherType;
  }>({
    city: 'Santiago',
    temp: '21°C',
    condition: 'Templado',
    weatherType: 'templado',
  });

  const [selectedArchetype, setSelectedArchetype] = useState<StyleArchetypeId>(
    initialPrompt ? 'custom' : 'drip'
  );
  const [hasExplicitPreset, setHasExplicitPreset] = useState(false);
  const [customStyleInput, setCustomStyleInput] = useState(initialPrompt);
  const [colorMode, setColorMode] = useState<ColorVariationMode>('varied');
  const [styleOrigin, setStyleOrigin] = useState<StyleOriginPreference>('mixed');
  const [styleValidationError, setStyleValidationError] = useState<string | null>(null);
  const styleInputRef = React.useRef<HTMLInputElement | null>(null);
  const [currentOutfit, setCurrentOutfit] = useState<Outfit | null>(null);
  const [recentTitles, setRecentTitles] = useState<string[]>([]);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [isRegeneratingPhoto, setIsRegeneratingPhoto] = useState(false);
  const [aiImageError, setAiImageError] = useState<string | null>(null);
  const [heroViewMode, setHeroViewMode] = useState<'ai' | 'board'>('board');

  const [isColorimetryOpen, setIsColorimetryOpen] = useState(false);
  const [applyColorimetry, setApplyColorimetry] = useState(true);

  const [usedTodaySuccess, setUsedTodaySuccess] = useState(false);
  const [refinementInput, setRefinementInput] = useState('');
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);
  const [customizingSlot, setCustomizingSlot] = useState<
    'superior' | 'inferior' | 'abrigo' | 'calzado' | null
  >(null);

  const [countdown, setCountdown] = useState(getTimeUntilMidnight);

  const selectedInfluencer: FashionInfluencer | null =
    FAMOUS_INFLUENCERS.find((inf) => inf.id === selectedInfluencerId) || null;

  const activeColorimetry: UserColorimetry | null =
    userColorimetry && applyColorimetry ? userColorimetry : null;

  const archetypeObj =
    selectedArchetype === 'custom'
      ? {
          id: 'custom' as const,
          label: 'Estilo Escrito',
          shortDesc: customStyleInput.trim() || 'Descrito libremente por ti',
        }
      : STYLE_ARCHETYPES.find((a) => a.id === selectedArchetype) || STYLE_ARCHETYPES[0];

  useEffect(() => {
    if (initialPrompt) {
      setCustomStyleInput(initialPrompt);
      const lower = initialPrompt.toLowerCase();
      const matched = STYLE_ARCHETYPES.find((a) => lower.includes(a.id.replace('_', ' ')));
      if (matched) {
        setSelectedArchetype(matched.id);
        setHasExplicitPreset(true);
      } else {
        setSelectedArchetype('custom');
        setHasExplicitPreset(false);
      }
      setStyleValidationError(null);
    }
  }, [initialPrompt]);

  useEffect(() => {
    if (userColorimetry) {
      setApplyColorimetry(true);
    }
  }, [userColorimetry]);

  const isOutfitLimitReached = userPlan === 'free' && dailyUsage.outfitsGenerated >= 2;

  useEffect(() => {
    const timer = setInterval(() => {
      const next = getTimeUntilMidnight();
      setCountdown(next);
      if (next.diffMs <= 1000 && onResetDailyUsage) {
        onResetDailyUsage();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [onResetDailyUsage]);

  const requestFullBodyOutfitImage = async (
    outfit: Outfit,
    styleText: string,
    archetypeId: StyleArchetypeId
  ): Promise<{ imageUrl: string | null; isAi: boolean; errorMessage: string | null }> => {
    const serializedItems = Object.entries(outfit.items)
      .filter(([, item]) => Boolean(item))
      .map(([slot, item]) => ({
        slot,
        name: item!.name,
        typeName: item!.typeName,
        colorFamily: item!.colorFamily,
        colorHex: item!.colorHex,
        material: item!.material,
        isSuggested: Boolean(item!.isSuggested),
        // CRITICAL: pass imageUrl ONLY when real user garment so stock thumbnails never hijack image generation
        imageUrl: !item!.isSuggested ? item!.imageUrl : undefined,
      }));

    try {
      const generationNonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch('/api/generate-outfit-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: styleText.trim() || outfit.title,
          styleArchetype: archetypeId,
          items: serializedItems,
          weather: `${localWeather.condition} (${localWeather.temp})`,
          visualSceneCue: outfit.visualSceneCue,
          generationNonce,
          colorMode: outfit.colorMode || colorMode,
          styleOrigin: outfit.styleOrigin || styleOrigin,
          colorimetry: activeColorimetry
            ? {
                seasonLabel: activeColorimetry.seasonLabel,
                undertoneLabel: activeColorimetry.undertoneLabel,
                skinToneLabel: activeColorimetry.skinToneLabel,
                palette: activeColorimetry.palette,
              }
            : null,
          influencerInspiration: selectedInfluencer
            ? {
                name: selectedInfluencer.name,
                styleDna: selectedInfluencer.styleDna,
              }
            : null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.imageUrl) {
        return { imageUrl: data.imageUrl, isAi: true, errorMessage: null };
      }
      return {
        imageUrl: null,
        isAi: false,
        errorMessage:
          data.message ||
          'No se pudo generar la foto IA en este instante. Se muestran tus prendas recomendadas.',
      };
    } catch {
      return {
        imageUrl: null,
        isAi: false,
        errorMessage: 'Sin conexión temporal con el generador visual de IA. Inténtalo de nuevo.',
      };
    }
  };

  const buildOutfitWithLiveAi = async (
    styleToUse: string,
    archetypeId: StyleArchetypeId
  ): Promise<Outfit> => {
    const chosenArch = STYLE_ARCHETYPES.find((a) => a.id === archetypeId);
    const cleaned = sanitizeTextInput(styleToUse, 280);
    const effectiveStyleText =
      cleaned ||
      (selectedInfluencer
        ? `${chosenArch?.label || 'Urbano'} — ${selectedInfluencer.promptPreset}`
        : `${chosenArch?.label || 'Urbano'}: ${chosenArch?.shortDesc || ''}`);

    const colorIntent = detectColorIntent(cleaned, colorMode);
    const effectiveSingleColor =
      colorIntent.mode === 'monochrome'
        ? colorIntent.singleColor || activeColorimetry?.bestColorFamilies[0] || 'Negro'
        : null;

    try {
      const serializedWardrobe = wardrobe.slice(0, 40).map((item) => ({
        id: item.id,
        name: item.name,
        type: item.type,
        typeName: item.typeName,
        colorFamily: item.colorFamily,
        colorHex: item.colorHex,
        material: item.material,
        tags: item.tags,
      }));

      const res = await fetch('/api/recommend-outfit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: effectiveStyleText,
          styleArchetype: archetypeId,
          preferredItemId: preferredItem?.id || undefined,
          wardrobe: serializedWardrobe,
          weather: `${localWeather.condition} (${localWeather.temp})`,
          recentTitles,
          colorMode: colorIntent.mode,
          styleOrigin,
          colorimetry: activeColorimetry
            ? {
                seasonLabel: activeColorimetry.seasonLabel,
                undertoneLabel: activeColorimetry.undertoneLabel,
                bestColorFamilies: activeColorimetry.bestColorFamilies,
                palette: activeColorimetry.palette,
                avoidHint: activeColorimetry.avoidHint,
              }
            : null,
          influencerInspiration: selectedInfluencer
            ? {
                name: selectedInfluencer.name,
                handle: selectedInfluencer.handle,
                styleDna: selectedInfluencer.styleDna,
                signaturePieces: selectedInfluencer.signaturePieces,
              }
            : null,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as AiRecommendResponse;
        const rec = data.recommendation;
        if (rec) {
          const wardrobeById = new Map(wardrobe.map((item) => [item.id, item]));
          const selectedIds = rec.selectedWardrobeIds || {};
          const slots: Outfit['items'] = {};
          const usedColors: ColorFamily[] = [];

          if (preferredItem) {
            slots[preferredItem.type] = preferredItem;
            usedColors.push(preferredItem.colorFamily);
          }

          const assignWardrobeSlot = (slot: keyof Outfit['items'], expectedType: GarmentType) => {
            if (slots[slot]) return;
            const candidateId = selectedIds[slot];
            if (!candidateId) return;
            const found = wardrobeById.get(candidateId);
            if (found && found.type === expectedType) {
              slots[slot] = found;
              usedColors.push(found.colorFamily);
            }
          };

          assignWardrobeSlot('superior', 'superior');
          assignWardrobeSlot('inferior', 'inferior');
          assignWardrobeSlot('abrigo', 'abrigo');
          assignWardrobeSlot('calzado', 'calzado');
          assignWardrobeSlot('accesorio', 'accesorio');
          assignWardrobeSlot('vestido', 'vestido');

          if (Array.isArray(rec.suggestedNewPieces)) {
            let slotIdx = 0;
            for (const piece of rec.suggestedNewPieces) {
              if (!piece?.slot || slots[piece.slot]) continue;
              const base = createSuggestedPiece(
                piece.slot as GarmentType,
                `${effectiveStyleText} ${piece.name} ${piece.colorFamily}`,
                localWeather.weatherType,
                activeColorimetry,
                archetypeId,
                {
                  usedColors,
                  forcedSingleColor: effectiveSingleColor,
                  styleOrigin,
                  slotIndex: slotIdx++,
                }
              );
              const resolvedColorFamily =
                colorIntent.mode === 'varied' && piece.colorFamily && !usedColors.includes(piece.colorFamily)
                  ? piece.colorFamily
                  : base.colorFamily;
              if (!usedColors.includes(resolvedColorFamily)) {
                usedColors.push(resolvedColorFamily);
              }
              slots[piece.slot] = {
                ...base,
                id: `ai_${piece.slot}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                name: piece.name || base.name,
                typeName: piece.typeName || base.typeName,
                colorFamily: resolvedColorFamily,
                colorHex: piece.colorHex || base.colorHex,
                material: piece.material || base.material,
                imageUrl: base.imageUrl,
                storeOrigin: base.storeOrigin,
                countryOrigin: base.countryOrigin,
                isSuggested: true,
              };
            }
          }

          if (!slots.superior && !slots.vestido) {
            slots.superior = createSuggestedPiece('superior', effectiveStyleText, localWeather.weatherType, activeColorimetry, archetypeId, {
              usedColors,
              forcedSingleColor: effectiveSingleColor,
              styleOrigin,
              slotIndex: 0,
            });
          }
          if (!slots.inferior && !slots.vestido) {
            slots.inferior = createSuggestedPiece('inferior', effectiveStyleText, localWeather.weatherType, activeColorimetry, archetypeId, {
              usedColors,
              forcedSingleColor: effectiveSingleColor,
              styleOrigin,
              slotIndex: 1,
            });
          }
          if (!slots.calzado) {
            slots.calzado = createSuggestedPiece('calzado', effectiveStyleText, localWeather.weatherType, activeColorimetry, archetypeId, {
              usedColors,
              forcedSingleColor: effectiveSingleColor,
              styleOrigin,
              slotIndex: 2,
            });
          }

          return {
            id: `outfit_${Date.now()}`,
            title: rec.title || `Look ${chosenArch?.label || 'IA'}`,
            description: rec.description || 'Combinación curada para tu estilo y tonalidad.',
            styleAdvice: rec.styleAdvice || 'Equilibrio limpio de proporciones.',
            colorTheory: rec.colorTheory || 'Paleta armónica adaptada a tu colorimetría.',
            occasion: 'casual',
            weather: localWeather.weatherType,
            items: slots,
            score: Math.min(99, Math.max(90, Number(rec.score) || 96)),
            createdAt: new Date().toISOString(),
            isDailyRecommendation: true,
            aiCustomNote: rec.aiCustomNote,
            urbanVibe: rec.urbanVibe || chosenArch?.label || 'Estilismo IA',
            styleArchetype: archetypeId,
            colorMode: colorIntent.mode,
            styleOrigin,
            generatedPrompt: styleToUse.trim() || undefined,
            visualSceneCue: rec.visualSceneCue,
            isAiGenerated: false,
            appliedColorimetry: activeColorimetry
              ? {
                  seasonLabel: activeColorimetry.seasonLabel,
                  undertoneLabel: activeColorimetry.undertoneLabel,
                  palette: activeColorimetry.palette,
                }
              : undefined,
            inspiredByInfluencer: selectedInfluencer
              ? {
                  id: selectedInfluencer.id,
                  name: selectedInfluencer.name,
                  handle: selectedInfluencer.handle,
                  styleDna: selectedInfluencer.styleDna,
                }
              : undefined,
          };
        }
      }
    } catch {
      // Fall back cleanly to local archetype + colorimetry engine
    }

    return generateDailyOutfit({
      wardrobe,
      weather: localWeather.weatherType,
      preferredItemId: preferredItem?.id,
      userPrompt: styleToUse || undefined,
      styleArchetype: archetypeId,
      colorimetry: activeColorimetry,
      influencer: selectedInfluencer,
      colorMode: colorIntent.mode,
      styleOrigin,
    });
  };

  const handleGenerateOutfitClick = async (customText?: string, overrideArchetype?: StyleArchetypeId) => {
    if (isOutfitLimitReached) {
      onOpenPremium();
      return;
    }

    const activeArchetype = overrideArchetype || selectedArchetype;
    const styleToUse = customText !== undefined ? customText : customStyleInput;

    if (activeArchetype === 'custom' && !styleToUse.trim()) {
      setStyleValidationError('Escribe el estilo que imaginas o elige una de las opciones rápidas.');
      styleInputRef.current?.focus();
      return;
    }

    setStyleValidationError(null);
    setIsAiGenerating(true);
    setAiImageError(null);

    try {
      const outfit = await buildOutfitWithLiveAi(styleToUse, activeArchetype);
      const imagePromptText =
        activeArchetype === 'custom'
          ? styleToUse.trim()
          : styleToUse.trim() || archetypeObj.shortDesc;

      const aiImage = await requestFullBodyOutfitImage(
        outfit,
        imagePromptText,
        activeArchetype
      );

      if (aiImage.isAi && aiImage.imageUrl) {
        outfit.compositeLookUrl = aiImage.imageUrl;
        outfit.isAiGenerated = true;
        setHeroViewMode('ai');
      } else {
        outfit.compositeLookUrl = undefined;
        outfit.isAiGenerated = false;
        setHeroViewMode('board');
        if (aiImage.errorMessage) {
          setAiImageError(aiImage.errorMessage);
        }
      }

      setCurrentOutfit(outfit);
      setRecentTitles((prev) => [outfit.title, ...prev].slice(0, 8));
      onIncrementOutfitUsage();
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleRegenerateCurrentOutfitPhoto = async () => {
    if (!currentOutfit) return;
    setIsRegeneratingPhoto(true);
    setAiImageError(null);
    try {
      const updatedSceneOutfit: Outfit = {
        ...currentOutfit,
        visualSceneCue: undefined,
      };
      const aiResult = await requestFullBodyOutfitImage(
        updatedSceneOutfit,
        currentOutfit.generatedPrompt || customStyleInput || currentOutfit.urbanVibe || currentOutfit.title,
        currentOutfit.styleArchetype || selectedArchetype
      );
      if (aiResult.isAi && aiResult.imageUrl) {
        setCurrentOutfit({
          ...currentOutfit,
          compositeLookUrl: aiResult.imageUrl,
          isAiGenerated: true,
        });
        setHeroViewMode('ai');
      } else if (aiResult.errorMessage) {
        setAiImageError(aiResult.errorMessage);
      }
    } finally {
      setIsRegeneratingPhoto(false);
    }
  };

  const handleRefinementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRefinement = refinementInput.trim();
    if (!cleanedRefinement) return;
    setSelectedArchetype('custom');
    setCustomStyleInput(cleanedRefinement);
    handleGenerateOutfitClick(cleanedRefinement, 'custom');
    setRefinementInput('');
  };

  const handleSwapItem = (
    slot: 'superior' | 'inferior' | 'abrigo' | 'calzado',
    newItem: ClothingItem
  ) => {
    if (!currentOutfit) return;
    setCurrentOutfit({
      ...currentOutfit,
      items: {
        ...currentOutfit.items,
        [slot]: newItem,
      },
    });
    setCustomizingSlot(null);
  };

  const handleUseLookToday = () => {
    if (!currentOutfit) return;
    const items = Object.values(currentOutfit.items).filter(Boolean) as ClothingItem[];
    onMarkOutfitWorn(items);
    setUsedTodaySuccess(true);
    confetti({ particleCount: 45, spread: 55, origin: { y: 0.7 } });
    setTimeout(() => setUsedTodaySuccess(false), 2500);
  };

  const handleBookmarkLook = () => {
    if (!currentOutfit) return;
    onSaveOutfit(currentOutfit);
    confetti({ particleCount: 28, spread: 45, origin: { y: 0.7 } });
  };

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-[0_8px_28px_-12px_rgba(67,56,202,0.12)]';
  const softSurface = isDark
    ? 'bg-[#101222] border-indigo-950/80'
    : 'bg-[#F8F5FE] border-indigo-100';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const isSaved = savedOutfits.some((o) => o.id === currentOutfit?.id);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-indigo-600 dark:text-indigo-400">
            Estudio IA en Vivo
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mt-0.5">
            Estilista Tu Look
          </h2>
          <div className={`text-xs sm:text-sm ${textMuted} mt-1 flex flex-wrap items-center gap-2`}>
            <span className="inline-flex items-center gap-1">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              {localWeather.city} · {localWeather.temp} {localWeather.condition}
            </span>
            <span aria-hidden="true">·</span>
            {userPlan === 'free' ? (
              <span className="tabular-nums font-medium text-indigo-700 dark:text-indigo-300">
                {Math.max(0, 2 - dailyUsage.outfitsGenerated)} de 2 looks gratis hoy
                {isOutfitLimitReached && ` · Recarga en ${countdown.formatted}`}
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                Looks ilimitados
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTravelPlanner}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors self-start sm:self-auto whitespace-nowrap ${
            isDark
              ? 'border-indigo-900 bg-[#161726] text-slate-200 hover:border-indigo-600'
              : 'border-indigo-200 bg-white text-indigo-700 hover:border-indigo-400'
          }`}
        >
          <Plane className="w-3.5 h-3.5" />
          <span>Maleta de Viaje</span>
          {userPlan === 'free' && <Crown className="w-3 h-3 text-amber-500" />}
        </button>
      </div>

      {/* Banner de prenda elegida desde Armario */}
      {preferredItem && (
        <div
          className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${softSurface}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <SafeImage
              src={preferredItem.imageUrl}
              alt={preferredItem.name}
              fallbackLabel={preferredItem.name}
              accentColor={preferredItem.colorHex}
              className="w-10 h-10 rounded-xl object-cover flex-shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Prenda base incluida
              </p>
              <p className="text-xs font-bold truncate">{preferredItem.name}</p>
            </div>
          </div>
          {onClearPreferredItem && (
            <button
              type="button"
              onClick={onClearPreferredItem}
              className="text-xs font-medium text-rose-500 hover:underline px-2"
            >
              Quitar
            </button>
          )}
        </div>
      )}

      {/* Temporizador si alcanzó límite gratuito */}
      {isOutfitLimitReached && (
        <div
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
            isDark
              ? 'bg-amber-950/25 border-amber-800/50 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div className="text-xs">
              <p className="font-semibold">Usaste tus 2 looks gratuitos de hoy</p>
              <p className="opacity-80 mt-0.5 tabular-nums">
                Vuelven a recargarse en {countdown.formatted}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPremium}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white font-semibold text-xs hover:opacity-95 whitespace-nowrap"
          >
            Pasar a Premium
          </button>
        </div>
      )}

      {/* ESTUDIO EN 3 PASOS CLAROS */}
      <div className={`p-4 sm:p-6 rounded-3xl border space-y-5 ${cardBg}`}>
        {/* PASO 1: ELIGE O ESCRIBE EL ESTILO QUE QUIERES HOY */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                1
              </span>
              <span className="text-xs sm:text-sm font-semibold">
                Elige o escribe el estilo que buscas hoy
              </span>
            </div>
            <span className={`text-[11px] hidden sm:inline truncate max-w-xs ${textMuted}`}>
              {archetypeObj.shortDesc}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
            {STYLE_ARCHETYPES.map((arch) => {
              const active = selectedArchetype === arch.id;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => {
                    setSelectedArchetype(arch.id);
                    setHasExplicitPreset(true);
                    setStyleValidationError(null);
                  }}
                  className={`px-2.5 py-2.5 rounded-xl border text-xs font-semibold transition-all text-center ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white border-transparent shadow-sm'
                      : isDark
                      ? 'bg-[#101222] border-indigo-950 text-slate-300 hover:border-indigo-600'
                      : 'bg-[#F8F5FE] border-indigo-100 text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  {arch.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setSelectedArchetype('custom');
                setHasExplicitPreset(false);
                setStyleValidationError(null);
                setTimeout(() => styleInputRef.current?.focus(), 10);
              }}
              className={`px-2.5 py-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                selectedArchetype === 'custom'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white border-transparent shadow-sm'
                  : isDark
                  ? 'bg-[#101222] border-indigo-950 text-indigo-300 hover:border-rose-500'
                  : 'bg-[#F8F5FE] border-indigo-200 text-indigo-700 hover:border-rose-400'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Escribir</span>
            </button>
          </div>

          {/* Campo directo para escribir cualquier estilo o detalle */}
          <div className="space-y-2">
            <div className="relative">
              <PenLine className={`w-4 h-4 absolute left-3.5 top-3.5 ${selectedArchetype === 'custom' ? 'text-rose-500' : textMuted}`} />
              <input
                ref={styleInputRef}
                type="text"
                maxLength={280}
                value={customStyleInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomStyleInput(val);
                  setStyleValidationError(null);
                  if (val.trim() && !hasExplicitPreset) {
                    setSelectedArchetype('custom');
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGenerateOutfitClick();
                  }
                }}
                placeholder={
                  selectedArchetype === 'custom'
                    ? 'Escribe cualquier estilo que imagines: ej. "Cyberpunk oscuro con cuero", "Coquette pastel", "Gorpcore montaña"...'
                    : `Personaliza tu estilo ${archetypeObj.label} (ej. "con chaqueta bomber y zapatillas blancas") o toca "Escribir" para estilo 100% libre...`
                }
                className={`w-full pl-10 pr-10 py-3 rounded-xl border text-xs sm:text-sm focus:outline-none focus:ring-2 transition-colors ${
                  selectedArchetype === 'custom'
                    ? 'focus:ring-rose-500/35 border-rose-400/60'
                    : 'focus:ring-indigo-500/35'
                } ${
                  isDark
                    ? 'bg-[#101222] border-indigo-950 text-slate-100 placeholder:text-slate-500'
                    : 'bg-[#F8F5FE] border-indigo-100 text-slate-900 placeholder:text-slate-400'
                }`}
              />
              {customStyleInput && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomStyleInput('');
                    setStyleValidationError(null);
                  }}
                  aria-label="Limpiar estilo escrito"
                  className={`absolute right-3 top-3.5 ${textMuted} hover:text-rose-500`}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {styleValidationError && (
              <p className="text-xs text-rose-500 font-medium">{styleValidationError}</p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className={textMuted}>Ideas para escribir:</span>
              {[
                'Streetwear colorido Tokio',
                'Urbano Barrio Italia Chile',
                'Todo negro minimalista',
                'Cyberpunk oscuro con cuero',
                'Coquette pastel',
              ].map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => {
                    setSelectedArchetype('custom');
                    setHasExplicitPreset(false);
                    setCustomStyleInput(idea);
                    setStyleValidationError(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    customStyleInput === idea && selectedArchetype === 'custom'
                      ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300 font-medium'
                      : isDark
                      ? 'border-indigo-950 bg-[#101222] text-slate-400 hover:text-slate-200'
                      : 'border-indigo-100 bg-white text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  {idea}
                </button>
              ))}
            </div>

            {/* Controles compactos: Colores variados vs Un solo color + Tiendas Chile / Internacional */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div
                className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${softSurface}`}
              >
                <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${textMuted}`}>
                  <Palette className="w-3.5 h-3.5 text-rose-500" />
                  <span>Combinación:</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setColorMode('varied')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                      colorMode === 'varied'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Colores variados
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorMode('monochrome')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                      colorMode === 'monochrome'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Un solo color
                  </button>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${softSurface}`}
              >
                <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${textMuted}`}>
                  <Globe className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Referencia tiendas:</span>
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { id: 'mixed' as const, label: 'Chile + Mundo' },
                    { id: 'chile' as const, label: 'Chile' },
                    { id: 'international' as const, label: 'Mundo' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStyleOrigin(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        styleOrigin === opt.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PASO 2: COLORIMETRÍA + INSPIRACIÓN DE REFERENTE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Panel Colorimetría */}
          <div className={`lg:col-span-5 p-4 rounded-2xl border flex flex-col justify-between gap-3 ${softSurface}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-400/30 flex items-center justify-center flex-shrink-0">
                  <Palette className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">
                    {userColorimetry
                      ? `2. Colorimetría: ${userColorimetry.seasonLabel}`
                      : '2. Tu Colorimetría y Tonalidad'}
                  </p>
                  <p className={`text-[11px] ${textMuted} truncate`}>
                    {userColorimetry
                      ? userColorimetry.undertoneLabel
                      : 'Elige tu estación, foto o subtono manual'}
                  </p>
                </div>
              </div>

              {userColorimetry && (
                <button
                  type="button"
                  onClick={() => setApplyColorimetry((v) => !v)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap ${
                    applyColorimetry
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {applyColorimetry ? 'Activa en IA' : 'Pausada'}
                </button>
              )}
            </div>

            {userColorimetry && (
              <div className="flex items-center gap-1.5">
                {userColorimetry.palette.map((hex, idx) => (
                  <span
                    key={idx}
                    className="h-3.5 flex-1 rounded-md border border-black/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsColorimetryOpen(true)}
              className="w-full py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              {userColorimetry ? 'Ajustar tonalidad / foto' : 'Configurar colorimetría'}
            </button>
          </div>

          {/* Carrusel Compacto de 10 Influencers Reales */}
          <div className={`lg:col-span-7 p-4 rounded-2xl border space-y-2.5 ${softSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold">
                  Inspiración opcional ({FAMOUS_INFLUENCERS.length} referentes reales)
                </span>
              </div>
              {selectedInfluencer && (
                <button
                  type="button"
                  onClick={() => onSelectInfluencerId(null)}
                  className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                >
                  Quitar
                </button>
              )}
            </div>

            <div className="flex items-stretch gap-2 overflow-x-auto scrollbar-none pb-0.5">
              <button
                type="button"
                onClick={() => onSelectInfluencerId(null)}
                className={`flex-shrink-0 w-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  selectedInfluencerId === null
                    ? 'border-indigo-600 bg-indigo-600/10 ring-1 ring-indigo-500/40'
                    : isDark
                    ? 'border-indigo-950 bg-[#161726] hover:border-indigo-700'
                    : 'border-indigo-100 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold leading-tight">Libre</p>
                  <p className={`text-[10px] ${textMuted} leading-tight`}>Sin musa</p>
                </div>
              </button>

              {FAMOUS_INFLUENCERS.map((inf) => {
                const active = selectedInfluencerId === inf.id;
                return (
                  <button
                    key={inf.id}
                    type="button"
                    onClick={() => onSelectInfluencerId(active ? null : inf.id)}
                    className={`flex-shrink-0 w-44 p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      active
                        ? 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40'
                        : isDark
                        ? 'border-indigo-950 bg-[#161726] hover:border-indigo-700'
                        : 'border-indigo-100 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <SafeImage
                      src={inf.imageUrl}
                      alt={inf.name}
                      fallbackLabel={inf.name}
                      className="w-10 h-12 rounded-lg object-cover object-top flex-shrink-0 bg-slate-900"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{inf.name}</p>
                      <p className={`text-[10px] ${textMuted} truncate`}>{inf.styleTag}</p>
                      <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 truncate">
                        {inf.colorimetryLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* PASO 3: RESUMEN Y BOTÓN DE GENERACIÓN */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${softSurface}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
              3
            </span>
            <div className="min-w-0 text-xs">
              <p className="font-semibold truncate">
                {selectedArchetype === 'custom'
                  ? customStyleInput.trim()
                    ? `Estilo escrito: "${customStyleInput.trim()}"`
                    : 'Estilo libre: escribe tu idea arriba'
                  : `Estilo ${archetypeObj.label}${customStyleInput.trim() ? ` · "${customStyleInput.trim()}"` : ''}`}
              </p>
              <p className={`text-[11px] ${textMuted} truncate`}>
                {colorMode === 'monochrome' ? 'Un solo color' : 'Colores variados'}
                {` · ${styleOrigin === 'chile' ? 'Tiendas Chile' : styleOrigin === 'international' ? 'Internacional' : 'Chile + Mundo'}`}
                {activeColorimetry ? ` · ${activeColorimetry.seasonLabel}` : ''}
                {selectedInfluencer ? ` · ${selectedInfluencer.name}` : ''}
                {` · ${localWeather.temp}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleGenerateOutfitClick()}
            disabled={isAiGenerating}
            className="px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap disabled:opacity-60 bg-gradient-to-r from-indigo-600 via-rose-600 to-amber-500 hover:brightness-110 text-white shadow-md"
          >
            {isAiGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generando Look y Foto IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generar Outfit y Foto IA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Aviso discreto si el armario está vacío */}
      {wardrobe.length === 0 && (
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardBg}`}>
          <p className={`text-xs ${textMuted}`}>
            Tu armario está vacío: la IA creará prendas alineadas a tu estilo <strong>{archetypeObj.label}</strong> y colorimetría. También puedes escanear tu ropa.
          </p>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenScanner}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-indigo-600 text-white"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Escanear</span>
            </button>
            {onLoadSampleWardrobe && (
              <button
                type="button"
                onClick={onLoadSampleWardrobe}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  isDark ? 'border-indigo-900 text-slate-300' : 'border-indigo-200 text-indigo-700'
                }`}
              >
                Cargar demo
              </button>
            )}
          </div>
        </div>
      )}

      {/* Estado inicial elegante */}
      {!currentOutfit && !isAiGenerating && (
        <div className={`rounded-3xl border p-8 sm:p-10 text-center space-y-3 ${cardBg}`}>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-rose-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-serif font-bold">
            {selectedArchetype === 'custom' && customStyleInput.trim()
              ? `Look listo para "${customStyleInput.trim()}"`
              : selectedInfluencer
              ? `Look ${archetypeObj.label} inspirado en ${selectedInfluencer.name}`
              : `Estudio listo para tu look ${archetypeObj.label}`}
          </h3>
          <p className={`text-xs sm:text-sm ${textMuted} max-w-lg mx-auto leading-relaxed`}>
            {activeColorimetry
              ? `Aplicaremos tu paleta ${activeColorimetry.seasonLabel} (${activeColorimetry.undertoneLabel}) para generar un conjunto exacto con su fotografía según lo que elijas o escribas.`
              : 'Elige o escribe el estilo que quieras arriba y pulsa Generar Outfit y Foto IA.'}
          </p>
        </div>
      )}

      {/* Look generado */}
      {currentOutfit && (
        <div className="space-y-6">
          {aiImageError && (
            <div
              className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${softSurface}`}
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <span>{aiImageError}</span>
              </div>
              <button
                type="button"
                onClick={handleRegenerateCurrentOutfitPhoto}
                disabled={isRegeneratingPhoto}
                className="px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 self-start sm:self-auto bg-indigo-600 text-white"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingPhoto ? 'animate-spin' : ''}`} />
                <span>Reintentar foto IA</span>
              </button>
            </div>
          )}

          <div className={`rounded-3xl border overflow-hidden ${cardBg}`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Foto IA o Tablero Visual Limpio */}
              <div className="lg:col-span-5 relative min-h-[420px] bg-gradient-to-br from-[#191A33] via-[#131424] to-[#26142A] flex flex-col">
                {currentOutfit.isAiGenerated && currentOutfit.compositeLookUrl && heroViewMode === 'ai' ? (
                  <>
                    <SafeImage
                      src={currentOutfit.compositeLookUrl}
                      alt={currentOutfit.title}
                      fallbackLabel={currentOutfit.title}
                      className="w-full h-full object-cover object-top flex-1"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15 pointer-events-none" />
                  </>
                ) : (
                  <div className="flex-1 p-4 pt-8 pb-14 flex items-center justify-center">
                    <div className="grid grid-cols-2 gap-3 w-full">
                      {Object.entries(currentOutfit.items).map(([slot, item]) => {
                        if (!item) return null;
                        const slotLabel =
                          slot === 'superior'
                            ? 'Superior'
                            : slot === 'inferior'
                            ? 'Inferior'
                            : slot === 'abrigo'
                            ? 'Chaqueta'
                            : slot === 'calzado'
                            ? 'Calzado'
                            : slot === 'vestido'
                            ? 'Vestido'
                            : 'Accesorio';
                        return (
                          <div
                            key={slot}
                            onClick={() => {
                              if (
                                slot === 'superior' ||
                                slot === 'inferior' ||
                                slot === 'abrigo' ||
                                slot === 'calzado'
                              ) {
                                setCustomizingSlot(slot);
                                setIsCustomizeModalOpen(true);
                              }
                            }}
                            className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 border border-white/10 cursor-pointer group"
                          >
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.name}
                              fallbackLabel={item.name}
                              accentColor={item.colorHex}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                            <div className="absolute top-2 right-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full block border border-white/40"
                                style={{ backgroundColor: item.colorHex }}
                              />
                            </div>
                            <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
                              <span className="text-[10px] uppercase tracking-wider text-white/75 block">
                                {slotLabel}
                              </span>
                              <span className="text-xs font-semibold truncate block">
                                {item.name}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                  {currentOutfit.isAiGenerated && currentOutfit.compositeLookUrl ? (
                    <button
                      type="button"
                      onClick={() => setHeroViewMode((prev) => (prev === 'ai' ? 'board' : 'ai'))}
                      className="bg-black/75 hover:bg-black text-white backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5"
                    >
                      {heroViewMode === 'ai' ? (
                        <>
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>Ver prendas</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver foto IA</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="bg-black/70 text-white px-3 py-1.5 rounded-lg text-xs font-medium">
                      Combinación por piezas
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleRegenerateCurrentOutfitPhoto}
                    disabled={isRegeneratingPhoto}
                    className="bg-indigo-600/90 hover:bg-indigo-500 text-white backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingPhoto ? 'animate-spin' : ''}`} />
                    <span>{isRegeneratingPhoto ? 'Generando...' : 'Nueva foto IA'}</span>
                  </button>
                </div>
              </div>

              {/* Detalles del outfit */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div>
                    <div className={`text-xs font-medium ${textMuted} flex flex-wrap items-center gap-2`}>
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                        {currentOutfit.urbanVibe || archetypeObj.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{currentOutfit.score}% compatibilidad</span>
                      {currentOutfit.inspiredByInfluencer && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Musa: {currentOutfit.inspiredByInfluencer.name}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-2xl font-serif font-bold mt-1">{currentOutfit.title}</h3>
                    <p className={`text-sm ${textMuted} mt-1.5`}>{currentOutfit.description}</p>
                  </div>

                  {currentOutfit.appliedColorimetry && (
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${softSurface}`}
                    >
                      <div className="text-xs">
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          Colorimetría {currentOutfit.appliedColorimetry.seasonLabel}
                        </span>
                        <span className={`ml-1.5 ${textMuted}`}>
                          ({currentOutfit.appliedColorimetry.undertoneLabel})
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {currentOutfit.appliedColorimetry.palette.map((hex, i) => (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Lista limpia de piezas */}
                  <div
                    className={`divide-y border-y ${
                      isDark ? 'divide-indigo-950 border-indigo-950' : 'divide-indigo-100 border-indigo-100'
                    }`}
                  >
                    {Object.entries(currentOutfit.items).map(([slot, item]) => {
                      if (!item) return null;
                      const slotName =
                        slot === 'superior'
                          ? 'Superior'
                          : slot === 'inferior'
                          ? 'Inferior'
                          : slot === 'abrigo'
                          ? 'Chaqueta'
                          : slot === 'calzado'
                          ? 'Calzado'
                          : slot === 'vestido'
                          ? 'Vestido'
                          : 'Accesorio';
                      const canSwap =
                        slot === 'superior' ||
                        slot === 'inferior' ||
                        slot === 'abrigo' ||
                        slot === 'calzado';

                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            if (canSwap) {
                              setCustomizingSlot(slot);
                              setIsCustomizeModalOpen(true);
                            }
                          }}
                          className={`w-full py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                            canSwap ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.name}
                              fallbackLabel={item.colorFamily}
                              accentColor={item.colorHex}
                              className="w-12 h-12 rounded-xl object-cover bg-slate-100 dark:bg-slate-900 border border-indigo-100 dark:border-indigo-950 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-medium truncate">{item.name}</p>
                              <p className={`text-[11px] ${textMuted} flex flex-wrap items-center gap-1.5`}>
                                <span>{slotName}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full inline-block border border-black/15"
                                    style={{ backgroundColor: item.colorHex }}
                                  />
                                  {item.colorFamily}
                                </span>
                                {item.storeOrigin && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                      {item.storeOrigin}
                                      {item.countryOrigin ? ` (${item.countryOrigin})` : ''}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          {canSwap && (
                            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                              Cambiar
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <p className={`text-xs ${textMuted} leading-relaxed`}>
                    {currentOutfit.colorTheory}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCustomizeModalOpen(true)}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 ${
                        isDark
                          ? 'border-indigo-900 text-slate-200 hover:bg-indigo-950/60'
                          : 'border-indigo-200 text-slate-700 hover:bg-indigo-50'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Personalizar</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBookmarkLook}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 ${
                        isSaved
                          ? 'border-rose-500/40 text-rose-500'
                          : isDark
                          ? 'border-indigo-900 text-slate-200 hover:bg-indigo-950/60'
                          : 'border-indigo-200 text-slate-700 hover:bg-indigo-50'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      <span>{isSaved ? 'Guardado' : 'Guardar'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleUseLookToday}
                    className={`px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 transition-colors ${
                      usedTodaySuccess
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>{usedTodaySuccess ? 'Registrado hoy' : 'Vestir este look'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Ajuste rápido por teclado */}
          <form onSubmit={handleRefinementSubmit} className={`p-2 pl-4 rounded-2xl border flex gap-2 ${cardBg}`}>
            <input
              type="text"
              value={refinementInput}
              onChange={(e) => setRefinementInput(e.target.value)}
              placeholder='¿Ajustar look? Ej. "Con gorra y zapatillas claras" o "Más Y2K"'
              className="flex-1 bg-transparent text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAiGenerating}
              className="px-4 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5 flex-shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {isAiGenerating ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Ajustar</span>
            </button>
          </form>

          {/* Tiendas de segunda mano */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-500" />
              <h4 className="text-sm font-semibold">Tiendas circulares recomendadas</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SECOND_HAND_STORES.map((store) => {
                const href = safeExternalUrl(store.url);
                if (!href) return null;
                return (
                  <a
                    key={store.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-3.5 rounded-2xl border transition-colors flex flex-col justify-between ${cardBg} ${
                      isDark ? 'hover:border-emerald-600/60' : 'hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold truncate">{store.storeName}</span>
                        <ExternalLink className={`w-3.5 h-3.5 flex-shrink-0 ${textMuted}`} />
                      </div>
                      <p className={`text-[11px] ${textMuted} line-clamp-2`}>{store.description}</p>
                    </div>
                    <div className="mt-2.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {store.badge} · {store.priceLevel}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Colorimetría */}
      <ColorimetryPanel
        isOpen={isColorimetryOpen}
        onClose={() => setIsColorimetryOpen(false)}
        value={userColorimetry}
        onChange={onChangeColorimetry}
        isDark={isDark}
      />

      {/* Modal para cambiar prenda por otra del armario */}
      {isCustomizeModalOpen && currentOutfit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div
            className={`relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl ${cardBg}`}
          >
            <button
              type="button"
              onClick={() => setIsCustomizeModalOpen(false)}
              aria-label="Cerrar"
              className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${
                isDark ? 'hover:bg-indigo-950 text-slate-400' : 'hover:bg-indigo-50 text-slate-500'
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-serif font-bold mb-4">Cambiar prenda de tu armario</h3>

            <div
              className={`flex gap-2 border-b pb-3 mb-4 overflow-x-auto ${
                isDark ? 'border-indigo-950' : 'border-indigo-100'
              }`}
            >
              {(['superior', 'inferior', 'abrigo', 'calzado'] as const).map((slot) => {
                const label =
                  slot === 'superior'
                    ? 'Superior'
                    : slot === 'inferior'
                    ? 'Inferior'
                    : slot === 'abrigo'
                    ? 'Chaqueta'
                    : 'Calzado';
                const isSelected = (customizingSlot || 'superior') === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setCustomizingSlot(slot)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-semibold'
                        : textMuted
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeSlot = customizingSlot || 'superior';
              const matchingClothes = wardrobe.filter((c) => c.type === activeSlot);

              if (matchingClothes.length === 0) {
                return (
                  <div className={`p-8 text-center text-xs ${textMuted}`}>
                    <Shirt className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No tienes prendas de tipo {activeSlot} en tu armario.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomizeModalOpen(false);
                        onOpenScanner();
                      }}
                      className="mt-3 px-4 py-2 rounded-xl font-semibold text-xs bg-indigo-600 text-white"
                    >
                      Escanear prenda
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {matchingClothes.map((item) => {
                    const isCurrentlyUsed = currentOutfit.items[activeSlot]?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSwapItem(activeSlot, item)}
                        className={`p-2 rounded-2xl border cursor-pointer transition-colors ${
                          isCurrentlyUsed
                            ? 'border-emerald-500 ring-1 ring-emerald-500'
                            : isDark
                            ? 'border-indigo-950 hover:border-indigo-600'
                            : 'border-indigo-100 hover:border-indigo-400'
                        }`}
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackLabel={item.name}
                          accentColor={item.colorHex}
                          className="w-full aspect-square rounded-xl object-cover mb-2"
                        />
                        <p className="text-xs font-semibold truncate">{item.name}</p>
                        <p className={`text-[11px] ${textMuted}`}>{item.colorFamily}</p>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
