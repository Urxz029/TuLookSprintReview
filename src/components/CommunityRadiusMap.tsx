import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, Navigation } from 'lucide-react';
import { CommunityPost } from '../types/wardrobe';
import { COMMUNITY_ZONES } from '../data/initialWardrobe';
import { SafeImage } from './SafeImage';

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface PostWithDistance {
  post: CommunityPost;
  distanceKm: number;
}

interface CommunityRadiusMapProps {
  center: { lat: number; lng: number; label: string };
  radiusKm: number | null;
  postsWithDistance: PostWithDistance[];
  selectedPostId: string | null;
  onSelectPost: (postId: string) => void;
  onSelectZone: (zone: { lat: number; lng: number; label: string }) => void;
  onRequestGeolocation: () => void;
  isLocating: boolean;
  isDark?: boolean;
}

const TYPE_PIN_COLORS: Record<
  CommunityPost['type'],
  { bg: string; border: string; glyph: string; label: string }
> = {
  intercambio: { bg: '#4338CA', border: '#312E81', glyph: '#EEF2FF', label: 'Intercambio' },
  regalo: { bg: '#059669', border: '#065F46', glyph: '#ECFDF5', label: 'Regalo' },
  venta: { bg: '#E11D48', border: '#9F1239', glyph: '#FFF1F2', label: 'Venta' },
};

interface GoogleMapsCircle {
  setMap: (map: unknown) => void;
}

interface GoogleMapsGlobal {
  maps?: {
    Circle?: new (opts: Record<string, unknown>) => GoogleMapsCircle;
  };
}

const RadiusCircleOverlay: React.FC<{
  center: { lat: number; lng: number };
  radiusKm: number | null;
}> = ({ center, radiusKm }) => {
  const map = useMap();

  useEffect(() => {
    const googleObj = (globalThis as { google?: GoogleMapsGlobal }).google;
    const CircleCtor = googleObj?.maps?.Circle;
    if (!map || !radiusKm || !CircleCtor) {
      return;
    }

    const circle = new CircleCtor({
      map,
      center,
      radius: radiusKm * 1000,
      fillColor: '#4F46E5',
      fillOpacity: 0.1,
      strokeColor: '#4338CA',
      strokeOpacity: 0.55,
      strokeWeight: 1.5,
      clickable: false,
    });

    return () => {
      circle.setMap(null);
    };
  }, [map, center, radiusKm]);

  return null;
};

const GooglePostMarker: React.FC<{
  item: PostWithDistance;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}> = ({ item, isSelected, onSelect, onClose }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const palette = TYPE_PIN_COLORS[item.post.type];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: item.post.lat, lng: item.post.lng }}
        title={`${item.post.title} (${item.distanceKm.toFixed(1)} km)`}
        onClick={onSelect}
      >
        <Pin
          background={palette.bg}
          borderColor={palette.border}
          glyphColor={palette.glyph}
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={230} onCloseClick={onClose}>
          <div className="p-1 text-slate-900 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
              <span>{palette.label}</span>
              <span>{item.distanceKm.toFixed(1)} km</span>
            </div>
            <p className="text-xs font-bold leading-snug line-clamp-2">{item.post.title}</p>
            <p className="text-[11px] text-slate-600">{item.post.zoneLabel}</p>
            <p className="text-[11px] font-semibold text-emerald-700">{item.post.price}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const CommunityRadiusMap: React.FC<CommunityRadiusMapProps> = ({
  center,
  radiusKm,
  postsWithDistance,
  selectedPostId,
  onSelectPost,
  onSelectZone,
  onRequestGeolocation,
  isLocating,
  isDark = false,
}) => {
  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const [mapLoadError, setMapLoadError] = useState(false);

  const maxRadarKm = radiusKm || 25;
  const selectedItem = useMemo(
    () => postsWithDistance.find((p) => p.post.id === selectedPostId) || null,
    [postsWithDistance, selectedPostId]
  );

  const radarPins = useMemo(() => {
    const latScale = 111;
    const lngScale = 111 * Math.cos((center.lat * Math.PI) / 180);

    return postsWithDistance.map((item) => {
      const dxKm = (item.post.lng - center.lng) * lngScale;
      const dyKm = (item.post.lat - center.lat) * latScale;
      const dist = Math.max(0.1, item.distanceKm);
      const clampedRatio = Math.min(0.92, dist / maxRadarKm);
      const angle = Math.atan2(-dyKm, dxKm);
      const xPct = 50 + Math.cos(angle) * clampedRatio * 42;
      const yPct = 50 + Math.sin(angle) * clampedRatio * 42;
      return {
        ...item,
        xPct,
        yPct,
      };
    });
  }, [postsWithDistance, center.lat, center.lng, maxRadarKm]);

  const zoomLevel = useMemo(() => {
    if (!radiusKm) return 11;
    if (radiusKm <= 1) return 14;
    if (radiusKm <= 3) return 13;
    if (radiusKm <= 5) return 12;
    if (radiusKm <= 10) return 11;
    return 10;
  }, [radiusKm]);

  return (
    <div
      className={`rounded-3xl border overflow-hidden transition-colors ${
        isDark ? 'bg-[#161726] border-indigo-950/80' : 'bg-white border-indigo-100 shadow-sm'
      }`}
    >
      {/* Top Location & Radius Controls Bar */}
      <div
        className={`px-4 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
          isDark ? 'border-indigo-950/80 bg-[#101220]' : 'border-indigo-100 bg-[#FBF8F4]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span className="text-xs font-semibold truncate">
            Zona actual:{' '}
            <strong className="text-indigo-600 dark:text-indigo-300">{center.label}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Seleccionar comuna o ciudad"
            value={
              COMMUNITY_ZONES.find(
                (z) => Math.abs(z.lat - center.lat) < 0.005 && Math.abs(z.lng - center.lng) < 0.005
              )?.id || ''
            }
            onChange={(e) => {
              const found = COMMUNITY_ZONES.find((z) => z.id === e.target.value);
              if (found) onSelectZone({ lat: found.lat, lng: found.lng, label: found.label });
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-indigo-500 ${
              isDark
                ? 'bg-[#161726] border-indigo-900 text-slate-200'
                : 'bg-white border-indigo-200 text-slate-800'
            }`}
          >
            <option value="" disabled>
              Cambiar zona...
            </option>
            {COMMUNITY_ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRequestGeolocation}
            disabled={isLocating}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>{isLocating ? 'Ubicando...' : 'Usar mi ubicación'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Map Canvas */}
      {mapsApiKey && !mapLoadError ? (
        <div className="relative h-[300px] sm:h-[340px] w-full">
          <APIProvider
            apiKey={mapsApiKey}
            libraries={['marker']}
            language="es"
            region="CL"
            onError={() => setMapLoadError(true)}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={{ lat: center.lat, lng: center.lng }}
              center={{ lat: center.lat, lng: center.lng }}
              zoom={zoomLevel}
              gestureHandling="greedy"
              disableDefaultUI={false}
              className="w-full h-full"
            >
              <RadiusCircleOverlay center={center} radiusKm={radiusKm} />

              <AdvancedMarker position={{ lat: center.lat, lng: center.lng }} title="Tu punto de búsqueda">
                <div className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-md" />
              </AdvancedMarker>

              {postsWithDistance.map((item) => (
                <GooglePostMarker
                  key={item.post.id}
                  item={item}
                  isSelected={selectedPostId === item.post.id}
                  onSelect={() => onSelectPost(item.post.id)}
                  onClose={() => onSelectPost('')}
                />
              ))}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div
          className={`relative h-[290px] sm:h-[320px] w-full overflow-hidden select-none ${
            isDark
              ? 'bg-radial from-indigo-950/50 via-[#101220] to-[#0B0C16]'
              : 'bg-radial from-indigo-50/90 via-[#FBF8F4] to-[#EFECE6]'
          }`}
        >
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 400 260"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <pattern id="radarGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke={isDark ? 'rgba(129,140,248,0.06)' : 'rgba(67,56,202,0.06)'}
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="400" height="260" fill="url(#radarGrid)" />

            <circle
              cx="200"
              cy="130"
              r="112"
              fill={isDark ? 'rgba(99,102,241,0.06)' : 'rgba(67,56,202,0.05)'}
              stroke={isDark ? 'rgba(129,140,248,0.28)' : 'rgba(67,56,202,0.24)'}
              strokeDasharray="4 4"
            />
            <circle
              cx="200"
              cy="130"
              r="72"
              fill="none"
              stroke={isDark ? 'rgba(129,140,248,0.2)' : 'rgba(67,56,202,0.18)'}
            />
            <circle
              cx="200"
              cy="130"
              r="36"
              fill="none"
              stroke={isDark ? 'rgba(129,140,248,0.18)' : 'rgba(67,56,202,0.16)'}
            />
          </svg>

          <div
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-mono border backdrop-blur-sm ${
              isDark
                ? 'bg-[#161726]/90 border-indigo-900 text-indigo-200'
                : 'bg-white/90 border-indigo-200 text-indigo-900'
            }`}
          >
            Radio activo: {radiusKm ? `${radiusKm} km` : 'Toda la ciudad'} · {postsWithDistance.length} prendas
          </div>

          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none"
            style={{ left: '50%', top: '50%' }}
          >
            <div className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-md" />
            <span className="mt-1 px-1.5 py-0.5 rounded bg-indigo-950/90 text-white text-[10px] font-medium whitespace-nowrap">
              Tú ({center.label.split(',')[0]})
            </span>
          </div>

          {radarPins.map((item) => {
            const palette = TYPE_PIN_COLORS[item.post.type];
            const isSelected = selectedPostId === item.post.id;

            return (
              <button
                key={item.post.id}
                type="button"
                onClick={() => onSelectPost(item.post.id)}
                style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform flex flex-col items-center group ${
                  isSelected ? 'z-30 scale-110' : 'z-20 hover:scale-105'
                }`}
                title={`${item.post.title} — ${item.distanceKm.toFixed(1)} km`}
              >
                <div
                  className={`px-2 py-1 rounded-xl text-[10px] font-semibold text-white shadow-md border flex items-center space-x-1 whitespace-nowrap ${
                    isSelected ? 'ring-2 ring-amber-400' : ''
                  }`}
                  style={{ backgroundColor: palette.bg, borderColor: palette.border }}
                >
                  <Navigation className="w-2.5 h-2.5" />
                  <span>{item.distanceKm.toFixed(1)} km</span>
                </div>
              </button>
            );
          })}

          {selectedItem && (
            <div
              className={`absolute bottom-3 left-3 right-3 sm:left-auto sm:w-80 p-3 rounded-2xl border shadow-xl backdrop-blur-md flex items-center gap-3 z-30 ${
                isDark
                  ? 'bg-[#161726]/95 border-indigo-800 text-slate-100'
                  : 'bg-white/95 border-indigo-200 text-slate-900'
              }`}
            >
              <SafeImage
                src={selectedItem.post.imageUrl}
                alt={selectedItem.post.title}
                fallbackLabel={selectedItem.post.title}
                accentColor={TYPE_PIN_COLORS[selectedItem.post.type].bg}
                className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                  <span>{TYPE_PIN_COLORS[selectedItem.post.type].label}</span>
                  <span>a {selectedItem.distanceKm.toFixed(1)} km</span>
                </div>
                <p className="text-xs font-bold truncate">{selectedItem.post.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {selectedItem.post.zoneLabel} · {selectedItem.post.price}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Map Legend */}
      <div
        className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
          isDark ? 'border-indigo-950/80 text-slate-400' : 'border-indigo-100 text-slate-600'
        }`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4338CA]" />
            Intercambio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
            Regalo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
            Venta
          </span>
        </div>
        <span className="opacity-80">Ubicación aproximada por barrio para cuidar tu privacidad</span>
      </div>
    </div>
  );
};
