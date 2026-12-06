import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Camera,
  Sparkles,
  Check,
  RefreshCw,
  Layers,
  Palette,
  Crown,
  AlertTriangle,
  Video,
  PlusCircle,
  Tag,
} from 'lucide-react';
import { ClothingItem, ColorFamily, GarmentType, Occasion, UserPlan } from '../types/wardrobe';
import {
  analyzeGarmentImage,
  findMatchingWardrobeItems,
  resizeAndCompressImage,
  ScanResult,
} from '../services/scannerService';
import { COLOR_CONFIG, GARMENT_TYPE_CONFIG, DEMO_SCAN_PRESETS } from '../data/initialWardrobe';
import { SafeImage } from './SafeImage';
import { sanitizeTextInput } from '../utils/security';
import confetti from 'canvas-confetti';

interface ScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  wardrobe: ClothingItem[];
  onSaveItem: (item: ClothingItem) => void;
  userPlan?: UserPlan;
  onOpenPremium?: () => void;
}

const SEASON_LABELS: Record<'primavera' | 'verano' | 'otono' | 'invierno', string> = {
  primavera: 'Primavera',
  verano: 'Verano',
  otono: 'Otoño',
  invierno: 'Invierno',
};

const OCCASION_LABELS: Record<Occasion, string> = {
  casual: 'Casual',
  oficina: 'Oficina',
  elegante: 'Elegante',
  cita: 'Cita',
  deportivo: 'Deportivo',
  fiesta: 'Fiesta',
};

export const ScannerModal: React.FC<ScannerModalProps> = ({
  isOpen,
  onClose,
  wardrobe,
  onSaveItem,
  userPlan = 'free',
  onOpenPremium,
}) => {
  const maxCapacity = userPlan === 'premium' ? 250 : 50;
  const isOverLimit = wardrobe.length >= maxCapacity;

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState<string>('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const [editedName, setEditedName] = useState('');
  const [editedType, setEditedType] = useState<GarmentType>('superior');
  const [editedColor, setEditedColor] = useState<ColorFamily>('Azul');
  const [customBrand, setCustomBrand] = useState('');
  const [editedMaterial, setEditedMaterial] = useState('');
  const [editedSeasons, setEditedSeasons] = useState<('primavera' | 'verano' | 'otono' | 'invierno')[]>(['primavera', 'otono']);
  const [editedOccasions, setEditedOccasions] = useState<Occasion[]>(['casual']);

  const [useCamera, setUseCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Vincular el stream de video al elemento <video> cuando se monta en el DOM
  useEffect(() => {
    if (useCamera && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch((err) => {
        console.warn('Error al reproducir stream de video:', err);
      });
    }
  }, [useCamera, cameraStream]);

  // Limpiar stream al desmontar
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  if (!isOpen) return null;

  const processSelectedFile = async (file: File) => {
    setSavedToast(null);
    setCameraError(null);
    setIsScanning(true);
    setScanStep('Optimizando y preparando imagen...');
    try {
      const compressedBase64 = await resizeAndCompressImage(file, 850, 0.82);
      if (compressedBase64) {
        setSelectedImage(compressedBase64);
        await runScan(compressedBase64, file.name);
      } else {
        setIsScanning(false);
        setScanStep('');
        setCameraError('No pudimos leer ese archivo de imagen. Prueba con JPG, PNG o WEBP.');
      }
    } catch (err) {
      console.error('Error procesando imagen subida:', err);
      setIsScanning(false);
      setScanStep('');
      setCameraError('Ocurrió un problema al procesar la fotografía.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
    // Limpiar el valor del input para permitir subir la misma foto o fotos consecutivas sin trabarse
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await processSelectedFile(file);
    }
  };

  const handleSelectPreset = (preset: (typeof DEMO_SCAN_PRESETS)[0]) => {
    setSavedToast(null);
    setSelectedImage(preset.imageUrl);
    runScan(preset.imageUrl, preset.name, {
      name: preset.name,
      type: preset.type,
      typeName: preset.typeName,
      brand: preset.brand,
      colorFamily: preset.colorFamily,
      colorHex: preset.colorHex,
      material: preset.material,
      season: preset.season,
      occasions: preset.occasions,
      tags: preset.tags,
    });
  };

  const startCamera = async () => {
    setCameraError(null);
    setSavedToast(null);
    setIsCameraReady(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('getUserMedia no disponible');
      }
      setUseCamera(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setCameraStream(stream);
    } catch (err) {
      console.warn('No se pudo acceder a la cámara en directo:', err);
      setCameraError(
        'No fue posible acceder a la webcam en directo. Puedes usar "Tomar Foto con Cámara" para abrir la cámara de tu dispositivo o subir una foto.'
      );
      setUseCamera(false);
    }
  };

  const captureCameraPhoto = async () => {
    if (!videoRef.current || !isCameraReady) return;
    try {
      const video = videoRef.current;
      const width = video.videoWidth || 640;
      const height = video.videoHeight || 480;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        const rawDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        stopCamera();
        setIsScanning(true);
        setScanStep('Procesando fotografía...');
        const compressed = await resizeAndCompressImage(rawDataUrl, 850, 0.82);
        setSelectedImage(compressed);
        await runScan(compressed, 'foto_camara_prenda.jpg');
      }
    } catch (err) {
      console.error('Error al capturar foto:', err);
      stopCamera();
      setIsScanning(false);
      setScanStep('');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraReady(false);
    setUseCamera(false);
  };

  const runScan = async (
    imgUrl: string,
    hint: string,
    presetFallback?: Partial<ScanResult>
  ) => {
    setIsScanning(true);
    setScanResult(null);

    setScanStep('Observando la prenda en la fotografía...');
    const analysisPromise = analyzeGarmentImage(imgUrl, hint);

    await new Promise((r) => setTimeout(r, 300));
    setScanStep('Asignando tipo, color, material y temporadas...');

    let result = await analysisPromise;

    // Si es un preset de demostración y no hubo respuesta de IA remota, usar sus metadatos exactos
    if (!result.aiDetected && presetFallback) {
      result = {
        ...result,
        name: presetFallback.name || result.name,
        type: presetFallback.type || result.type,
        typeName: presetFallback.typeName || result.typeName,
        brand: presetFallback.brand || result.brand,
        colorFamily: presetFallback.colorFamily || result.colorFamily,
        colorHex: presetFallback.colorHex || result.colorHex,
        material: presetFallback.material || result.material,
        season: presetFallback.season || result.season,
        occasions: presetFallback.occasions || result.occasions,
        tags: presetFallback.tags || result.tags,
        confidence: 95,
      };
    }

    setScanResult(result);
    setEditedName(result.name);
    setEditedType(result.type);
    setEditedColor(result.colorFamily);
    setCustomBrand(result.brand || '');
    setEditedMaterial(result.material || 'Algodón y fibras mixtas');
    setEditedSeasons(result.season?.length ? result.season : ['primavera', 'otono']);
    setEditedOccasions(result.occasions?.length ? result.occasions : ['casual']);
    setIsScanning(false);
    setScanStep('');
  };

  const getDisplayColorHex = () => {
    if (!scanResult) return '#2563EB';
    if (editedColor === scanResult.colorFamily) {
      return scanResult.colorHex;
    }
    const conf = COLOR_CONFIG[editedColor];
    if (conf && !conf.hex.startsWith('linear-gradient')) {
      return conf.hex;
    }
    return '#EC4899';
  };

  const toggleSeason = (s: 'primavera' | 'verano' | 'otono' | 'invierno') => {
    setEditedSeasons((prev) =>
      prev.includes(s)
        ? prev.length > 1
          ? prev.filter((item) => item !== s)
          : prev
        : [...prev, s]
    );
  };

  const toggleOccasion = (o: Occasion) => {
    setEditedOccasions((prev) =>
      prev.includes(o)
        ? prev.length > 1
          ? prev.filter((item) => item !== o)
          : prev
        : [...prev, o]
    );
  };

  const buildNewItem = (): ClothingItem | null => {
    if (!selectedImage || !scanResult) return null;

    const finalColorHex = getDisplayColorHex();
    const resolvedTypeName =
      editedType === scanResult.type && scanResult.typeName
        ? scanResult.typeName
        : GARMENT_TYPE_CONFIG[editedType]?.singular || scanResult.typeName;

    const mergedTags = Array.from(
      new Set([
        ...(scanResult.tags || []),
        editedType,
        editedColor.toLowerCase(),
      ])
    )
      .filter((t) => Boolean(t && t.trim()))
      .slice(0, 12);

    const cleanName = sanitizeTextInput(editedName || scanResult.name, 140) || resolvedTypeName;
    const cleanBrand = sanitizeTextInput(customBrand, 80);
    const cleanMaterial = sanitizeTextInput(editedMaterial || scanResult.material, 120);

    return {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: cleanName,
      type: editedType,
      typeName: resolvedTypeName,
      colorFamily: editedColor,
      colorHex: finalColorHex,
      secondaryColorHex: scanResult.secondaryColorHex,
      brand: cleanBrand || undefined,
      imageUrl: selectedImage,
      season: editedSeasons.length > 0 ? editedSeasons : scanResult.season,
      occasions: editedOccasions.length > 0 ? editedOccasions : scanResult.occasions,
      tags: mergedTags,
      timesWorn: 0,
      favorite: false,
      material: cleanMaterial || 'Algodón y fibras mixtas',
      createdAt: new Date().toISOString(),
    };
  };

  const handleSaveToCloset = (keepScanning = false) => {
    const newItem = buildNewItem();
    if (!newItem) return;

    onSaveItem(newItem);
    confetti({
      particleCount: keepScanning ? 30 : 50,
      spread: 60,
      origin: { y: 0.6 },
    });

    handleReset();
    if (keepScanning) {
      setSavedToast(`"${newItem.name}" guardada. ¡Escanea la siguiente prenda!`);
    } else {
      onClose();
    }
  };

  const handleReset = () => {
    stopCamera();
    setSelectedImage(null);
    setScanResult(null);
    setIsScanning(false);
    setScanStep('');
    setCameraError(null);
    setEditedName('');
    setEditedType('superior');
    setEditedColor('Azul');
    setCustomBrand('');
    setEditedMaterial('');
    setEditedSeasons(['primavera', 'otono']);
    setEditedOccasions(['casual']);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
  };

  const matchingClosetItems = scanResult
    ? findMatchingWardrobeItems({ type: editedType, colorFamily: editedColor }, wardrobe)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#161726] border border-indigo-950 rounded-3xl p-5 sm:p-8 shadow-2xl my-auto">
        {/* Close Button */}
        <button
          onClick={() => {
            handleReset();
            setSavedToast(null);
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-100 hover:bg-indigo-950/70 transition-colors z-20"
          aria-label="Cerrar escáner"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-rose-500 flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-100">
              Escáner Visual Inteligente
            </h2>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              Auto-categorización
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Sube una foto o captura una prenda con tu cámara: detectaremos automáticamente su tipo, color real, material y temporadas.
          </p>

          {/* Toast de confirmación al escanear varias prendas seguidas */}
          {savedToast && (
            <div className="mt-3 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>{savedToast}</span>
              </div>
              <button
                type="button"
                onClick={() => setSavedToast(null)}
                className="text-emerald-400 hover:text-emerald-200 ml-2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Advertencia de Límite de Capacidad (Plan Gratuito vs Premium) */}
          {isOverLimit && (
            <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>
                  Límite de almacenamiento alcanzado: <strong>{wardrobe.length}/{maxCapacity} prendas</strong> ({userPlan === 'premium' ? 'Plan Premium' : 'Plan Gratuito'}).
                </span>
              </div>
              {userPlan === 'free' && onOpenPremium && (
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-stone-950 font-bold text-[11px] flex items-center space-x-1 hover:bg-amber-400"
                >
                  <Crown className="w-3 h-3" />
                  <span>Subir a 250 prendas</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hidden inputs for file upload and native camera capture */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Notificación amigable si el acceso a la webcam en directo falla */}
        {cameraError && !selectedImage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{cameraError}</span>
            </div>
            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="px-3 py-1 rounded-lg bg-rose-500 text-white font-bold text-[11px] whitespace-nowrap hover:bg-rose-600"
            >
              Abrir Cámara Nativa
            </button>
          </div>
        )}

        {/* Loading state while compressing large photo before preview is ready */}
        {isScanning && !selectedImage && !useCamera && (
          <div className="py-16 flex flex-col items-center justify-center text-center space-y-3 rounded-2xl border border-stone-800 bg-stone-950/60">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-sm font-semibold text-stone-100">
              {scanStep || 'Preparando fotografía...'}
            </p>
            <p className="text-xs text-stone-400">
              Optimizando resolución para analizar la prenda con rapidez
            </p>
          </div>
        )}

        {/* Step 1: No image selected yet */}
        {!selectedImage && !useCamera && !isScanning && (
          <div
            className="space-y-6"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <div
              className={`grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-1 rounded-3xl transition-colors ${
                isDragging ? 'bg-amber-500/10 ring-2 ring-amber-400/60' : ''
              }`}
            >
              {/* Opción 1: Abrir Cámara del Dispositivo (Móvil/Tablet) */}
              <div
                onClick={() => nativeCameraInputRef.current?.click()}
                className="group border-2 border-dashed border-amber-500/50 hover:border-amber-400 rounded-2xl p-5 text-center cursor-pointer transition-all bg-amber-500/5 hover:bg-amber-500/15 flex flex-col items-center justify-center min-h-[190px]"
              >
                <div className="w-13 h-13 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-3 transition-transform group-hover:scale-110">
                  <Camera className="w-6 h-6" />
                </div>
                <div className="inline-block px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono mb-1.5 font-bold">
                  Recomendado
                </div>
                <h4 className="text-sm font-bold text-stone-100 group-hover:text-amber-200">
                  Tomar Foto con Cámara
                </h4>
                <p className="text-[11px] text-stone-400 mt-1 max-w-xs">
                  Abre la cámara de tu teléfono o tablet para capturar la prenda con enfoque nítido
                </p>
              </div>

              {/* Opción 2: Cámara en Directo (Webcam visor) */}
              <div
                onClick={startCamera}
                className="group border-2 border-dashed border-stone-700 hover:border-rose-500/80 rounded-2xl p-5 text-center cursor-pointer transition-all bg-stone-950/40 hover:bg-stone-950/70 flex flex-col items-center justify-center min-h-[190px]"
              >
                <div className="w-13 h-13 rounded-2xl bg-stone-800 group-hover:bg-rose-500/20 border border-stone-700 group-hover:border-rose-500/40 flex items-center justify-center text-stone-300 group-hover:text-rose-400 mb-3 transition-transform group-hover:scale-110">
                  <Video className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-stone-200 group-hover:text-rose-200">
                  Cámara en Directo (Webcam)
                </h4>
                <p className="text-[11px] text-stone-400 mt-1 max-w-xs">
                  Visor en pantalla interactivo para laptops y computadores
                </p>
              </div>

              {/* Opción 3: Subir Foto de Archivo */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="group border-2 border-dashed border-stone-700 hover:border-emerald-500/80 rounded-2xl p-5 text-center cursor-pointer transition-all bg-stone-950/40 hover:bg-stone-950/70 flex flex-col items-center justify-center min-h-[190px]"
              >
                <div className="w-13 h-13 rounded-2xl bg-stone-800 group-hover:bg-emerald-500/20 border border-stone-700 group-hover:border-emerald-500/40 flex items-center justify-center text-stone-300 group-hover:text-emerald-400 mb-3 transition-transform group-hover:scale-110">
                  <Upload className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-stone-200 group-hover:text-emerald-200">
                  Subir o Arrastrar Foto
                </h4>
                <p className="text-[11px] text-stone-400 mt-1 max-w-xs">
                  Selecciona o arrastra una foto existente (JPG, PNG, WEBP)
                </p>
              </div>
            </div>

            {/* Quick Presets for Demo */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3 flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                O prueba con estas prendas de demostración en 1 clic:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DEMO_SCAN_PRESETS.map((preset, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectPreset(preset)}
                    className="group cursor-pointer rounded-2xl border border-indigo-950/80 bg-[#101220] p-2.5 hover:border-indigo-500/60 transition-all"
                  >
                    <div className="relative aspect-square rounded-xl overflow-hidden mb-2 bg-slate-900">
                      <SafeImage
                        src={preset.imageUrl}
                        alt={preset.name}
                        fallbackLabel={preset.name}
                        accentColor={preset.colorHex}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-1.5 left-1.5 text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-200 backdrop-blur-xs">
                        {preset.colorFamily}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-200 truncate group-hover:text-indigo-300">
                      {preset.name}
                    </p>
                    <p className="text-[10px] text-slate-400 capitalize">
                      {GARMENT_TYPE_CONFIG[preset.type]?.singular}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Live Camera Feed active */}
        {useCamera && (
          <div className="flex flex-col items-center">
            <div className="relative w-full max-w-md aspect-3/4 rounded-2xl overflow-hidden bg-stone-950 border border-stone-700 shadow-xl">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => setIsCameraReady(true)}
                className="w-full h-full object-cover"
              />

              {/* Camera reticle overlay */}
              <div className="absolute inset-8 border border-white/40 rounded-2xl pointer-events-none flex flex-col justify-between p-3">
                <div className="flex justify-between">
                  <div className="w-4 h-4 border-t-2 border-l-2 border-amber-400" />
                  <div className="w-4 h-4 border-t-2 border-r-2 border-amber-400" />
                </div>
                <div className="text-center">
                  <span className="text-[10px] font-mono uppercase tracking-wider bg-stone-950/70 text-stone-200 px-2.5 py-1 rounded-full">
                    {isCameraReady ? 'Enfoca la prenda en el centro' : 'Iniciando cámara...'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <div className="w-4 h-4 border-b-2 border-l-2 border-amber-400" />
                  <div className="w-4 h-4 border-b-2 border-r-2 border-amber-400" />
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3 mt-4">
              <button
                onClick={captureCameraPhoto}
                disabled={!isCameraReady}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-stone-950 font-bold text-xs uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>{isCameraReady ? 'Capturar Foto' : 'Cargando cámara...'}</span>
              </button>
              <button
                onClick={stopCamera}
                className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-300 text-xs hover:bg-stone-700"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Scanning in Progress or Result View */}
        {selectedImage && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Image with Scanning Laser Animation */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden bg-slate-950 border border-indigo-950 shadow-2xl">
                <SafeImage
                  src={selectedImage}
                  alt="Prenda a escanear"
                  fallbackLabel="Prenda"
                  className="w-full h-full object-cover"
                />

                {/* Laser animation when scanning */}
                {isScanning && (
                  <>
                    <div className="absolute inset-0 bg-amber-500/10 pointer-events-none" />
                    <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_15px_#f59e0b] animate-bounce pointer-events-none" />
                    <div className="absolute inset-0 flex items-center justify-center bg-stone-950/50 backdrop-blur-xs">
                      <div className="bg-stone-900/90 border border-amber-500/50 rounded-2xl p-4 text-center max-w-[230px]">
                        <RefreshCw className="w-6 h-6 text-amber-400 animate-spin mx-auto mb-2" />
                        <p className="text-xs font-semibold text-stone-100">{scanStep}</p>
                        <p className="text-[10px] text-amber-300/80 font-mono mt-1">
                          Analizando prenda...
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* Scanned Badge */}
                {scanResult && !isScanning && (
                  <div className="absolute top-3 left-3 bg-stone-950/80 backdrop-blur-md border border-emerald-500/40 rounded-xl px-2.5 py-1 flex items-center space-x-1.5 text-emerald-400 text-xs">
                    <Check className="w-3.5 h-3.5" />
                    <span className="font-medium text-[11px]">
                      {scanResult.confidence}% confianza
                    </span>
                  </div>
                )}
              </div>

              {/* Action to scan another */}
              <button
                onClick={handleReset}
                className="mt-3 text-xs text-stone-400 hover:text-stone-200 underline decoration-stone-600"
              >
                Elegir o tomar otra foto
              </button>
            </div>

            {/* Right: Detected Categorization & Pairing Suggestions */}
            <div className="lg:col-span-7 space-y-4">
              {isScanning ? (
                <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-amber-400 animate-pulse" />
                  <p className="text-sm text-stone-300 font-medium">
                    Reconociendo tipo de prenda, colorimetría, textura y temporadas...
                  </p>
                </div>
              ) : scanResult ? (
                <div className="space-y-4">
                  {/* Name field */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                        Nombre de la Prenda
                      </label>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          scanResult.aiDetected
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {scanResult.aiDetected
                          ? 'Clasificado automáticamente con IA'
                          : 'Color detectado automáticamente'}
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={160}
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950/80 border border-stone-800 text-stone-100 text-sm font-medium focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* SEPARATE CATEGORIES: Garment Type & Color (Auto-assigned from image) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-stone-950/50 border border-stone-800">
                    {/* 1. Categoría por Tipo de Prenda */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center space-x-1.5">
                          <Layers className="w-3.5 h-3.5 text-amber-400" />
                          <label className="text-xs font-bold text-stone-200 uppercase tracking-wide">
                            1. Tipo de Prenda
                          </label>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {scanResult.aiDetected ? 'Auto IA' : 'Auto'}
                        </span>
                      </div>
                      <select
                        value={editedType}
                        onChange={(e) => setEditedType(e.target.value as GarmentType)}
                        className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 text-xs focus:outline-none focus:border-amber-400"
                      >
                        <option value="superior">Camisetas, Poleras y Tops</option>
                        <option value="inferior">Pantalones, Jeans y Faldas</option>
                        <option value="abrigo">Chaquetas y Abrigos</option>
                        <option value="calzado">Calzado (Zapatillas, Botas)</option>
                        <option value="vestido">Vestidos y Enteritos</option>
                        <option value="accesorio">Accesorios y Bolsos</option>
                      </select>
                      <p className="text-[10px] text-stone-400 mt-1">
                        Detectado:{' '}
                        <strong className="text-amber-300">
                          {scanResult.typeName || GARMENT_TYPE_CONFIG[scanResult.type]?.singular}
                        </strong>
                      </p>
                    </div>

                    {/* 2. Categoría por Color */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center space-x-1.5">
                          <Palette className="w-3.5 h-3.5 text-rose-400" />
                          <label className="text-xs font-bold text-stone-200 uppercase tracking-wide">
                            2. Color Principal
                          </label>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {scanResult.aiDetected ? 'Auto IA' : 'Auto'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span
                          className="w-6 h-6 rounded-lg border border-stone-600 shadow-sm flex-shrink-0"
                          style={{
                            background: COLOR_CONFIG[editedColor]?.hex.startsWith('linear-gradient')
                              ? COLOR_CONFIG[editedColor].hex
                              : getDisplayColorHex(),
                          }}
                          title={`Color detectado: ${getDisplayColorHex()}`}
                        />
                        <select
                          value={editedColor}
                          onChange={(e) => setEditedColor(e.target.value as ColorFamily)}
                          className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 text-xs focus:outline-none focus:border-amber-400"
                        >
                          {Object.keys(COLOR_CONFIG).map((c) => (
                            <option key={c} value={c}>
                              {c} ({COLOR_CONFIG[c as ColorFamily].label})
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="text-[10px] text-stone-400 mt-1">
                        Color asignado:{' '}
                        <strong className="text-rose-300">{scanResult.colorFamily}</strong> (
                        <code className="text-stone-300 font-mono">{getDisplayColorHex()}</code>)
                      </p>
                    </div>
                  </div>

                  {/* Brand & Material details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] text-stone-400 block mb-1">
                        Marca (opcional / auto-detectada):
                      </span>
                      <input
                        type="text"
                        maxLength={100}
                        value={customBrand}
                        onChange={(e) => setCustomBrand(e.target.value)}
                        placeholder="Ej. Nike, Zara, Levi's o dejar vacío"
                        className="w-full px-3 py-1.5 rounded-xl bg-stone-950/80 border border-stone-800 text-stone-200 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block mb-1">
                        Material Estimado:
                      </span>
                      <input
                        type="text"
                        maxLength={120}
                        value={editedMaterial}
                        onChange={(e) => setEditedMaterial(e.target.value)}
                        placeholder="Ej. 100% Algodón"
                        className="w-full px-3 py-1.5 rounded-xl bg-stone-950/80 border border-stone-800 text-stone-200 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Temporadas y Ocasiones detectadas automáticamente */}
                  <div className="p-3.5 rounded-2xl bg-stone-950/40 border border-stone-800/80 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mr-1 flex items-center space-x-1">
                        <Tag className="w-3 h-3 text-amber-400" />
                        <span>Temporadas:</span>
                      </span>
                      {(Object.keys(SEASON_LABELS) as ('primavera' | 'verano' | 'otono' | 'invierno')[]).map(
                        (s) => {
                          const active = editedSeasons.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleSeason(s)}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-all ${
                                active
                                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                                  : 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700'
                              }`}
                            >
                              {SEASON_LABELS[s]}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mr-1">
                        Ocasiones:
                      </span>
                      {(Object.keys(OCCASION_LABELS) as Occasion[]).map((o) => {
                        const active = editedOccasions.includes(o);
                        return (
                          <button
                            key={o}
                            type="button"
                            onClick={() => toggleOccasion(o)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-all ${
                              active
                                ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                                : 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700'
                            }`}
                          >
                            {OCCASION_LABELS[o]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Instant Recommendation: How to combine this scanned item */}
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-amber-300 flex items-center">
                        <Sparkles className="w-3.5 h-3.5 mr-1" />
                        ¿Con qué combina en tu armario actual?
                      </span>
                      <span className="text-[10px] text-stone-400">Match inteligente</span>
                    </div>

                    {matchingClosetItems.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {matchingClosetItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-1.5 rounded-xl bg-[#101220] border border-indigo-950/80 flex items-center space-x-2"
                          >
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.name}
                              fallbackLabel={item.name}
                              accentColor={item.colorHex}
                              className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] font-medium text-slate-200 truncate">
                                {item.name}
                              </p>
                              <p className="text-[9px] text-indigo-300 truncate">
                                {item.colorFamily}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300">{scanResult.stylingTips[0]}</p>
                    )}
                  </div>

                  {/* Save Actions */}
                  <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                    >
                      Cancelar
                    </button>
                    {isOverLimit ? (
                      <button
                        type="button"
                        onClick={onOpenPremium}
                        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95 flex items-center space-x-2"
                      >
                        <Crown className="w-4 h-4" />
                        <span>Límite de {maxCapacity} prendas - Mejorar a Premium</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveToCloset(true)}
                          className="px-4 py-2.5 rounded-xl bg-[#101220] hover:bg-indigo-950/60 text-indigo-300 border border-indigo-500/40 font-semibold text-xs transition-all flex items-center space-x-1.5"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Guardar y escanear otra</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveToCloset(false)}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-rose-600 to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-900/30 hover:opacity-95 active:scale-[0.98] transition-all flex items-center space-x-2"
                        >
                          <Check className="w-4 h-4" />
                          <span>Guardar en Mi Armario</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
