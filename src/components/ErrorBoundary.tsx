import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, friendlyMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error || '');
    let friendlyMessage = 'Ocurrió un inconveniente inesperado al mostrar esta sección.';

    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'operationType' in parsed) {
        friendlyMessage =
          'No pudimos completar esta operación en la base de datos. Verifica tu sesión e inténtalo de nuevo.';
      }
    } catch {
      if (raw.toLowerCase().includes('network') || raw.toLowerCase().includes('offline')) {
        friendlyMessage = 'Sin conexión temporal. Revisa tu internet y vuelve a cargar.';
      }
    }

    return { hasError: true, friendlyMessage };
  }

  componentDidCatch(error: unknown) {
    console.error('Tu Look ErrorBoundary capturó:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FBF8F4] dark:bg-[#0F101A] text-slate-900 dark:text-slate-100">
          <div className="max-w-md w-full rounded-3xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-[#171826] p-7 text-center shadow-xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-serif font-bold">Protegimos tu sesión</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {this.state.friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recargar Tu Look</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
