import React, { useMemo } from 'react';
import { BarChart3, PieChart, Sparkles, TrendingUp, CheckCircle, Flame, Leaf } from 'lucide-react';
import { ClothingItem, ColorFamily, GarmentType } from '../types/wardrobe';
import { COLOR_CONFIG, GARMENT_TYPE_CONFIG } from '../data/initialWardrobe';

interface WardrobeStatsProps {
  clothes: ClothingItem[];
  userName: string;
}

export const WardrobeStats: React.FC<WardrobeStatsProps> = ({ clothes, userName }) => {
  const totalItems = clothes.length;

  const colorStats = useMemo(() => {
    const counts: Record<string, number> = {};
    clothes.forEach((item) => {
      counts[item.colorFamily] = (counts[item.colorFamily] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([color, count]) => ({
        color: color as ColorFamily,
        count,
        percent: Math.round((count / totalItems) * 100) || 0,
        hex: COLOR_CONFIG[color as ColorFamily]?.hex || '#fff',
      }))
      .sort((a, b) => b.count - a.count);
  }, [clothes, totalItems]);

  const typeStats = useMemo(() => {
    const counts: Record<string, number> = {};
    clothes.forEach((item) => {
      counts[item.type] = (counts[item.type] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([type, count]) => ({
        type: type as GarmentType,
        count,
        label: GARMENT_TYPE_CONFIG[type as GarmentType]?.label || type,
        percent: Math.round((count / totalItems) * 100) || 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [clothes, totalItems]);

  const wornItems = clothes.filter((c) => c.timesWorn > 0);
  const utilizationRate = totalItems > 0 ? Math.round((wornItems.length / totalItems) * 100) : 0;
  const totalWearCount = clothes.reduce((acc, c) => acc + c.timesWorn, 0);
  const mvpClothes = [...clothes].sort((a, b) => b.timesWorn - a.timesWorn).slice(0, 3);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2">
          <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
            <BarChart3 className="w-4 h-4" />
          </span>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-100">
            Radiografía & Análisis de tu Armario
          </h2>
        </div>
        <p className="text-xs text-stone-400 mt-1">
          Métricas de rotación, balance de colores y sostenibilidad del armario de {userName}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        <div className="p-4 sm:p-5 rounded-2xl bg-stone-900 border border-stone-800">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Total Prendas</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-serif text-stone-100">{totalItems}</p>
          <p className="text-[11px] text-stone-400 mt-1">Piezas catalogadas en 3D/IA</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-stone-900 border border-stone-800">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Tasa de Uso</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-serif text-emerald-400">{utilizationRate}%</p>
          <p className="text-[11px] text-stone-400 mt-1">{wornItems.length} prendas activadas</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-stone-900 border border-stone-800">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Usos Totales</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-serif text-stone-100">{totalWearCount}</p>
          <p className="text-[11px] text-stone-400 mt-1">Veces combinadas en total</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-stone-900 border border-stone-800">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Índice Circular</span>
            <Leaf className="w-4 h-4 text-teal-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-serif text-teal-400">A+</p>
          <p className="text-[11px] text-stone-400 mt-1">Alta rotación consciente</p>
        </div>

      </div>

      {/* Color Distribution & Type Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Colors Breakdown */}
        <div className="p-6 rounded-3xl bg-stone-900 border border-stone-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-200 flex items-center space-x-2">
              <PieChart className="w-4 h-4 text-amber-400" />
              <span>Distribución por Paleta de Color</span>
            </h3>
            <span className="text-xs text-stone-400">{colorStats.length} tonalidades</span>
          </div>

          <div className="space-y-2.5">
            {colorStats.map((stat) => (
              <div key={stat.color} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center space-x-2 text-stone-200">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-stone-600 inline-block"
                      style={{ background: stat.hex }}
                    />
                    <span>{stat.color}</span>
                  </span>
                  <span className="text-stone-400 font-mono text-[11px]">
                    {stat.count} ({stat.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-950 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${stat.percent}%`, background: stat.hex }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Types Breakdown */}
        <div className="p-6 rounded-3xl bg-stone-900 border border-stone-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-200 flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-rose-400" />
              <span>Balance de Categorías de Prenda</span>
            </h3>
            <span className="text-xs text-stone-400">{typeStats.length} categorías</span>
          </div>

          <div className="space-y-2.5">
            {typeStats.map((stat) => (
              <div key={stat.type} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-200">{stat.label}</span>
                  <span className="text-stone-400 font-mono text-[11px]">
                    {stat.count} ({stat.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                    style={{ width: `${stat.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* MVP Top 3 Most Worn */}
          <div className="pt-4 border-t border-stone-800/80">
            <h4 className="text-xs font-semibold text-stone-300 uppercase tracking-wider mb-2.5 flex items-center">
              <Flame className="w-3.5 h-3.5 text-amber-400 mr-1.5" />
              Tus 3 Prendas Más Usadas ("Cápsula Esencial"):
            </h4>
            <div className="grid grid-cols-3 gap-2">
              {mvpClothes.map((item) => (
                <div key={item.id} className="p-2 rounded-xl bg-stone-950 border border-stone-800 text-center">
                  <img src={item.imageUrl} alt={item.name} className="w-full aspect-square rounded-lg object-cover mb-1.5" />
                  <p className="text-[10px] font-medium text-stone-200 truncate">{item.name}</p>
                  <p className="text-[9px] text-emerald-400 font-mono">{item.timesWorn} usos</p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
