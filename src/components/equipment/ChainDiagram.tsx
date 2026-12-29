/**
 * Diagrama técnico do caminho da leitura: sensor → módulo → central → nuvem → celular.
 * Cartões numerados com uma bolinha de estado; seis em linha na tela larga, em grade nas menores.
 * É HTML (não SVG) para o texto nunca ser cortado: cada cartão cresce com o que tem dentro.
 */
import { ChevronRight } from "lucide-react";
import { LEVEL_COLOR } from "@/components/silo/ui";
import { cn } from "@/lib/utils";

export interface ChainStep {
  title: string;
  sub?: string;
  /** verde = em contato; amarelo = algo falta */
  ok: boolean;
}

const ChainDiagram = ({ steps, className }: { steps: ChainStep[]; className?: string }) => (
  <ol className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 2xl:gap-4", className)} aria-label="Caminho da leitura">
    {steps.map((s, i) => (
      <li key={s.title} className="relative flex items-start gap-2 rounded-md border border-primary/50 bg-card px-2.5 py-2">
        <span aria-hidden className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary tabular-nums">
          {i + 1}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-xs font-semibold">{s.title}</span>
          {s.sub && <span className="mt-0.5 block text-[11px] text-muted-foreground">{s.sub}</span>}
        </span>
        <span className="mt-1 flex shrink-0 items-center">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.ok ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao }} />
          <span className="sr-only">{s.ok ? "em contato" : "algo falta"}</span>
        </span>
        {i < steps.length - 1 && <ChevronRight aria-hidden className="absolute -right-4 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-primary/60 2xl:block" />}
      </li>
    ))}
  </ol>
);

export default ChainDiagram;
