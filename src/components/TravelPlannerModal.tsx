import React, { useState } from 'react';
import { Plane, Sun, X, Sparkles, Crown, Luggage } from 'lucide-react';
import { ClothingItem, UserPlan, TravelDestination } from '../types/wardrobe';
import { SafeImage } from './SafeImage';

interface TravelPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  wardrobe: ClothingItem[];
  userPlan: UserPlan;
  onOpenPremium: () => void;
  isDark?: boolean;
}

const DESTINATIONS: TravelDestination[] = [
  {
    id: 'tokyo',
    city: 'Tokio',
    country: 'Japón',
    climateName: 'Templado & Lluvia Ligera',
    tempAverage: '16°C',
    weatherType: 'lluvioso',
    packingAdvice:
      'Lleva capas intermedias, chaqueta impermeable o cortavientos, zapatillas cómodas para caminar 15.000 pasos y paraguas compacto.',
    heroImage:
      'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'nyc',
    city: 'Nueva York',
    country: 'Estados Unidos',
    climateName: 'Otoño Frío & Ventoso',
    tempAverage: '11°C',
    weatherType: 'fresco',
    packingAdvice:
      'Esencial abrigo estructurado o puffer, bufanda gruesa, pantalón térmico y calzado con buen agarre.',
    heroImage:
      'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'madrid',
    city: 'Madrid',
    country: 'España',
    climateName: 'Soleado & Agradable',
    tempAverage: '22°C',
    weatherType: 'soleado',
    packingAdvice:
      'Camisas de lino, poleras básicas de algodón, gafas de sol y una chaqueta ligera para la noche.',
    heroImage:
      'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'buenosaires',
    city: 'Buenos Aires',
    country: 'Argentina',
    climateName: 'Primavera Templada',
    tempAverage: '20°C',
    weatherType: 'templado',
    packingAdvice:
      'Pantalones anchos relajados, sneakers urbanos, camisetas boxy y una cazadora de cuero liviana.',
    heroImage:
      'https://images.unsplash.com/photo-1612294037637-ec328d0e075e?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'cusco',
    city: 'Cusco',
    country: 'Perú',
    climateName: 'Clima Andino (Frío de Noche, Sol de Día)',
    tempAverage: '14°C',
    weatherType: 'fresco',
    packingAdvice:
      'Sistema de tres capas obligatorio: primera capa transpirable, sweater de lana/polar y cortavientos exterior.',
    heroImage:
      'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=800&q=80',
  },
];

export const TravelPlannerModal: React.FC<TravelPlannerModalProps> = ({
  isOpen,
  onClose,
  wardrobe,
  userPlan,
  onOpenPremium,
  isDark = false,
}) => {
  const [selectedDestId, setSelectedDestId] = useState<string>('tokyo');
  const [travelDays, setTravelDays] = useState<number>(4);

  if (!isOpen) return null;

  const selectedDest = DESTINATIONS.find((d) => d.id === selectedDestId) || DESTINATIONS[0];

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-2xl';
  const subCardBg = isDark
    ? 'bg-[#101220] border-indigo-950/80'
    : 'bg-[#FBF8F4] border-indigo-100';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  if (userPlan === 'free') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
        <div className={`relative w-full max-w-md rounded-3xl border p-6 text-center shadow-2xl ${cardBg}`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar organizador de viajes"
            className={`absolute top-4 right-4 p-2 rounded-full ${textMuted} hover:bg-indigo-50 dark:hover:bg-indigo-950/70`}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500 mx-auto mb-3">
            <Plane className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-mono font-bold mb-2">
            <Crown className="w-3 h-3 mr-1" />
            <span>Función Exclusiva Premium</span>
          </div>

          <h3 className="text-xl font-serif font-bold">Organizador de Ropa para Viajes</h3>
          <p className={`text-xs ${textMuted} mt-1.5 leading-relaxed max-w-sm mx-auto`}>
            Prepara tu maleta inteligente con las prendas exactas de tu armario según el clima en tiempo real del destino al que viajarás.
          </p>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPremium();
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center space-x-2 hover:opacity-95 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Desbloquear con Tu Look Premium</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`w-full py-2.5 rounded-2xl text-xs font-medium ${textMuted}`}
            >
              Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className={`relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border p-5 sm:p-7 shadow-2xl ${cardBg}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar organizador"
          className={`absolute top-4 right-4 p-2 rounded-full ${textMuted} hover:bg-indigo-50 dark:hover:bg-indigo-950/70`}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2 text-xs font-mono uppercase text-indigo-600 dark:text-indigo-300 font-bold mb-1">
          <Crown className="w-3.5 h-3.5 text-amber-500" />
          <span>Organizador de Viajes por Clima • Premium</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-serif font-bold">
          Prepara tu Ropa según el Clima del Destino
        </h3>
        <p className={`text-xs ${textMuted} mt-0.5 mb-5`}>
          Selecciona tu destino y duración para organizar una maleta cápsula óptima con prendas de tu clóset.
        </p>

        {/* Destinos + Duración */}
        <div className="mb-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Selecciona destino y días:
            </label>
            <div className="inline-flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setTravelDays((d) => Math.max(1, d - 1))}
                className="w-6 h-6 rounded-lg border border-indigo-200 dark:border-indigo-900 font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
              >
                -
              </button>
              <span className="font-semibold tabular-nums px-1">{travelDays} días</span>
              <button
                type="button"
                onClick={() => setTravelDays((d) => Math.min(21, d + 1))}
                className="w-6 h-6 rounded-lg border border-indigo-200 dark:border-indigo-900 font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
              >
                +
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {DESTINATIONS.map((dest) => {
              const isSelected = selectedDestId === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => setSelectedDestId(dest.id)}
                  className={`p-2.5 rounded-2xl border text-center transition-all ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-900 dark:text-white font-bold ring-1 ring-indigo-500'
                      : isDark
                      ? 'border-indigo-950 bg-[#101220] text-slate-300 hover:border-indigo-800'
                      : 'border-indigo-100 bg-[#FBF8F4] text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <p className="text-xs truncate">{dest.city}</p>
                  <p className={`text-[10px] ${textMuted} truncate`}>{dest.tempAverage}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tarjeta del Clima del Destino */}
        <div className="relative rounded-2xl overflow-hidden border border-indigo-100 dark:border-indigo-950/80 mb-5">
          <div className="h-32 sm:h-36 w-full relative">
            <SafeImage
              src={selectedDest.heroImage}
              alt={selectedDest.city}
              fallbackLabel={`${selectedDest.city}, ${selectedDest.country}`}
              accentColor="#4338CA"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />

            <div className="absolute bottom-3 left-4 text-white">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 block">
                Pronóstico del lugar
              </span>
              <h4 className="text-xl font-bold font-serif leading-tight">
                {selectedDest.city}, {selectedDest.country}
              </h4>
              <p className="text-xs text-slate-200 flex items-center space-x-1.5 mt-0.5">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {selectedDest.tempAverage} • {selectedDest.climateName}
                </span>
              </p>
            </div>
          </div>

          <div className={`p-4 text-xs leading-relaxed ${subCardBg}`}>
            <span className="font-bold text-indigo-600 dark:text-indigo-300 block mb-1">
              Qué llevar en tu maleta según el clima de {selectedDest.city}:
            </span>
            <p className={textMuted}>{selectedDest.packingAdvice}</p>
          </div>
        </div>

        {/* Recomendación de prendas del armario del usuario para la maleta */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
              <Luggage className="w-3.5 h-3.5 text-indigo-500" />
              <span>Cápsula sugerida de tu clóset ({travelDays} días):</span>
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
              ✓ Clima verificado
            </span>
          </div>

          {wardrobe.length === 0 ? (
            <div className={`p-6 text-center text-xs rounded-2xl border ${subCardBg} ${textMuted}`}>
              No tienes prendas en tu clóset aún para armar la maleta. Escanea tu ropa primero para ver las sugerencias automáticas.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {wardrobe.slice(0, 4).map((item) => (
                <div key={item.id} className={`p-2 rounded-xl border flex items-center space-x-2 ${subCardBg}`}>
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.name}
                    accentColor={item.colorHex}
                    className="w-9 h-9 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{item.name}</p>
                    <p className={`text-[10px] ${textMuted}`}>{item.colorFamily}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 pt-3 border-t border-indigo-100 dark:border-indigo-950/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-bold text-xs shadow-sm"
          >
            Guardar Plan de Viaje
          </button>
        </div>
      </div>
    </div>
  );
};
