/**
 * Primeiros passos de quem acabou de entrar: quatro itens, cada um com "feito" vindo do estado
 * real. A versão cheia aparece quando ainda não há silo; o lembrete fino, enquanto faltar passo.
 */
import { Link } from "react-router-dom";
import { ArrowRight, Check, ListChecks, X } from "lucide-react";
import Chip from "@/components/app/Chip";
import Panel from "@/components/silo/Panel";
import { Button } from "@/components/ui/button";
import { hideFirstSteps, useFirstSteps, useFirstStepsHidden } from "@/lib/firstSteps";
import { cn } from "@/lib/utils";

const FirstSteps = ({ className }: { className?: string }) => {
  const { steps, done, total, next } = useFirstSteps();
  return (
    <Panel icon={ListChecks} title="Primeiros passos" side={<span className="text-xs tabular-nums text-muted-foreground">{done} de {total} feitos</span>} className={className} bodyClassName="">
      <ol className="divide-y divide-primary/25">
        {steps.map((s, i) => {
          const isNext = s.id === next?.id;
          return (
            <li key={s.id} className={cn("flex items-start gap-3 px-3 py-2.5", isNext && "bg-primary/[0.04]")}>
              <span
                aria-hidden
                className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums", s.done ? "bg-[#0aac23]/15 text-[#0a6b1a] dark:text-[#4ade80]" : isNext ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
              >
                {s.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold leading-tight", s.done && "text-muted-foreground")}>{s.title}</span>
                <span className="block text-xs text-muted-foreground">{s.done ? s.doneText : s.text}</span>
              </span>
              {s.done ? (
                <Chip tone="green" icon={Check} className="mt-0.5">
                  Feito
                </Chip>
              ) : (
                <Button size="sm" variant={isNext ? "default" : "outline"} className={cn("h-8 shrink-0", !isNext && "hover:bg-primary/10 hover:text-foreground")} asChild>
                  <Link to={s.to}>
                    {isNext ? "Começar" : "Fazer"} <ArrowRight />
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">Os sensores e a central são instalados pela nossa equipe; você só cadastra e confere.</p>
    </Panel>
  );
};

export default FirstSteps;

/** lembrete fino no topo do Início enquanto faltar passo; "Depois" esconde */
export function FirstStepsBanner() {
  const { done, total, next, complete } = useFirstSteps();
  const hidden = useFirstStepsHidden();
  if (complete || hidden || !next) return null;
  const left = total - done;
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-primary/40 border-l-4 border-l-primary bg-card px-3 py-1.5 text-sm">
      <ListChecks className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        <b>{left === 1 ? "Falta 1 passo" : `Faltam ${left} passos`}</b> <span className="text-muted-foreground"><span className="hidden sm:inline">para a plataforma ficar completa · </span>próximo: {next.title.toLowerCase()}</span>
      </span>
      <Link to={next.to} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
        Continuar <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:bg-primary/10 hover:text-foreground" onClick={() => hideFirstSteps()} aria-label="Esconder este lembrete">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
