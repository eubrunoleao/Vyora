import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message?: string;
}

/**
 * Última barreira de UI: se uma tela quebrar, o app mostra uma tela de erro
 * própria (não a tela branca do navegador) e oferece recarregar.
 * Erros são registrados apenas no console local - nada é enviado.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, message: error instanceof Error ? error.message : undefined };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('VYORA UI error', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-line/80 bg-card/80 p-6 text-center shadow-card">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-400/10 text-amber-300">
            <AlertTriangle size={19} />
          </div>
          <h1 className="mt-4 text-[16px] font-semibold text-ink">Algo saiu do esperado</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            A tela encontrou um erro e foi interrompida para proteger seus dados. Nada foi enviado a
            servidores. Seus registros continuam no dispositivo.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-xl border border-line/70 bg-black/20 p-2.5 text-[10.5px] leading-relaxed text-muted">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-primary-soft hover:text-[#17121F]"
          >
            <RotateCcw size={14} /> Recarregar o VYORA
          </button>
        </div>
      </div>
    );
  }
}
