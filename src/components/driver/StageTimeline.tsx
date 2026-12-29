/** as etapas da carga, da chegada à entrega: o próximo passo é UM botão grande; o resto é a linha do tempo */
import { Check, CheckCircle2, ChevronRight, Loader2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtTime } from "@/lib/dates";
import { STAGE_ACTION, STAGE_LABEL, STAGES, stageIndex, type LoadEvent, type Stage } from "@/lib/driverStore";
import { cn } from "@/lib/utils";

interface Props {
  events: LoadEvent[];
  current?: Stage;
  next?: Stage;
  busy?: boolean;
  /** entregue ou cancelada: sem botão */
  closedText?: string;
  onAdvance: (stage: Stage) => void;
}

/** ícone do botão grande: check na entrega, seta nas outras etapas */
const actionIcon = (stage: Stage): LucideIcon => (stage === "entregue" ? CheckCircle2 : ChevronRight);

const StageTimeline = ({ events, current, next, busy, closedText, onAdvance }: Props) => {
  const doneIdx = stageIndex(current);
  const timeOf = (stage: Stage) => {
    const e = [...events].reverse().find((x) => x.stage === stage);
    return e ? fmtTime(e.at) : undefined;
  };
  const NextIcon = next ? actionIcon(next) : null;
  return (
    <div>
      {next && NextIcon ? (
        <div className="border-b-2 border-primary/35 p-3">
          <p className="mb-2 text-sm font-semibold text-muted-foreground">Próximo passo</p>
          <Button type="button" size="lg" className="h-16 w-full text-lg font-semibold [&_svg]:size-6" disabled={busy} onClick={() => onAdvance(next)}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <NextIcon aria-hidden />}
            {STAGE_ACTION[next]}
          </Button>
        </div>
      ) : (
        closedText && (
          <p className="flex items-center gap-2 border-b-2 border-primary/35 p-3 text-base font-semibold">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden /> {closedText}
          </p>
        )
      )}
      <ol className="divide-y divide-primary/25" aria-label="Etapas">
        {STAGES.map((stage, i) => {
          const done = i <= doneIdx;
          const isNext = stage === next;
          const t = timeOf(stage);
          return (
            <li key={stage} className={cn("flex items-center gap-3 px-3 py-2.5", isNext && "bg-primary/[0.06]")}>
              <span
                aria-hidden
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold tabular-nums",
                  done ? "border-primary bg-primary text-primary-foreground" : isNext ? "border-primary text-primary" : "border-primary/30 text-muted-foreground",
                )}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("min-w-0 flex-1 text-base", done ? "font-medium" : isNext ? "font-semibold" : "text-muted-foreground")}>{done ? STAGE_LABEL[stage] : STAGE_ACTION[stage]}</span>
              <span className={cn("shrink-0 text-sm tabular-nums", isNext ? "font-semibold text-primary" : "text-muted-foreground")}>{done ? (t ?? "feito") : isNext ? "agora" : ""}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default StageTimeline;
