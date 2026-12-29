import type { Silo } from "@/data/siloData";
import type { EvaluatedPoint } from "@/lib/siloRules";
import { Cable } from "lucide-react";
import { cn } from "@/lib/utils";
import Panel from "./Panel";
import TrendChart from "./TrendChart";
import { ago, fmt, LevelBadge } from "./ui";

const signed = (n: number) => `${n > 0.04 ? "+" : ""}${fmt(n)} °C`;

/** o ponto escolhido no mapa e os últimos 14 dias dele */
const PointPanel = ({ silo, point, now }: { silo: Silo; point: EvaluatedPoint; now: number }) => {
  const empty = point.kind === "acima-do-grao";
  const mute = point.kind === "mudo";

  return (
    <Panel className="flex-1" bodyClassName="flex flex-col p-3" icon={Cable} title={`Cabo ${point.cableLabel}, ${point.height} m`} side={!empty && <LevelBadge level={point.level} />}>
      {empty ? (
        <p className="pt-1 text-sm text-muted-foreground">Este ponto está acima do grão. Ele mede o ar e não gera alerta.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-4">
            <p className="leading-tight">
              <span className={cn("text-3xl font-semibold", mute && "text-muted-foreground")}>{fmt(point.value)} °C</span>
              <span className="block text-xs text-muted-foreground">{mute ? `última leitura ${ago(point.ageMin)}` : ago(point.ageMin)}</span>
            </p>
            {!mute && (
              <dl className="flex divide-x-2 divide-primary/35 text-sm [&>div+div]:pl-3 [&>div]:pr-3">
                {[
                  ["24 horas", point.value - point.value24h],
                  ["7 dias", point.value - point.value7d],
                ].map(([name, delta]) => (
                  <div key={name}>
                    <dt className="text-xs text-muted-foreground">Em {name}</dt>
                    <dd className="font-semibold tabular-nums">{signed(Number(delta))}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <TrendChart silo={silo} point={point} now={now} className="mt-2 min-h-36 flex-1" />
        </>
      )}
    </Panel>
  );
};

export default PointPanel;
