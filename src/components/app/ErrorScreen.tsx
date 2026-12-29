/**
 * Quando uma tela quebra, em vez de ficar tudo branco: diz o que houve em linguagem simples,
 * o que fazer, e guarda o erro técnico dobrado para quem for ajudar.
 */
import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ScreenProps {
  error: Error;
  onRetry: () => void;
  /** fora da casca da plataforma: ocupa a tela inteira */
  full?: boolean;
}

export function ErrorScreen({ error, onRetry, full }: ScreenProps) {
  const technical = [error.name && error.name !== "Error" ? `${error.name}: ${error.message}` : error.message, error.stack?.split("\n").slice(1, 8).join("\n")].filter(Boolean).join("\n");
  return (
    <div role="alert" className={cn(full && "app grid min-h-screen place-items-center bg-background p-4 text-foreground")}>
      <section className="mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-primary/40 bg-card">
        <header className="flex items-center gap-2 border-b-2 border-primary px-3 py-2">
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#fbb315]/20">
            <AlertTriangle className="h-4 w-4" style={{ color: "#b47b00" }} />
          </span>
          <h1 className="text-base font-semibold leading-tight">Algo deu errado nesta tela</h1>
        </header>
        <div className="space-y-3 p-3 text-sm">
          <p>
            Não foi culpa sua, e <b>nenhum dado se perdeu</b>: o que você registrou continua guardado. Os sensores e os avisos por WhatsApp seguem funcionando por fora da tela.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>Aperte <b className="text-foreground">Tentar de novo</b>. Na maioria das vezes resolve.</li>
            <li>Se voltar a dar erro, vá para o Início e abra a tela outra vez.</li>
            <li>Se continuar, mande os detalhes técnicos abaixo para o suporte.</li>
          </ol>
          <div className="flex flex-wrap gap-2 border-t-2 border-primary/35 pt-3">
            <Button size="sm" className="h-8" onClick={onRetry}>
              <RotateCcw /> Tentar de novo
            </Button>
            <Button size="sm" variant="outline" className="h-8 hover:bg-primary/10 hover:text-foreground" asChild>
              <a href="/dashboard">
                <Home /> Ir para o Início
              </a>
            </Button>
          </div>
          <details className="rounded-md border border-primary/25 bg-muted/40 text-xs">
            <summary className="cursor-pointer select-none px-3 py-1.5 font-medium text-muted-foreground">Detalhes técnicos</summary>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words border-t border-primary/25 px-3 py-2 font-mono text-[11px] leading-snug text-muted-foreground">{technical || "Sem detalhes."}</pre>
          </details>
        </div>
      </section>
    </div>
  );
}

interface BoundaryProps {
  children: ReactNode;
  /** quando muda (ex.: a rota), a tela tenta renderizar de novo sozinha */
  resetKey?: string;
  full?: boolean;
}

interface State {
  error?: Error;
}

/** cerca de proteção: um erro dentro dela vira a tela acima, e não uma página branca */
export class ErrorBoundary extends Component<BoundaryProps, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Erro na tela:", error, info.componentStack);
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: undefined });
  }

  render() {
    if (this.state.error) return <ErrorScreen error={this.state.error} full={this.props.full} onRetry={() => this.setState({ error: undefined })} />;
    return this.props.children;
  }
}
