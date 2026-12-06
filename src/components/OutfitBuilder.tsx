import React, { useState } from 'react';
import { Palette, Plus, Trash2, Check, Camera, Shirt } from 'lucide-react';
import { ClothingItem, GarmentType, Outfit } from '../types/wardrobe';
import { GARMENT_TYPE_CONFIG } from '../data/initialWardrobe';
import { SafeImage } from './SafeImage';
import confetti from 'canvas-confetti';

interface OutfitBuilderProps {
  wardrobe: ClothingItem[];
  onSaveOutfit: (outfit: Outfit) => void;
  onOpenScanner: () => void;
  onLoadSampleWardrobe?: () => void;
  isDark?: boolean;
}

export const OutfitBuilder: React.FC<OutfitBuilderProps> = ({
  wardrobe,
  onSaveOutfit,
  onOpenScanner,
  onLoadSampleWardrobe,
  isDark = false,
}) => {
  const [selectedSuperior, setSelectedSuperior] = useState<ClothingItem | null>(null);
  const [selectedInferior, setSelectedInferior] = useState<ClothingItem | null>(null);
  const [selectedAbrigo, setSelectedAbrigo] = useState<ClothingItem | null>(null);
  const [selectedCalzado, setSelectedCalzado] = useState<ClothingItem | null>(null);

  const [activeSlot, setActiveSlot] = useState<GarmentType>('superior');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const availableItemsForSlot = wardrobe.filter((item) => item.type === activeSlot);

  const handleSaveLook = () => {
    const newOutfit: Outfit = {
      id: `outfit_personal_${Date.now()}`,
      title: 'Mi Combinación Personal',
      description: 'Combinación armada manualmente.',
      styleAdvice: 'Equilibrio limpio elegido por ti.',
      colorTheory: 'Combinación personalizada de tu armario.',
      occasion: 'casual',
      weather: 'templado',
      items: {
        superior: selectedSuperior || undefined,
        inferior: selectedInferior || undefined,
        abrigo: selectedAbrigo || undefined,
        calzado: selectedCalzado || undefined,
      },
      score: 95,
      createdAt: new Date().toISOString(),
    };

    onSaveOutfit(newOutfit);
    setSavedSuccess(true);
    confetti({ particleCount: 40, spread: 55, origin: { y: 0.6 } });
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const slots: {
    type: GarmentType;
    label: string;
    current: ClothingItem | null;
    clear: () => void;
  }[] = [
    {
      type: 'superior',
      label: 'Superior',
      current: selectedSuperior,
      clear: () => setSelectedSuperior(null),
    },
    {
      type: 'inferior',
      label: 'Inferior',
      current: selectedInferior,
      clear: () => setSelectedInferior(null),
    },
    {
      type: 'calzado',
      label: 'Calzado',
      current: selectedCalzado,
      clear: () => setSelectedCalzado(null),
    },
    {
      type: 'abrigo',
      label: 'Abrigo / Capa',
      current: selectedAbrigo,
      clear: () => setSelectedAbrigo(null),
    },
  ];

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/80 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-sm';
  const subCardBg = isDark
    ? 'bg-[#101220] border-indigo-950/70'
    : 'bg-[#F8F6F2] border-indigo-100/80';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  if (wardrobe.length === 0) {
    return (
      <div className={`rounded-2xl border p-8 sm:p-12 text-center max-w-lg mx-auto space-y-4 ${cardBg}`}>
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
            isDark
              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}
        >
          <Palette className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-serif font-bold">Tu armario está vacío</h3>
          <p className={`text-xs sm:text-sm ${textMuted}`}>
            Sube algunas prendas primero para poder armar looks manualmente.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenScanner}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-rose-600 text-white shadow-sm hover:opacity-95"
          >
            <Camera className="w-4 h-4" />
            <span>Escanear prenda</span>
          </button>
          {onLoadSampleWardrobe && (
            <button
              type="button"
              onClick={onLoadSampleWardrobe}
              className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium border ${
                isDark
                  ? 'border-indigo-900 text-indigo-200 hover:bg-indigo-950/60'
                  : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
              }`}
            >
              Cargar ejemplos
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold tracking-tight">Armar Look Manual</h2>
          <p className={`text-sm ${textMuted}`}>
            Toca un espacio y elige la prenda desde tu armario.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveLook}
          disabled={!selectedSuperior && !selectedInferior && !selectedCalzado}
          className={`px-4 py-2.5 rounded-xl font-semibold text-xs transition-all flex items-center gap-1.5 disabled:opacity-40 shadow-sm ${
            savedSuccess
              ? 'bg-emerald-600 text-white'
              : 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white hover:opacity-95'
          }`}
        >
          <Check className="w-4 h-4" />
          <span>{savedSuccess ? 'Guardado' : 'Guardar look'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className={`lg:col-span-7 border rounded-2xl p-4 sm:p-5 ${cardBg}`}>
          <div className="grid grid-cols-2 gap-3.5 h-full">
            {slots.map((slot) => {
              const isSelected = activeSlot === slot.type;
              return (
                <div
                  key={slot.type}
                  onClick={() => setActiveSlot(slot.type)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between min-h-[190px] ${
                    isSelected
                      ? isDark
                        ? 'border-indigo-500 bg-indigo-950/35 ring-1 ring-indigo-500/40'
                        : 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/20'
                      : subCardBg
                  }`}
                >
                  <div className={`flex items-center justify-between text-xs font-medium ${textMuted}`}>
                    <span className={isSelected ? 'text-indigo-500 dark:text-indigo-300 font-semibold' : ''}>
                      {slot.label}
                    </span>
                    {slot.current && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          slot.clear();
                        }}
                        aria-label={`Quitar ${slot.label}`}
                        className="hover:text-rose-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {slot.current ? (
                    <div className="space-y-2 mt-2">
                      <div className="aspect-square rounded-lg overflow-hidden bg-slate-900">
                        <SafeImage
                          src={slot.current.imageUrl}
                          alt={slot.current.name}
                          fallbackLabel={slot.current.name}
                          accentColor={slot.current.colorHex}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-xs font-semibold truncate">{slot.current.name}</p>
                    </div>
                  ) : (
                    <div className={`flex-1 flex flex-col items-center justify-center text-center gap-1 ${textMuted}`}>
                      <Plus className="w-5 h-5" />
                      <span className="text-xs">Elegir</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={`lg:col-span-5 border rounded-2xl p-4 sm:p-5 flex flex-col ${cardBg}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">
              {GARMENT_TYPE_CONFIG[activeSlot]?.singular}
            </h3>
            <span className={`text-xs tabular-nums ${textMuted}`}>
              {availableItemsForSlot.length} disponibles
            </span>
          </div>

          {availableItemsForSlot.length === 0 ? (
            <div className={`flex-1 py-12 text-center ${textMuted} text-xs flex flex-col items-center justify-center gap-2`}>
              <Shirt className="w-6 h-6 opacity-50" />
              <p>Sin prendas de esta categoría.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 overflow-y-auto max-h-[420px] pr-1">
              {availableItemsForSlot.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (activeSlot === 'superior') setSelectedSuperior(item);
                    if (activeSlot === 'inferior') setSelectedInferior(item);
                    if (activeSlot === 'calzado') setSelectedCalzado(item);
                    if (activeSlot === 'abrigo') setSelectedAbrigo(item);
                  }}
                  className={`text-left rounded-xl p-2 border transition-all ${
                    isDark
                      ? 'bg-[#101220] border-indigo-950/70 hover:border-indigo-500'
                      : 'bg-[#F8F6F2] border-indigo-100 hover:border-indigo-500'
                  }`}
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.name}
                    accentColor={item.colorHex}
                    className="w-full aspect-square rounded-lg object-cover mb-1.5"
                  />
                  <p className="text-xs font-medium truncate">{item.name}</p>
                  <p className={`text-[11px] ${textMuted}`}>{item.colorFamily}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
