import { Link } from "react-router-dom";
import { Ban, CheckCircle2 } from "lucide-react";
import CareButton from "@/components/alerts/CareButton";
import SiloMenu from "@/components/silo/SiloMenu";
import TrendChart from "@/components/silo/TrendChart";
import { LevelBadge, LEVEL_COLOR } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { AlertItem } from "@/lib/alerts";
import { cn } from "@/lib/utils";

function Row({ alert, first, now }: { alert: AlertItem; first: boolean; now: number }) {
  const { item, level, title, detail, steps, pointId } = alert;
  const { silo, settings, evaluation } = item;
  const point = evaluation.points.find((p) => p.id === pointId && p.kind === "ok");
  return (
    <li className="relative min-w-0 py-3 pl-5 pr-3">
      <span aria-hidden className="absolute inset-y-3 left-2 w-1 rounded-full" style={{ backgroundColor: LEVEL_COLOR[level] }} />
      <div className={cn("grid min-w-0 gap-x-5 gap-y-2", first && point && "xl:grid-cols-[minmax(16rem,1fr)_minmax(14rem,18rem)] xl:[&>*+*]:border-l-2 xl:[&>*+*]:border-primary/35 xl:[&>*+*]:pl-4")}>
        <div className={cn("min-w-0", !first && "flex flex-wrap items-center gap-x-4 gap-y-2")}>
          <div className={cn("min-w-0", !first && "flex-1 basis-60")}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className={cn("font-semibold leading-tight tracking-tight", first ? "text-lg" : "text-base")}>
                {title} no {silo.name}
              </h3>
              <LevelBadge level={level} />
            </div>
            <p className="text-sm text-muted-foreground">{detail}</p>
            {settings.state === "expurgo" && (
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Ban className="h-4 w-4 text-destructive" aria-hidden /> Em expurgo: NÃO ENTRAR no silo.
              </p>
            )}
            {first ? (
              <ol className="mt-1.5 space-y-0.5 text-sm">
                {steps.map((s, i) => (
                  <li key={s} className="flex gap-2">
                    <span className="font-semibold tabular-nums text-muted-foreground">{i + 1}.</span> {s}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm">{steps[0]}</p>
            )}
          </div>
          <div className={cn("flex flex-wrap items-center gap-1.5", first && "mt-3")}>
            <Button asChild size="sm" variant={first ? "default" : "secondary"} className="h-8">
              <Link to={`/dashboard/silos/${silo.id}${pointId ? `?ponto=${pointId}` : ""}`}>Ver no silo</Link>
            </Button>
            <CareButton alert={alert} compact />
            <SiloMenu silo={silo} settings={settings} evaluation={evaluation} alert={alert} />
          </div>
        </div>
        {first && point && (
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              Cabo {point.cableLabel}, {point.height} m: últimos 14 dias
            </p>
            <TrendChart silo={silo} point={point} now={now} className="h-32 xl:h-full xl:min-h-[132px]" />
          </div>
        )}
      </div>
    </li>
  );
}

/** no máximo três avisos, do mais urgente para o menos */
const ActionList = ({ alerts, now }: { alerts: AlertItem[]; now: number }) => {
  const hidden = alerts.length - 3;
  if (!alerts.length) {
    return (
      <p className="flex items-center gap-3 px-4 py-6 text-sm">
        <CheckCircle2 className="h-8 w-8 shrink-0" style={{ color: LEVEL_COLOR.normal }} aria-hidden />
        <span>
          <b className="block text-base">Nada para fazer agora</b>
          Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina.
        </span>
      </p>
    );
  }
  return (
    <>
      <ul className="divide-y-2 divide-primary/35">
        {alerts.slice(0, 3).map((a, i) => (
          <Row key={a.key} alert={a} first={i === 0} now={now} />
        ))}
      </ul>
      {hidden > 0 && (
        <p className="border-t-2 border-primary/35 px-4 py-2 text-xs text-muted-foreground">
          Mais {hidden} {hidden > 1 ? "avisos" : "aviso"} em{" "}
          <Link to="/dashboard/alerts" className="font-medium text-primary hover:underline">
            Alertas
          </Link>
          .
        </p>
      )}
    </>
  );
};

export default ActionList;
