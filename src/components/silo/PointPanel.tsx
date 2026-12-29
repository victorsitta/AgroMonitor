import { Cable } from "lucide-react";
import type { Measure, Silo } from "@/data/siloData";
import type { EvaluatedPoint } from "@/lib/siloRules";
import { gasNote } from "@/lib/siloRules";
import { gasLimitsOf } from "@/lib/settingsStore";
import { cn } from "@/lib/utils";
import { fmtMeasure, measureBroken, measureLevel, MEASURE_LIST, MEASURES, measureValue } from "./measures";
import Panel from "./Panel";
import TrendChart from "./TrendChart";
import { ago, LevelBadge } from "./ui";

const signed = (measure: Measure, n: number) => `${n > 0.04 ? "+" : ""}${fmtMeasure(measure, n)} ${MEASURES[measure].unit}`;

interface Props {
  silo: Silo;
  point: EvaluatedPoint;
  now: number;
  measure: Measure;
}

/** o ponto escolhido no mapa: a medida escolhida em destaque, as outras duas pequenas, e os últimos 14 dias */
const PointPanel = ({ silo, point, now, measure }: Props) => {
  const empty = point.kind === "acima-do-grao";
  const mute = point.kind === "mudo";
  const def = MEASURES[measure];
  const value = empty ? undefined : measureValue(measure, now, silo, point);
  const broken = measureBroken(measure, value);
  const level = measureLevel(measure, value, point, silo.grain);
  const others = MEASURE_LIST.filter((m) => m !== measure);
  const delta = (hours: number) => {
    const before = measureValue(measure, now, silo, point, hours);
    return value === undefined || before === undefined ? undefined : value - before;
  };

  return (
    <Panel className="flex-1" bodyClassName="flex flex-col p-3" icon={Cable} title={`Cabo ${point.cableLabel}, ${point.height} m`} side={!empty && <LevelBadge level={level} />}>
      {empty ? (
        <p className="pt-1 text-sm text-muted-foreground">Este ponto está acima do grão. Ele mede o ar e não gera aviso.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-4">
            <p className="leading-tight">
              <span className={cn("whitespace-nowrap text-3xl font-semibold leading-none tabular-nums", (mute || broken) && "text-muted-foreground")}>
                {value === undefined ? "–" : broken ? "?" : fmtMeasure(measure, value)} <span className="text-sm font-medium text-muted-foreground">{def.unit}</span>
              </span>
              <span className="block text-xs text-muted-foreground">
                {def.label} · {mute ? `última leitura ${ago(point.ageMin)}` : broken ? "leitura estranha: sensor de umidade a conferir" : ago(point.ageMin)}
              </span>
            </p>
            {!mute && !broken && value !== undefined && (
              <dl className="flex divide-x-2 divide-primary/35 text-sm [&>div+div]:pl-3 [&>div]:pr-3">
                {[
                  ["24 horas", delta(24)],
                  ["7 dias", delta(7 * 24)],
                ].map(([name, d]) => (
                  <div key={String(name)}>
                    <dt className="text-xs text-muted-foreground">Em {name}</dt>
                    <dd className="whitespace-nowrap font-semibold tabular-nums">{d === undefined ? "–" : signed(measure, Number(d))}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {measure !== "temp" && !mute && !broken && value !== undefined && <p className="mt-1 text-xs text-muted-foreground">{gasNote(measure, level, silo.grain, gasLimitsOf())}</p>}
          <dl className="mt-2 grid grid-cols-2 gap-2 border-t-2 border-primary/35 pt-2 text-sm">
            {others.map((m) => {
              const v = mute ? undefined : measureValue(m, now, silo, point);
              const bad = measureBroken(m, v);
              const Icon = MEASURES[m].icon;
              return (
                <div key={m} className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  <dt className="text-xs text-muted-foreground">{MEASURES[m].label}</dt>
                  <dd className="ml-auto whitespace-nowrap font-semibold tabular-nums">
                    {v === undefined ? "–" : bad ? "?" : fmtMeasure(m, v)} <span className="text-xs font-medium text-muted-foreground">{MEASURES[m].unit}</span>
                  </dd>
                </div>
              );
            })}
          </dl>
          <TrendChart silo={silo} point={point} now={now} measure={measure} className="mt-2 min-h-36 flex-1" />
        </>
      )}
    </Panel>
  );
};

export default PointPanel;
