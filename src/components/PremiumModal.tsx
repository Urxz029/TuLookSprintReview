import React from 'react';
import { Check, X, Crown, ShieldCheck, Zap } from 'lucide-react';
import { UserPlan } from '../types/wardrobe';
import confetti from 'canvas-confetti';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: UserPlan;
  onSelectPlan: (plan: UserPlan) => void;
  isDark?: boolean;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  isOpen,
  onClose,
  currentPlan,
  onSelectPlan,
  isDark = false,
}) => {
  if (!isOpen) return null;

  const handleActivatePremium = () => {
    onSelectPlan('premium');
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
    });
    onClose();
  };

  const handleSwitchToFree = () => {
    onSelectPlan('free');
    onClose();
  };

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-2xl';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-8 shadow-2xl ${cardBg}`}>
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar planes"
          className={`absolute top-4 right-4 p-2 rounded-full ${textMuted} hover:bg-indigo-50 dark:hover:bg-indigo-950/70`}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center max-w-md mx-auto mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-rose-500 to-amber-500 text-white mb-3 shadow-lg shadow-indigo-900/30">
            <Crown className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-serif font-bold">Planes Tu Look</h2>
          <p className={`text-xs ${textMuted} mt-1`}>
            Elige entre la versión Gratuita o desbloquea todas las funciones con Tu Look Premium
          </p>
        </div>

        {/* Comparison Cards: Free vs Premium */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {/* 1. PLAN GRATUITO */}
          <div
            className={`rounded-2xl border p-5 flex flex-col justify-between ${
              currentPlan === 'free'
                ? 'border-indigo-500/70 ring-2 ring-indigo-500/25 bg-[#FBF8F4] dark:bg-[#101220]'
                : 'border-indigo-100 dark:border-indigo-950/80 bg-[#FBF8F4]/70 dark:bg-[#101220]/60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Plan Gratuito
                </span>
                {currentPlan === 'free' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">
                    Plan Activo
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold font-serif">$0</p>
              <p className={`text-[11px] ${textMuted} mt-0.5 mb-4`}>Para uso personal básico</p>

              <ul className="space-y-2.5 text-xs">
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>2 outfits</strong> recomendados al día
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    Consulta de clima en <strong>1 ocasión</strong> diaria
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    Almacenar hasta <strong>50 prendas</strong> en tu clóset
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>Ver publicaciones en la Comunidad</span>
                </li>
                <li className={`flex items-start space-x-2 ${textMuted} line-through`}>
                  <X className="w-3.5 h-3.5 text-rose-400 mt-0.5 flex-shrink-0" />
                  <span>Publicar prendas en la Comunidad</span>
                </li>
                <li className={`flex items-start space-x-2 ${textMuted} line-through`}>
                  <X className="w-3.5 h-3.5 text-rose-400 mt-0.5 flex-shrink-0" />
                  <span>Organizador de Viajes por Clima</span>
                </li>
              </ul>
            </div>

            {currentPlan === 'premium' ? (
              <button
                type="button"
                onClick={handleSwitchToFree}
                className="mt-5 w-full py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
              >
                Volver a Versión Gratuita
              </button>
            ) : (
              <div className="mt-5 text-center text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 py-2">
                Plan actual en uso
              </div>
            )}
          </div>

          {/* 2. PLAN PREMIUM */}
          <div
            className={`relative rounded-2xl border p-5 flex flex-col justify-between overflow-hidden ${
              currentPlan === 'premium'
                ? 'border-rose-500 ring-2 ring-rose-500/35 bg-gradient-to-b from-indigo-500/15 via-rose-500/5 to-transparent'
                : 'border-indigo-400/50 bg-gradient-to-b from-indigo-500/10 via-rose-500/5 to-transparent shadow-lg'
            }`}
          >
            <div className="absolute -top-1 -right-1 bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-bold text-[9px] uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow-xs">
              Recomendado
            </div>

            <div>
              <div className="flex items-center space-x-1.5 mb-1 text-rose-600 dark:text-rose-400">
                <Crown className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Tu Look Premium</span>
              </div>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-bold font-serif">$3.990</span>
                <span className={`text-[11px] ${textMuted}`}>CLP / mes</span>
              </div>
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300 font-medium mt-0.5 mb-4">
                Sin límites y funciones exclusivas
              </p>

              <ul className="space-y-2.5 text-xs">
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Outfits ilimitados</strong> cada día
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    Ver clima del día <strong>sin límites</strong>
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    Capacidad para <strong>250 prendas</strong> escaneadas
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Publicar prendas</strong> en la comunidad (Swaps, ventas y regalos)
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Organizador de Viajes</strong>: Prepara tu ropa según el clima del destino
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-5">
              {currentPlan === 'premium' ? (
                <div className="w-full py-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-center text-xs font-bold flex items-center justify-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Modo Premium Activado</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleActivatePremium}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-rose-600 to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-900/25 hover:opacity-95 transition-all flex items-center justify-center space-x-1.5"
                >
                  <Zap className="w-4 h-4" />
                  <span>Activar Modo Premium (Demo)</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <p className={`text-[11px] ${textMuted} text-center`}>
          Puedes alternar en cualquier momento entre la versión Gratuita y la versión Premium para probar las ventajas.
        </p>
      </div>
    </div>
  );
};
