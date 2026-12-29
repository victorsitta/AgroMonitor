import { Link } from "react-router-dom";
import { ArrowUpRight, Ban, CheckCircle2, ChevronRight } from "lucide-react";
import CareButton from "@/components/alerts/CareButton";
import Empty from "@/components/app/Empty";
import SiloMenu from "@/components/silo/SiloMenu";
import TrendChart from "@/components/silo/TrendChart";
import { ago, LevelBadge, LEVEL_COLOR } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { AlertItem } from "@/lib/alerts";
import { cn } from "@/lib/utils";

/** um aviso = um cartão: título e situação, o que está acontecendo, o que fazer, botões numa linha só */
function Row({ alert, first, now }: { alert: AlertItem; first: boolean; now: number }) {
  const { item, level, title, detail, steps, pointId } = alert;
  const { silo, settings, evaluation } = item;
  const point = evaluation.points.find((p) => p.id === pointId && p.kind === "ok");
  const withChart = first && point !== undefined;
  return (
    <li className="relative min-w-0 py-3 pl-5 pr-3">
      <span aria-hidden className="absolute inset-y-3 left-2 w-1 rounded-full" style={{ backgroundColor: LEVEL_COLOR[level] }} />
      <div className={cn("grid min-w-0 gap-3", withChart && "xl:grid-cols-[minmax(0,1fr)_17rem]")}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className={cn("font-semibold leading-tight tracking-tight", first ? "text-lg" : "text-base")}>
              {title} <span className="font-normal text-muted-foreground">no {silo.name}</span>
            </h3>
            <LevelBadge level={level} />
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
          {settings.state === "expurgo" && (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
              <Ban className="h-4 w-4 text-destructive" aria-hidden /> Em expurgo: NÃO ENTRAR no silo.
            </p>
          )}

          {first ? (
            <ol className="mt-2 list-none divide-y divide-primary/20 rounded-md border border-primary/30 bg-muted/40 text-sm">
              {steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2.5 px-2.5 py-1.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold tabular-nums text-primary" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="min-w-0 leading-snug">{s}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-1.5 text-sm">
              <span className="font-semibold text-primary">Faça: </span>
              {steps[0]}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-primary/25 pt-2.5">
            <Button asChild size="sm" variant={first ? "default" : "secondary"} className="h-8">
              <Link to={`/dashboard/silos/${silo.id}${pointId ? `?ponto=${pointId}` : ""}`}>
                <ArrowUpRight /> Ver no silo
              </Link>
            </Button>
            <CareButton alert={alert} compact />
            <SiloMenu silo={silo} settings={settings} evaluation={evaluation} alert={alert} />
          </div>
        </div>

        {withChart && (
          <div className="min-w-0 rounded-md border border-primary/30 p-2 xl:flex xl:flex-col">
            <p className="text-xs font-medium">
              Cabo {point.cableLabel}, {point.height} m <span className="font-normal text-muted-foreground">· últimos 14 dias</span>
            </p>
            <TrendChart silo={silo} point={point} now={now} className="mt-1 h-32 xl:min-h-[132px] xl:flex-1" />
          </div>
        )}
      </div>
    </li>
  );
}

interface Props {
  alerts: AlertItem[];
  /** os últimos resolvidos: entram embaixo, discretos, para o painel não acabar num vazio */
  resolved?: AlertItem[];
  now: number;
}

/** no máximo três avisos, do mais urgente para o menos; o resto fica em Alertas */
const ActionList = ({ alerts, resolved = [], now }: Props) => {
  const hidden = alerts.length - 3;
  const recent = resolved.slice(0, 3);
  return (
    <div className="flex h-full flex-col">
      {alerts.length === 0 ? (
        <Empty icon={CheckCircle2} title="Nada para fazer agora" text="Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina." className="py-6" />
      ) : (
        <ul className="divide-y-2 divide-primary/35">
          {alerts.slice(0, 3).map((a, i) => (
            <Row key={a.key} alert={a} first={i === 0} now={now} />
          ))}
        </ul>
      )}

      {recent.length > 0 && (
        <div className="border-t-2 border-primary/35">
          <h3 className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-xs font-semibold text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: LEVEL_COLOR.normal }} aria-hidden /> Resolvidos há pouco
          </h3>
          <ul className="divide-y divide-primary/20">
            {recent.map((a) => (
              <li key={a.key}>
                <Link to={`/dashboard/alerts?aviso=${encodeURIComponent(a.key)}`} className="flex items-center gap-2 px-3 py-1.5 text-xs outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    <span className="font-medium text-foreground">{a.title}</span> · {a.item.silo.name}
                    {a.care?.note && <span className="hidden sm:inline"> · {a.care.note}</span>}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-muted-foreground">{a.care ? ago((now - a.care.at) / 60_000) : ""}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-auto flex items-center justify-between gap-2 border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">
        <span>{hidden > 0 ? `Mais ${hidden} ${hidden > 1 ? "avisos" : "aviso"} esperando.` : "Quem é avisado e em que ordem está em Alertas."}</span>
        <Link to="/dashboard/alerts" className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline">
          Todos os avisos <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </p>
    </div>
  );
};

export default ActionList;
