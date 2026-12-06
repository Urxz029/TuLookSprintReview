import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Upload,
  Palette,
  Sliders,
  Sparkles,
  Check,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  ColorimetrySeason,
  ContrastLevel,
  SkinUndertone,
  UserColorimetry,
} from '../types/wardrobe';
import {
  COLORIMETRY_PROFILES,
  CONTRAST_OPTIONS,
  UNDERTONE_OPTIONS,
  buildColorimetryFromSeason,
  resolveColorimetryFromManual,
} from '../data/styleCatalog';
import { SafeImage } from './SafeImage';

interface ColorimetryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  value: UserColorimetry | null;
  onChange: (next: UserColorimetry | null) => void;
  isDark?: boolean;
}

type ColorimetryTab = 'estacion' | 'foto' | 'manual';

async function analyzePhotoOptically(dataUrl: string): Promise<UserColorimetry> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 96;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(buildColorimetryFromSeason('otono'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const start = Math.floor(size * 0.25);
        const span = Math.floor(size * 0.5);
        const data = ctx.getImageData(start, start, span, span).data;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        let minLum = 255;
        let maxLum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
          if (lum > 35 && lum < 238) {
            rSum += r;
            gSum += g;
            bSum += b;
            count++;
          }
        }

        const avgR = count > 0 ? rSum / count : 165;
        const avgG = count > 0 ? gSum / count : 130;
        const avgB = count > 0 ? bSum / count : 110;
        const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
        const warmth = avgR - avgB;
        const greenShift = avgG - avgB;
        const lumSpread = maxLum - minLum;

        let undertone: SkinUndertone = 'neutro';
        if (warmth > 36 && greenShift > 26 && avgR - avgG < 32) {
          undertone = 'oliva';
        } else if (warmth > 30) {
          undertone = 'calido';
        } else if (warmth < 18) {
          undertone = 'frio';
        }

        let contrast: ContrastLevel = 'medio';
        if (lumSpread > 165) {
          contrast = 'alto';
        } else if (lumSpread < 110) {
          contrast = 'bajo';
        }

        const base = resolveColorimetryFromManual(undertone, contrast, 'manual');
        const depthLabel =
          avgLum > 185 ? 'Tez clara' : avgLum > 125 ? 'Tez media' : 'Tez profunda';
        const tempLabel =
          undertone === 'calido'
            ? 'con matiz dorado cálido'
            : undertone === 'oliva'
            ? 'con matiz oliva equilibrado'
            : undertone === 'frio'
            ? 'con matiz frío luminoso'
            : 'con matiz neutro balanceado';

        resolve({
          ...base,
          source: 'photo_optical',
          skinToneLabel: `${depthLabel} ${tempLabel}`,
          samplePhotoUrl: dataUrl,
        });
      } catch {
        resolve({
          ...buildColorimetryFromSeason('otono'),
          source: 'photo_optical',
          samplePhotoUrl: dataUrl,
        });
      }
    };
    img.onerror = () => resolve(buildColorimetryFromSeason('otono'));
    img.src = dataUrl;
  });
}

function compressDataUrl(rawUrl: string, maxDim = 640): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const ColorimetryPanel: React.FC<ColorimetryPanelProps> = ({
  isOpen,
  onClose,
  value,
  onChange,
  isDark = false,
}) => {
  const [activeTab, setActiveTab] = useState<ColorimetryTab>('estacion');
  const [manualUndertone, setManualUndertone] = useState<SkinUndertone>(
    value?.undertone || 'calido'
  );
  const [manualContrast, setManualContrast] = useState<ContrastLevel>(
    value?.contrast || 'medio'
  );

  const [photoPreview, setPhotoPreview] = useState<string | null>(value?.samplePhotoUrl || null);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [photoResult, setPhotoResult] = useState<UserColorimetry | null>(
    value?.source === 'photo_ai' || value?.source === 'photo_optical' ? value : null
  );
  const [photoStatusNote, setPhotoStatusNote] = useState<string | null>(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  useEffect(() => {
    if (value) {
      setManualUndertone(value.undertone);
      setManualContrast(value.contrast);
    }
  }, [value]);

  if (!isOpen) return null;

  const manualPreview = resolveColorimetryFromManual(manualUndertone, manualContrast, 'manual');

  const handleStartCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Tu navegador no permite abrir la cámara. Sube una foto desde tu galería.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('No pudimos acceder a la cámara. Verifica los permisos o sube una foto.');
    }
  };

  const handleCaptureCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      stopCamera();
      setPhotoPreview(dataUrl);
      setPhotoResult(null);
      setPhotoStatusNote(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressDataUrl(reader.result, 640);
        setPhotoPreview(compressed);
        setPhotoResult(null);
        setPhotoStatusNote(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAnalyzePhoto = async () => {
    if (!photoPreview) return;
    setIsAnalyzingPhoto(true);
    setPhotoStatusNote(null);

    try {
      const res = await fetch('/api/analyze-colorimetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: photoPreview }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.result) {
          const r = data.result;
          const preset = COLORIMETRY_PROFILES[(r.season as ColorimetrySeason) || 'otono'];
          const aiProfile: UserColorimetry = {
            season: (r.season as ColorimetrySeason) || preset.season,
            seasonLabel: r.seasonLabel || preset.seasonLabel,
            undertone: (r.undertone as SkinUndertone) || preset.undertone,
            undertoneLabel: r.undertoneLabel || preset.undertoneLabel,
            contrast: (r.contrast as ContrastLevel) || preset.contrast,
            source: 'photo_ai',
            palette:
              Array.isArray(r.palette) && r.palette.length >= 3 ? r.palette.slice(0, 5) : preset.palette,
            bestColorFamilies:
              Array.isArray(r.bestColorFamilies) && r.bestColorFamilies.length > 0
                ? r.bestColorFamilies
                : preset.bestColorFamilies,
            avoidHint: r.avoidHint || preset.avoidHint,
            advice: r.advice || preset.advice,
            skinToneLabel: r.skinToneLabel,
            samplePhotoUrl: photoPreview,
          };
          setPhotoResult(aiProfile);
          setPhotoStatusNote('Tonalidad detectada con análisis visual IA.');
          onChange(aiProfile);
          setIsAnalyzingPhoto(false);
          return;
        }
      }
    } catch {
      // Fall through cleanly to local optical tonal sampler
    }

    const optical = await analyzePhotoOptically(photoPreview);
    setPhotoResult(optical);
    setPhotoStatusNote('Análisis óptico local aplicado según luz y matiz de tu fotografía.');
    onChange(optical);
    setIsAnalyzingPhoto(false);
  };

  const surfaceBg = isDark
    ? 'bg-[#161726] border-indigo-950 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900';
  const subtleCard = isDark
    ? 'bg-[#101222] border-indigo-950'
    : 'bg-[#F8F5FE] border-indigo-100';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-7 shadow-2xl ${surfaceBg}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estudio de colorimetría"
          className={`absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center ${
            isDark ? 'hover:bg-indigo-950 text-slate-400' : 'hover:bg-indigo-50 text-slate-500'
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pr-10 mb-5">
          <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-rose-600 dark:text-rose-400">
            Estudio de Color Personal
          </p>
          <h3 className="text-xl sm:text-2xl font-serif font-bold mt-0.5">
            Define tu Colorimetría
          </h3>
          <p className={`text-xs sm:text-sm ${textMuted} mt-1`}>
            Elige tu estación, sube una foto o ajusta tu subtono manualmente para que la IA cree looks con tu paleta ideal.
          </p>
        </div>

        <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-2xl border mb-5 ${subtleCard}`}>
          {[
            { id: 'estacion' as const, label: 'Por Estación', icon: Palette },
            { id: 'foto' as const, label: 'Con tu Foto', icon: Camera },
            { id: 'manual' as const, label: 'Manual', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white shadow-sm'
                    : `${textMuted} hover:opacity-85`
                }`}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'estacion' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {(Object.keys(COLORIMETRY_PROFILES) as ColorimetrySeason[]).map((seasonKey) => {
              const preset = COLORIMETRY_PROFILES[seasonKey];
              const isSelected = value?.season === seasonKey;
              return (
                <button
                  key={seasonKey}
                  type="button"
                  onClick={() => {
                    onChange(buildColorimetryFromSeason(seasonKey));
                    onClose();
                  }}
                  className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-500/25'
                      : isDark
                      ? 'border-indigo-950 hover:border-indigo-700 bg-[#101222]'
                      : 'border-indigo-100 hover:border-indigo-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-serif font-bold">{preset.seasonLabel}</h4>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className={`text-xs ${textMuted} mt-1`}>{preset.tagline}</p>
                    <p className={`text-[11px] ${textMuted} mt-2 leading-relaxed`}>
                      {preset.featuresCue}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    {preset.palette.map((hex, i) => (
                      <span
                        key={i}
                        className="h-5 flex-1 rounded-md border border-black/10 dark:border-white/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'foto' && (
          <div className="space-y-4">
            <div className={`p-4 sm:p-5 rounded-2xl border ${subtleCard} space-y-4`}>
              {isCameraOpen ? (
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className={`px-4 py-2 rounded-xl text-xs font-medium border ${
                        isDark ? 'border-indigo-900 text-slate-300' : 'border-indigo-200 text-slate-700'
                      }`}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleCaptureCamera}
                      className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-rose-600 text-white flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Capturar foto</span>
                    </button>
                  </div>
                </div>
              ) : photoPreview ? (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-32 h-36 rounded-2xl overflow-hidden bg-slate-900 flex-shrink-0 border border-indigo-200/40">
                    <SafeImage
                      src={photoPreview}
                      alt="Muestra de tonalidad"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <div>
                      <p className="text-sm font-semibold">Foto lista para analizar tu tonalidad</p>
                      <p className={`text-xs ${textMuted} mt-0.5`}>
                        Procura luz natural de día sobre el rostro o antebrazo.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={handleAnalyzePhoto}
                        disabled={isAnalyzingPhoto}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 bg-gradient-to-r from-indigo-600 to-rose-600 text-white"
                      >
                        {isAnalyzingPhoto ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{isAnalyzingPhoto ? 'Analizando tonalidad...' : 'Detectar tonalidad'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className={`px-3 py-2.5 rounded-xl text-xs font-medium border ${
                          isDark ? 'border-indigo-900 text-slate-300' : 'border-indigo-200 text-slate-700'
                        }`}
                      >
                        Cambiar foto
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Sube una selfie o foto de tu muñeca con luz natural</p>
                    <p className={`text-xs ${textMuted} mt-0.5 max-w-md mx-auto`}>
                      Detectaremos tu subtono de piel (frío, cálido, neutro u oliva) y tu estación ideal.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-indigo-600 text-white"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Subir foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStartCamera}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
                        isDark
                          ? 'border-indigo-900 text-slate-200 hover:bg-indigo-950/60'
                          : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Usar cámara</span>
                    </button>
                  </div>
                </div>
              )}

              {cameraError && (
                <p className="text-xs text-rose-500 text-center">{cameraError}</p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {photoResult && (
              <div className={`p-4 rounded-2xl border space-y-3 ${subtleCard}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {photoStatusNote || 'Resultado de tu fotografía'}
                    </p>
                    <h4 className="text-lg font-serif font-bold mt-0.5">
                      {photoResult.seasonLabel} · {photoResult.undertoneLabel}
                    </h4>
                    {photoResult.skinToneLabel && (
                      <p className={`text-xs ${textMuted} mt-0.5`}>{photoResult.skinToneLabel}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Listo
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {photoResult.palette.map((hex, i) => (
                    <span
                      key={i}
                      className="h-6 flex-1 rounded-lg border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="text-xs leading-relaxed opacity-90">{photoResult.advice}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'manual' && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <label className="text-xs font-semibold block">
                1. Elige la tonalidad (subtono de tu piel)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {UNDERTONE_OPTIONS.map((opt) => {
                  const active = manualUndertone === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setManualUndertone(opt.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        active
                          ? 'border-indigo-600 ring-2 ring-indigo-500/25'
                          : isDark
                          ? 'border-indigo-950 bg-[#101222] hover:border-indigo-700'
                          : 'border-indigo-100 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="text-xs font-bold">{opt.label}</span>
                      </div>
                      <p className={`text-[11px] ${textMuted} leading-snug`}>{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-semibold block">
                2. Nivel de contraste natural (cabello, ojos y piel)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CONTRAST_OPTIONS.map((opt) => {
                  const active = manualContrast === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setManualContrast(opt.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        active
                          ? 'border-indigo-600 ring-2 ring-indigo-500/25'
                          : isDark
                          ? 'border-indigo-950 bg-[#101222] hover:border-indigo-700'
                          : 'border-indigo-100 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p className={`text-[11px] ${textMuted} mt-0.5`}>{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${subtleCard} space-y-3`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className={`text-[11px] uppercase tracking-wider font-semibold ${textMuted}`}>
                    Tu perfil recomendado
                  </span>
                  <h4 className="text-base font-serif font-bold">
                    {manualPreview.seasonLabel} · {manualPreview.undertoneLabel}
                  </h4>
                </div>
                <span className={`text-xs ${textMuted}`}>
                  Colores top: {manualPreview.bestColorFamilies.join(', ')}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {manualPreview.palette.map((hex, i) => (
                  <span
                    key={i}
                    className="h-6 flex-1 rounded-lg border border-black/10"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <p className={`text-xs ${textMuted} leading-relaxed`}>{manualPreview.advice}</p>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onChange(manualPreview);
                    onClose();
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-rose-600 text-white"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Aplicar a mis Outfits IA</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {value && (
          <div
            className={`mt-5 pt-4 border-t flex items-center justify-between text-xs ${
              isDark ? 'border-indigo-950' : 'border-indigo-100'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={textMuted}>Activa:</span>
              <span className="font-semibold truncate">{value.seasonLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setPhotoResult(null);
                onClose();
              }}
              className="text-rose-500 hover:text-rose-600 font-medium inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Quitar filtro de tonalidad</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
