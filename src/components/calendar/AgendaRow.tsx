/** um item da agenda: hora, o que é, onde, e o botão certo (Feito para eventos, Ver na expedição para cargas) */
import { ArrowUpRight, Check, Pencil, RotateCcw, Trash2, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu, { type MenuItem } from "@/components/app/MoreMenu";
import { KIND_TONE } from "@/components/home/Today";
import { STATUS_TONE } from "@/components/shipping/shared";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { CalEvent } from "@/data/farm";
import { removeEvent, toggleDone } from "@/lib/calendarStore";
import { fmtDay, todayKey } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/logisticsStore";
import { AGENDA_KIND_LABEL, type AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import { KIND_ICON, LATE_TEXT, timeLabel, TONE_TINT } from "./shared";

interface Props {
  item: AgendaItem;
  /** esse dia é só carência do expurgo (o evento começou antes) */
  quarantine?: boolean;
  onEdit: (event: CalEvent) => void;
  onDone: (event: CalEvent) => void;
  /** coluna estreita (painel do dia): um tópico por item, com situação e botão sempre na mesma posição */
  compact?: boolean;
}

const AgendaRow = ({ item, quarantine, onEdit, onDone, compact }: Props) => {
  const tone = KIND_TONE[item.kind];
  const Icon = KIND_ICON[item.kind];
  const late = !item.done && item.day < todayKey() && item.kind !== "expurgo";
  const event = item.event;

  const reopen = () => {
    if (!event) return;
    toggleDone(event.id);
    toast(`${event.title} reaberto`, { description: "Voltou para a lista do que falta fazer." });
  };
  const cancel = () => {
    if (!event) return;
    removeEvent(event.id);
    toast(`${event.title} cancelado`, { description: `Saiu da agenda de ${fmtDay(event.day)}.` });
  };

  const when = late ? "Atrasado" : quarantine ? "Carência" : (timeLabel(item) ?? "Dia todo");
  const title = quarantine ? "Carência: não expedir" : item.title;
  const sub =
    quarantine && item.untilDay
      ? `Expurgo de ${fmtDay(item.day)} · liberado depois de ${fmtDay(item.untilDay)}`
      : !quarantine && event?.note
        ? event.note
        : !quarantine && item.kind === "expurgo" && item.untilDay
          ? `Carência até ${fmtDay(item.untilDay)}: não expedir nem entrar`
          : undefined;
  const chipText = item.load ? STATUS_LABEL[item.load.status] : AGENDA_KIND_LABEL[item.kind];

  const menuItems: (MenuItem | "sep")[] = event
    ? [
        { label: "Editar evento", icon: Pencil, onSelect: () => onEdit(event) },
        ...(item.siloId ? [{ label: "Ver silo", icon: Warehouse, to: `/dashboard/silos/${item.siloId}` }] : []),
        "sep",
        { label: "Cancelar evento", icon: Trash2, onSelect: cancel, danger: true },
      ]
    : [];

  /** o botão principal de cada linha, sempre da mesma largura: carga → expedição; evento → Feito ou Reabrir */
  const primary = () => {
    const cls = "h-8 w-28 px-2 text-xs";
    if (item.load)
      return (
        <Button asChild size="sm" variant="outline" className={cn(cls, SOFT_HOVER)}>
          <Link to={`/dashboard/shipping?carga=${item.load.id}`}>
            <ArrowUpRight /> Ver carga
          </Link>
        </Button>
      );
    if (!event) return <span aria-hidden className="w-28" />;
    if (item.done)
      return (
        <Button size="sm" variant="outline" className={cn(cls, SOFT_HOVER)} onClick={reopen}>
          <RotateCcw /> Reabrir
        </Button>
      );
    if (quarantine)
      return (
        <Button size="sm" variant="outline" className={cn(cls, SOFT_HOVER)} onClick={() => onEdit(event)}>
          <Pencil /> Abrir
        </Button>
      );
    return (
      <Button size="sm" className={cls} onClick={() => onDone(event)}>
        <Check /> Feito
      </Button>
    );
  };
  const chip = (
    <Chip tone={item.load ? STATUS_TONE[item.load.status] : tone} icon={item.done ? Check : undefined} className="w-[6.75rem] shrink-0 justify-center py-1">
      {chipText}
    </Chip>
  );
  const tile = (
    <span aria-hidden className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", TONE_TINT[tone])}>
      <Icon className="h-4 w-4" />
    </span>
  );
  /** o lugar do menu existe mesmo sem menu, para os botões não saírem do prumo */
  const menu = event ? <MoreMenu title={event.title} items={menuItems} /> : <span aria-hidden className="w-8" />;

  if (compact) {
    return (
      <li className={cn("grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2.5 gap-y-2 px-3 py-2.5", item.done && "opacity-60")}>
        {tile}
        <div className="flex min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm font-semibold leading-snug", item.done && "line-through")}>{title}</p>
            <p className="text-xs leading-snug text-muted-foreground">
              <span className={cn("tabular-nums", late ? cn("font-semibold", LATE_TEXT) : "font-medium text-foreground")}>{when}</span> · {item.siloLabel}
            </p>
            {sub && <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted-foreground">{sub}</p>}
          </div>
          {event && <MoreMenu title={event.title} items={menuItems} />}
        </div>
        <div className="col-start-2 flex items-center justify-between gap-2">
          {chip}
          {primary()}
        </div>
      </li>
    );
  }

  return (
    <li className={cn("grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3 py-2 sm:grid-cols-[2.25rem_4rem_minmax(0,1fr)_6.75rem_auto]", item.done && "opacity-60")}>
      {tile}
      <span className={cn("text-xs font-medium tabular-nums max-sm:hidden", late ? cn("font-semibold", LATE_TEXT) : "text-foreground")}>{when}</span>
      <div className="min-w-0">
        <p className={cn("truncate text-sm font-semibold max-sm:whitespace-normal", item.done && "line-through")}>{title}</p>
        <p className="truncate text-xs text-muted-foreground max-sm:whitespace-normal" title={sub}>
          <span className={cn("sm:hidden", late ? cn("font-semibold", LATE_TEXT) : "font-medium text-foreground")}>{when} · </span>
          {item.siloLabel}
          {sub && ` · ${sub}`}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 max-sm:col-start-2 sm:contents">
        {chip}
        <div className="flex items-center gap-1.5 sm:border-l-2 sm:border-primary/35 sm:pl-3">
          {primary()}
          {menu}
        </div>
      </div>
    </li>
  );
};

export default AgendaRow;
