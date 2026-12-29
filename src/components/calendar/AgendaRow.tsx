/** um item da agenda: hora, o que é, onde, e o botão certo (Feito para eventos, Ver na expedição para cargas) */
import { Check, ExternalLink, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import { KIND_TONE } from "@/components/home/Today";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { CalEvent } from "@/data/farm";
import { removeEvent, toggleDone } from "@/lib/calendarStore";
import { fmtDay, todayKey } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/logisticsStore";
import { AGENDA_KIND_LABEL, type AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import { timeLabel, TONE_HEX } from "./shared";

interface Props {
  item: AgendaItem;
  /** esse dia é só carência do expurgo (o evento começou antes) */
  quarantine?: boolean;
  onEdit: (event: CalEvent) => void;
  onDone: (event: CalEvent) => void;
  /** coluna estreita (painel do dia): duas linhas curtas, ações pequenas */
  compact?: boolean;
}

const AgendaRow = ({ item, quarantine, onEdit, onDone, compact }: Props) => {
  const tone = KIND_TONE[item.kind];
  const late = !item.done && item.day < todayKey() && item.kind !== "expurgo";
  const event = item.event;

  const reopen = () => {
    if (!event) return;
    toggleDone(event.id);
    toast(`${event.title} reaberto`);
  };
  const cancel = () => {
    if (!event) return;
    removeEvent(event.id);
    toast(`${event.title} cancelado`, { description: `Saiu da agenda de ${fmtDay(event.day)}.` });
  };

  const when = late ? "Atrasado" : quarantine ? "Carência" : (timeLabel(item) ?? "Dia todo");
  const title = quarantine ? "Carência: não expedir" : item.title;
  const sub = quarantine && item.untilDay
    ? `Expurgo de ${fmtDay(item.day)} · liberado depois de ${fmtDay(item.untilDay)}`
    : !quarantine && event?.note
      ? event.note
      : !quarantine && item.kind === "expurgo" && item.untilDay
        ? `Carência até ${fmtDay(item.untilDay)}: não expedir nem entrar`
        : undefined;

  if (compact) {
    return (
      <li className={cn("flex gap-2 py-1.5 pl-2 pr-3", item.done && "opacity-60")}>
        <span aria-hidden className="mt-0.5 w-1 shrink-0 self-stretch rounded-full" style={{ backgroundColor: TONE_HEX[tone] }} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("w-12 shrink-0 text-xs tabular-nums", late ? "font-semibold text-[#a01f20]" : "text-muted-foreground")}>{when}</span>
            <p className={cn("min-w-0 flex-1 truncate text-sm font-medium", item.done && "line-through")} title={`${title} · ${item.siloLabel}`}>
              {title}
            </p>
            <Chip tone={tone} icon={item.done ? Check : undefined} className="shrink-0">
              {item.load ? STATUS_LABEL[item.load.status] : AGENDA_KIND_LABEL[item.kind]}
            </Chip>
          </div>
          <div className="mt-0.5 flex items-center gap-2 pl-14">
            <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              {item.siloLabel}
              {sub && ` · ${sub}`}
            </p>
            {item.load ? (
              <Link to={`/dashboard/shipping?carga=${item.load.id}`} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
                Ver na expedição <ExternalLink className="h-3 w-3" aria-hidden />
              </Link>
            ) : (
              event && (
                <span className="flex shrink-0 items-center gap-1">
                  {item.done ? (
                    <Button size="sm" variant="outline" className={cn("h-6 px-2 text-xs", SOFT_HOVER)} onClick={reopen}>
                      <RotateCcw className="h-3 w-3" /> Reabrir
                    </Button>
                  ) : (
                    <Button size="sm" className="h-6 px-2 text-xs" onClick={() => onDone(event)}>
                      <Check className="h-3 w-3" /> Feito
                    </Button>
                  )}
                  <MoreMenu
                    title={event.title}
                    className="h-6 w-6"
                    items={[
                      { label: "Editar", icon: Pencil, onSelect: () => onEdit(event) },
                      "sep",
                      { label: "Cancelar", icon: Trash2, onSelect: cancel, danger: true },
                    ]}
                  />
                </span>
              )
            )}
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2", item.done && "opacity-60")}>
      <span aria-hidden className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: TONE_HEX[tone] }} />
      <span className={cn("w-14 shrink-0 text-xs tabular-nums", late ? "font-semibold text-[#a01f20]" : "text-muted-foreground")}>{late ? "Atrasado" : quarantine ? "Carência" : (timeLabel(item) ?? "Dia todo")}</span>
      <div className="min-w-0 flex-1 basis-40">
        <p className={cn("truncate text-sm font-medium", item.done && "line-through")}>
          {quarantine ? `Carência: não expedir` : item.title}
          <span className="font-normal text-muted-foreground"> · {item.siloLabel}</span>
        </p>
        {quarantine && item.untilDay && <p className="truncate text-xs text-muted-foreground">Expurgo de {fmtDay(item.day)} · liberado depois de {fmtDay(item.untilDay)}</p>}
        {!quarantine && event?.note && <p className="truncate text-xs text-muted-foreground">{event.note}</p>}
        {!quarantine && item.kind === "expurgo" && item.untilDay && !event?.note && <p className="truncate text-xs text-muted-foreground">Carência até {fmtDay(item.untilDay)}: não expedir nem entrar</p>}
      </div>
      <Chip tone={tone} icon={item.done ? Check : undefined}>
        {item.load ? STATUS_LABEL[item.load.status] : AGENDA_KIND_LABEL[item.kind]}
      </Chip>
      <div className="flex items-center gap-1.5 border-l-2 border-primary/35 pl-2">
        {item.load ? (
          <Button asChild size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)}>
            <Link to={`/dashboard/shipping?carga=${item.load.id}`}>
              <ExternalLink /> Ver na expedição
            </Link>
          </Button>
        ) : (
          event && (
            <>
              {item.done ? (
                <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={reopen}>
                  <RotateCcw /> Reabrir
                </Button>
              ) : (
                <Button size="sm" className="h-8" onClick={() => onDone(event)}>
                  <Check /> Feito
                </Button>
              )}
              <MoreMenu
                title={event.title}
                items={[
                  { label: "Editar", icon: Pencil, onSelect: () => onEdit(event) },
                  "sep",
                  { label: "Cancelar", icon: Trash2, onSelect: cancel, danger: true },
                ]}
              />
            </>
          )
        )}
      </div>
    </li>
  );
};

export default AgendaRow;
