import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Sparkles } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  private autoRecoverTimer: number | null = null;

  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('VibeRush Global ErrorBoundary caught an exception:', error, errorInfo);
  }

  public componentWillUnmount() {
    if (this.autoRecoverTimer) {
      window.clearTimeout(this.autoRecoverTimer);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0F1117] px-6 text-center text-white">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-rose-500 to-amber-500 p-0.5 shadow-xl shadow-rose-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[22px] bg-[#131720]">
              <Sparkles className="h-8 w-8 text-amber-400" />
            </div>
          </div>

          <h1 className="mt-5 text-2xl font-black tracking-tight text-white">
            Vibe<span className="text-rose-500">Rush</span>
          </h1>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-400">
            <AlertCircle className="h-4 w-4" />
            <span>Optimizando experiencia visual</span>
          </div>

          <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
            Tus monedas, progreso y cuenta están 100% seguros y respaldados. Toca recuperar para continuar viendo Shorts y ganando.
          </p>

          <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4" />
              Recuperar pantalla
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="flex h-11 w-full items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-xs font-bold text-slate-300 hover:bg-white/10"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
