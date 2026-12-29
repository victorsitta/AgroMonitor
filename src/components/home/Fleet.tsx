import { Link } from "react-router-dom";
import { Ban, Wind } from "lucide-react";
import { SiloMini } from "@/components/silo/SiloDiagram";
import { fmt, GrainChip, LEVEL_COLOR, LEVEL_ICON } from "@/components/silo/ui";
import type { Situation } from "@/lib/siloRules";
import { tonsAt, type SiloItem } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

const WORD: Record<Situation, string> = { normal: "Normal", atencao: "Atenção", critico: "Crítico", vazio: "Vazio", "sem-medicao": "Sem medição" };

/** o pátio: todos os silos lado a lado, na ordem do nome, um azulejo por silo com o corte técnico e os números que importam */
const Fleet = ({ items }: { items: SiloItem[] }) => {
  const placed = [...items].sort((a, b) => a.silo.name.localeCompare(b.silo.name, "pt-BR"));
  return (
    <ul className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))]" aria-label="Seus silos">
      {placed.map(({ silo, settings, evaluation, situation }) => {
        const level = situation === "vazio" || situation === "sem-medicao" ? undefined : situation;
        const Icon = level ? LEVEL_ICON[level] : undefined;
        const tons = tonsAt(silo, settings);
        const pct = Math.round((tons / silo.capacityT) * 100);
        const week = evaluation.hottest ? evaluation.hottest.value - evaluation.hottest.value7d : 0;
        return (
          <li key={silo.id} className="min-w-0">
            <Link
              to={`/dashboard/silos/${silo.id}`}
              aria-label={`${silo.name}, ${silo.grain}: ${WORD[situation]}, ${tons} de ${silo.capacityT} toneladas`}
              className="group flex h-full flex-col gap-1.5 rounded-md border border-primary/35 border-l-4 bg-card px-2.5 py-2 outline-none transition-colors hover:border-primary/60 hover:bg-primary/[0.03] focus-visible:ring-2 focus-visible:ring-ring"
              style={{ borderLeftColor: level ? LEVEL_COLOR[level] : "hsl(var(--muted-foreground) / 0.45)" }}
            >
              <span className="flex items-center gap-1.5 border-b border-primary/25 pb-1">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-tight group-hover:text-primary">{silo.name}</span>
                <span className="hidden truncate text-xs text-muted-foreground sm:inline">{silo.grain}</span>
                <GrainChip grain={silo.grain} className="h-5 w-5 text-[9px]" />
              </span>
              <span className="flex items-stretch gap-1.5 sm:gap-2.5">
                <SiloMini silo={silo} settings={settings} evaluation={evaluation} className="h-12 w-auto shrink-0 sm:h-[4.5rem]" />
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                  <span className={cn("flex items-center gap-1 whitespace-nowrap text-lg font-semibold leading-tight tabular-nums", !level && "text-sm text-muted-foreground")}>
                    {Icon && <Icon className="h-4 w-4 shrink-0" style={{ color: LEVEL_COLOR[level!] }} aria-hidden />}
                    {evaluation.hottest ? (
                      <>
                        {fmt(evaluation.hottest.value)} <span className="text-xs font-medium text-muted-foreground">°C</span>
                      </>
                    ) : (
                      WORD[situation]
                    )}
                  </span>
                  {evaluation.hottest && (
                    <span className="whitespace-nowrap text-[11px] leading-tight text-muted-foreground tabular-nums">
                      {Math.abs(week) < 0.05 ? (
                        "igual em 7 d"
                      ) : (
                        <>
                          {week > 0 ? "+" : ""}
                          {fmt(week)} °C<span className="max-sm:hidden"> em</span> 7 d
                        </>
                      )}
                    </span>
                  )}
                  <span className="mt-1 whitespace-nowrap text-[11px] leading-tight text-muted-foreground tabular-nums">
                    <b className="font-semibold text-foreground">{tons.toLocaleString("pt-BR")}</b> de {silo.capacityT.toLocaleString("pt-BR")} t
                  </span>
                  <span aria-hidden className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
                  </span>
                </span>
              </span>
              {(settings.state === "expurgo" || settings.aerating) && (
                <span className="flex items-center gap-1 text-[11px] font-medium leading-tight">
                  {settings.state === "expurgo" ? (
                    <>
                      <Ban className="h-3 w-3 text-destructive" aria-hidden /> Em expurgo
                    </>
                  ) : (
                    <>
                      <Wind className="h-3 w-3 text-primary" aria-hidden /> Aerando
                    </>
                  )}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

export default Fleet;
