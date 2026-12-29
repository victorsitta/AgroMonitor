import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Ban, Wind } from "lucide-react";
import { SiloMini } from "@/components/silo/SiloDiagram";
import SiloMenu from "@/components/silo/SiloMenu";
import { fmt, GrainChip, SituationBadge, Spark } from "@/components/silo/ui";
import { pointReading, STATE_LABEL } from "@/data/siloData";
import { limitsFor, tonsAt, type SiloItem } from "@/lib/siloStore";

const SiloCard = ({ item, now }: { item: SiloItem; now: number }) => {
  const { silo, settings, evaluation, situation } = item;
  const { state, aerating } = settings;
  const { hottest } = evaluation;
  const tons = tonsAt(silo, settings);
  const week = hottest ? hottest.value - hottest.value7d : 0;
  const trend = useMemo(
    () => hottest && Array.from({ length: 29 }, (_, i) => pointReading(now, silo, hottest.cable, hottest.index, (28 - i) * 6).value),
    [silo, hottest, now],
  );
  return (
    <li className="relative flex overflow-hidden rounded-lg border border-primary/40 bg-card transition-colors focus-within:border-primary/60 hover:border-primary/60">
      <div className="flex w-14 shrink-0 items-center justify-center border-r border-primary/40 bg-muted/50 px-1.5">
        <SiloMini silo={silo} settings={settings} evaluation={evaluation} className="max-h-20 w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 border-b border-primary/40 px-3 py-1.5">
          <h3 className="min-w-0 flex-1 truncate text-sm">
            <Link
              to={`/dashboard/silos/${silo.id}`}
              className="font-semibold outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {silo.name}
            </Link>{" "}
            <span className="text-muted-foreground">{silo.grain}</span>
          </h3>
          <GrainChip grain={silo.grain} className="h-5 w-5 text-[9px]" />
          <SituationBadge situation={situation} />
          <SiloMenu silo={silo} settings={settings} evaluation={evaluation} className="relative z-10 -mr-2 h-7 w-7" />
        </div>

        <div className="flex items-center justify-between gap-3 px-3 pt-1.5">
          {hottest && trend ? (
            <>
              <p className="leading-tight">
                <span className="text-xl font-semibold tabular-nums">{fmt(hottest.value)} °C</span>
                <span className="block text-xs text-muted-foreground">
                  {Math.abs(week) < 0.05 ? "igual há 7 dias" : `${week > 0 ? "+" : ""}${fmt(week)} °C em 7 dias`}
                </span>
              </p>
              <Spark values={trend} low={18} high={36} limit={limitsFor(silo.grain).attention} className="h-10 w-32" />
            </>
          ) : (
            <p className="py-2 text-sm text-muted-foreground">{state === "vazio" ? "Alertas do grão desligados." : "Nenhum sensor dentro do grão."}</p>
          )}
        </div>

        <div className="mt-1 flex items-center gap-2 px-3 pb-2 text-xs text-muted-foreground">
          <span aria-hidden className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary/70" style={{ width: `${(tons / silo.capacityT) * 100}%` }} />
          </span>
          <span className="tabular-nums">
            {tons.toLocaleString("pt-BR")} de {silo.capacityT.toLocaleString("pt-BR")} t
          </span>
          {state === "expurgo" ? (
            <span className="flex items-center gap-1 font-semibold text-foreground">
              <Ban className="h-3.5 w-3.5 text-destructive" aria-hidden /> Expurgo
            </span>
          ) : (
            state !== "armazenando" && state !== "vazio" && <span className="font-medium">{STATE_LABEL[state]}</span>
          )}
          {aerating && (
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Wind className="h-3.5 w-3.5 text-primary" aria-hidden /> Aerando
            </span>
          )}
        </div>
      </div>
    </li>
  );
};

export default SiloCard;
