import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  ShieldCheck,
  LogOut,
  Loader2,
  MapPin,
  Sparkles,
  Cloud,
  AlertCircle,
  Mail,
  Lock,
  UserCheck,
  KeyRound,
  Wand2,
  Shield,
} from 'lucide-react';
import { UserProfile } from '../types/wardrobe';
import {
  signInWithGoogle,
  signInWithGitHub,
  signInWithApple,
  signInWithMicrosoft,
  signInWithEmail,
  registerWithEmail,
  sendMagicEmailLink,
  resetPasswordEmail,
  signInAsGuest,
} from '../services/firebaseWardrobeService';
import { SafeImage } from './SafeImage';
import { sanitizeTextInput } from '../utils/security';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUpdatePreferences?: (updates: { stylePersona: string; location: string }) => Promise<void> | void;
  onLogout: () => Promise<void> | void;
  isSyncing?: boolean;
  isDark?: boolean;
}

type AuthTab = 'social' | 'email' | 'link' | 'guest';
type EmailSubMode = 'login' | 'register' | 'reset';

const STYLE_PERSONA_OPTIONS = [
  'Drip & Streetwear Urbano',
  'Y2K Retro & Archivo',
  'Baggy Oversize & Skate',
  'Minimalista Chic & Smart Casual',
  'Techwear Funcional',
  'Old Money & Sartorial',
];

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Cerraste la ventana antes de terminar el inicio de sesión.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Tu navegador bloqueó la ventana emergente. Permite popups e inténtalo de nuevo.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Este proveedor aún no está activado en Firebase Console (Authentication > Sign-in method). Puedes usar Google, Correo o Invitado mientras lo activas.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'Ya existe una cuenta registrada con ese correo usando otro método de entrada.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Correo o contraseña incorrectos. Verifica tus datos.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Ya existe una cuenta registrada con este correo.';
  }
  if (code === 'auth/weak-password') {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (code === 'auth/invalid-email') {
    return 'Ingresa un correo electrónico válido.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Demasiados intentos seguidos. Espera unos segundos por seguridad.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Error de conexión. Verifica tu internet e inténtalo otra vez.';
  }
  return 'No se pudo completar la autenticación. Inténtalo nuevamente.';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdatePreferences,
  onLogout,
  isSyncing = false,
  isDark = false,
}) => {
  const [activeAuthTab, setActiveAuthTab] = useState<AuthTab>('social');
  const [emailSubMode, setEmailSubMode] = useState<EmailSubMode>('login');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [magicEmail, setMagicEmail] = useState('');

  const [stylePersona, setStylePersona] = useState(
    currentUser.stylePersona || 'Drip & Streetwear Urbano'
  );
  const [location, setLocation] = useState(currentUser.location || 'Santiago, CL');

  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setStylePersona(currentUser.stylePersona || 'Drip & Streetwear Urbano');
    setLocation(currentUser.location || 'Santiago, CL');
    if (isOpen) {
      setErrorMessage('');
      setSuccessMessage('');
    }
  }, [currentUser.stylePersona, currentUser.location, isOpen]);

  if (!isOpen) return null;

  const isLoading = loadingProvider !== null;

  const runSocialAuth = async (providerId: string, fn: () => Promise<unknown>, label: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    setLoadingProvider(providerId);
    try {
      await fn();
      setSuccessMessage(`Sesión iniciada con ${label}. Sincronizando tu armario...`);
      setTimeout(() => onClose(), 850);
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Ingresa tu correo electrónico.');
      return;
    }

    setLoadingProvider('email');
    try {
      if (emailSubMode === 'reset') {
        await resetPasswordEmail(cleanEmail);
        setSuccessMessage('Te enviamos un enlace seguro para restablecer tu contraseña.');
        setEmailSubMode('login');
      } else if (emailSubMode === 'register') {
        const cleanName = sanitizeTextInput(fullName, 120);
        if (!cleanName) {
          setErrorMessage('Ingresa tu nombre para crear la cuenta.');
          setLoadingProvider(null);
          return;
        }
        if (password.length < 6) {
          setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
          setLoadingProvider(null);
          return;
        }
        await registerWithEmail(cleanName, cleanEmail, password);
        setSuccessMessage('Cuenta creada y protegida. Revisa tu correo para verificarla.');
        setTimeout(() => onClose(), 1000);
      } else {
        await signInWithEmail(cleanEmail, password);
        setSuccessMessage('Sesión iniciada correctamente.');
        setTimeout(() => onClose(), 850);
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = magicEmail.trim();
    if (!cleanEmail) {
      setErrorMessage('Ingresa tu correo para enviarte el acceso sin contraseña.');
      return;
    }

    setLoadingProvider('email_link');
    try {
      await sendMagicEmailLink(cleanEmail);
      setSuccessMessage(
        `Enviamos un enlace mágico de acceso único a ${cleanEmail}. Ábrelo desde este dispositivo.`
      );
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleGuestLogin = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setLoadingProvider('guest');
    try {
      await signInAsGuest();
      setSuccessMessage('Acceso rápido cifrado activado. Tu armario se guarda en la nube.');
      setTimeout(() => onClose(), 850);
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdatePreferences) return;
    setErrorMessage('');
    setIsSavingPrefs(true);
    try {
      await onUpdatePreferences({
        stylePersona: sanitizeTextInput(stylePersona, 120) || 'Drip & Streetwear Urbano',
        location: sanitizeTextInput(location, 120) || 'Santiago, CL',
      });
      setSuccessMessage('Preferencias actualizadas en tu perfil.');
      setTimeout(() => setSuccessMessage(''), 2000);
    } catch {
      setErrorMessage('No se pudieron guardar tus preferencias.');
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleLogoutClick = async () => {
    setErrorMessage('');
    setIsLoggingOut(true);
    try {
      await onLogout();
      setSuccessMessage('Has cerrado sesión de forma segura.');
      setTimeout(() => onClose(), 800);
    } catch {
      setErrorMessage('Error al cerrar sesión.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const userInitial = (currentUser.name || 'U').trim().charAt(0).toUpperCase();
  const providerLabelMap: Record<string, string> = {
    google: 'Google OAuth',
    github: 'GitHub OAuth',
    apple: 'Apple ID',
    microsoft: 'Cuenta Microsoft',
    password: 'Correo y contraseña',
    email_link: 'Enlace mágico',
    anonymous: 'Sesión anónima protegida',
  };
  const providerLabel = providerLabelMap[currentUser.authProvider || 'google'] || 'Cuenta protegida';

  const surfaceClass = isDark
    ? 'bg-[#161726] border-indigo-900/60 text-slate-100'
    : 'bg-[#FFFDF9] border-indigo-200/70 text-slate-900';
  const inputClass = isDark
    ? 'bg-[#0F101A] border-indigo-900/60 text-slate-100 placeholder:text-slate-500'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div
        className={`relative w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border my-auto transition-colors ${surfaceClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${
            isDark
              ? 'text-slate-400 hover:text-white hover:bg-indigo-950'
              : 'text-slate-500 hover:text-slate-900 hover:bg-indigo-50'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-500 to-rose-500 mb-3 shadow-md">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h2 className="text-xl font-serif font-bold">
            {currentUser.isLoggedIn ? 'Tu Cuenta y Seguridad' : 'Inicia Sesión en Tu Look'}
          </h2>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {currentUser.isLoggedIn
              ? 'Armario cifrado con reglas de acceso estrictas solo para ti.'
              : 'Elige cualquiera de los 7 métodos disponibles para guardar tu armario.'}
          </p>
        </div>

        {successMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs flex items-start space-x-2">
            <Check className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {currentUser.isLoggedIn ? (
          <div className="space-y-4">
            <div
              className={`p-4 rounded-2xl border flex items-center space-x-3.5 ${
                isDark ? 'bg-[#0F101A]/80 border-indigo-900/50' : 'bg-indigo-50/50 border-indigo-100'
              }`}
            >
              {currentUser.avatar ? (
                <SafeImage
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-500/40 flex-shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-rose-500 text-white font-bold text-lg flex items-center justify-center flex-shrink-0">
                  {userInitial}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-bold truncate">{currentUser.name}</h3>
                  <span title="Sesión protegida" className="inline-flex flex-shrink-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </span>
                </div>
                <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {currentUser.email || providerLabel}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>
                    {isSyncing ? 'Sincronizando...' : `${providerLabel} · Activa`}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Security Guarantees */}
            <div
              className={`p-3 rounded-2xl border text-[11px] space-y-1.5 ${
                isDark ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-300' : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              }`}
            >
              <p className="font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>Protección de Datos Activa</span>
              </p>
              <p className="opacity-85">
                Aislamiento por propietario en Firestore, validación anti-XSS en enlaces e imágenes y límite de peticiones en API.
              </p>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-3">
              <div>
                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Estilo Predilecto
                </label>
                <select
                  value={stylePersona}
                  onChange={(e) => setStylePersona(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                >
                  {STYLE_PERSONA_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                  {!STYLE_PERSONA_OPTIONS.includes(stylePersona) && (
                    <option value={stylePersona}>{stylePersona}</option>
                  )}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Ciudad / Zona aproximada
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={location}
                    maxLength={120}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ej: Santiago, CL"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingPrefs}
                className={`w-full py-2.5 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center space-x-2 ${
                  isDark
                    ? 'bg-indigo-950/60 hover:bg-indigo-900/70 border-indigo-800 text-slate-100'
                    : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-950'
                }`}
              >
                {isSavingPrefs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSavingPrefs ? 'Guardando...' : 'Guardar preferencias'}</span>
              </button>
            </form>

            <div className={`pt-3 border-t flex items-center justify-between ${isDark ? 'border-indigo-900/50' : 'border-slate-200'}`}>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogoutClick}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-slate-900 hover:bg-rose-950/40 text-slate-300 hover:text-rose-300 border-slate-700'
                    : 'bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border-slate-200'
                }`}
              >
                {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                <span>Cerrar Sesión</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Segmented Auth Method Selector (4 options) */}
            <div
              className={`grid grid-cols-4 p-1 rounded-2xl border text-[11px] font-semibold ${
                isDark ? 'bg-[#0F101A] border-indigo-900/60' : 'bg-indigo-50/60 border-indigo-100'
              }`}
            >
              {[
                { id: 'social' as const, label: 'Rápido' },
                { id: 'email' as const, label: 'Correo' },
                { id: 'link' as const, label: 'Sin clave' },
                { id: 'guest' as const, label: 'Invitado' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveAuthTab(tab.id);
                    setErrorMessage('');
                  }}
                  className={`py-2 rounded-xl transition-all ${
                    activeAuthTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeAuthTab === 'social' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => runSocialAuth('google', signInWithGoogle, 'Google')}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 font-semibold text-xs border border-slate-200 shadow-sm transition-all flex items-center justify-center space-x-2.5 disabled:opacity-60"
                >
                  {loadingProvider === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z" />
                      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                    </svg>
                  )}
                  <span>Continuar con Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => runSocialAuth('apple', signInWithApple, 'Apple')}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs border border-slate-700 shadow-sm transition-all flex items-center justify-center space-x-2.5 disabled:opacity-60"
                >
                  {loadingProvider === 'apple' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                    </svg>
                  )}
                  <span>Continuar con Apple</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runSocialAuth('github', signInWithGitHub, 'GitHub')}
                    disabled={isLoading}
                    className={`py-2.5 px-3 rounded-2xl font-semibold text-xs border transition-all flex items-center justify-center space-x-2 disabled:opacity-60 ${
                      isDark
                        ? 'bg-[#0F101A] border-indigo-900/60 hover:border-indigo-500 text-slate-100'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    {loadingProvider === 'github' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.02c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.76 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.79 1.07.79 2.15v3.19c0 .31.21.66.79.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z" />
                      </svg>
                    )}
                    <span>GitHub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runSocialAuth('microsoft', signInWithMicrosoft, 'Microsoft')}
                    disabled={isLoading}
                    className={`py-2.5 px-3 rounded-2xl font-semibold text-xs border transition-all flex items-center justify-center space-x-2 disabled:opacity-60 ${
                      isDark
                        ? 'bg-[#0F101A] border-indigo-900/60 hover:border-indigo-500 text-slate-100'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    {loadingProvider === 'microsoft' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 21 21" aria-hidden="true">
                        <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                        <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                        <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                        <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
                      </svg>
                    )}
                    <span>Microsoft</span>
                  </button>
                </div>
              </div>
            )}

            {activeAuthTab === 'email' && (
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {emailSubMode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium mb-1">Tu nombre</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej: Valentina Morales"
                      maxLength={120}
                      className={`w-full px-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1">Correo electrónico</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      maxLength={200}
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                    />
                  </div>
                </div>

                {emailSubMode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-medium mb-1">Contraseña</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-colors flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {loadingProvider === 'email' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {emailSubMode === 'login'
                      ? 'Iniciar Sesión'
                      : emailSubMode === 'register'
                      ? 'Crear Cuenta Gratis'
                      : 'Enviar Enlace de Recuperación'}
                  </span>
                </button>

                <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500 dark:text-slate-400">
                  {emailSubMode !== 'register' ? (
                    <button
                      type="button"
                      onClick={() => setEmailSubMode('register')}
                      className="hover:text-indigo-500 font-medium"
                    >
                      ¿No tienes cuenta? Regístrate
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEmailSubMode('login')}
                      className="hover:text-indigo-500 font-medium"
                    >
                      Ya tengo cuenta
                    </button>
                  )}

                  {emailSubMode === 'login' ? (
                    <button
                      type="button"
                      onClick={() => setEmailSubMode('reset')}
                      className="hover:text-indigo-500 flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>Olvidé mi clave</span>
                    </button>
                  ) : emailSubMode === 'reset' ? (
                    <button
                      type="button"
                      onClick={() => setEmailSubMode('login')}
                      className="hover:text-indigo-500"
                    >
                      Volver a entrar
                    </button>
                  ) : null}
                </div>
              </form>
            )}

            {activeAuthTab === 'link' && (
              <form onSubmit={handleMagicLinkSubmit} className="space-y-3">
                <div
                  className={`p-3 rounded-2xl border text-xs space-y-1 ${
                    isDark ? 'bg-[#0F101A]/70 border-indigo-900/50 text-slate-300' : 'bg-indigo-50/70 border-indigo-100 text-slate-700'
                  }`}
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Acceso sin contraseña</span>
                  </p>
                  <p className="opacity-85">
                    Recibe un enlace de un solo uso en tu correo para entrar sin recordar claves.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Tu correo electrónico</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={magicEmail}
                      onChange={(e) => setMagicEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      maxLength={200}
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 ${inputClass}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-opacity flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {loadingProvider === 'email_link' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Enviar enlace mágico</span>
                </button>
              </form>
            )}

            {activeAuthTab === 'guest' && (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                    isDark ? 'bg-[#0F101A]/70 border-indigo-900/50 text-slate-300' : 'bg-emerald-50/60 border-emerald-200 text-slate-700'
                  }`}
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-500" />
                    <span>Acceso Instantáneo sin Correo</span>
                  </p>
                  <p className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                    Crea una sesión anónima cifrada en Firebase para respaldar tus prendas y explorar la comunidad al instante.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGuestLogin}
                  disabled={isLoading}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {loadingProvider === 'guest' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Entrar como Invitado</span>
                </button>
              </div>
            )}

            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Tus datos y prendas están aislados y nunca se exponen en la comunidad.</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
