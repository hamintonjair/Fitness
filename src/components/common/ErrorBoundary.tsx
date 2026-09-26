import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  props: Props;
  state: State;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('⚠️ Error atrapado por ErrorBoundary:', error, errorInfo);

    // If dynamic chunk loading failed due to app deployment/reload, automatically reload once
    const isChunkLoadError = 
      error.message?.includes('Failed to fetch dynamically imported module') ||
      error.message?.includes('Importing a module script failed') ||
      error.message?.includes('chunk');

    if (isChunkLoadError) {
      const lastChunkReload = sessionStorage.getItem('chunk_reload_timestamp');
      const now = Date.now();
      // Allow auto reload once every 10 seconds
      if (!lastChunkReload || now - parseInt(lastChunkReload, 10) > 10000) {
        sessionStorage.setItem('chunk_reload_timestamp', now.toString());
        window.location.reload();
      }
    }
  }

  private handleHardReload = () => {
    try {
      sessionStorage.clear();
      // Clear service worker caches if present
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        });
      }
    } catch (e) {
      console.warn('Error clearing caches:', e);
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl space-y-6">
            <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-black uppercase italic tracking-tight text-white">
                Algo no cargó correctamente
              </h2>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Hubo una interrupción al cargar los recursos de la aplicación. Pulsa el botón para recargar de forma limpia.
              </p>
            </div>

            <button
              onClick={this.handleHardReload}
              className="w-full bg-lime-400 text-black font-black py-3.5 px-6 rounded-2xl text-xs uppercase tracking-widest hover:bg-lime-300 transition-all flex items-center justify-center gap-2 shadow-lg shadow-lime-400/10 active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar Aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
