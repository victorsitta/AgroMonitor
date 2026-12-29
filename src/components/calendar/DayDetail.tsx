/** tudo de um dia, com os botões: o que a grade do mês e da semana não têm espaço para mostrar */
import { CalendarDays, Plus } from "lucide-react";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { CalEvent } from "@/data/farm";
import { fmtDayLong, relativeDay, todayKey } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import AgendaRow from "./AgendaRow";
import { cap, inQuarantine, onDay, sortItems } from "./shared";

interface Props {
  day: string;
  items: AgendaItem[];
  onEdit: (event: CalEvent) => void;
  onDone: (event: CalEvent) => void;
  onNew: (day: string) => void;
  /** coluna estreita (ao lado da grade): duas linhas por item; largura toda: uma linha */
  compact?: boolean;
  className?: string;
}

const DayDetail = ({ day, items, onEdit, onDone, onNew, compact = true, className }: Props) => {
  const list = items.filter((a) => onDay(a, day)).sort(sortItems);
  const isToday = day === todayKey();
  const pending = list.filter((a) => !a.done && !inQuarantine(a, day)).length;
  return (
    <Panel
      icon={CalendarDays}
      title={cap(fmtDayLong(day))}
      side={
        <span className="flex items-center gap-2">
          {isToday ? (
            <span className="rounded bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">Hoje</span>
          ) : (
            <span className="whitespace-nowrap text-xs text-muted-foreground">{relativeDay(day)}</span>
          )}
          {pending > 0 && <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground max-sm:hidden">{pending} por fazer</span>}
          <Button size="sm" variant="outline" className={cn("h-7 px-2 text-xs", SOFT_HOVER)} onClick={() => onNew(day)}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Novo evento
          </Button>
        </span>
      }
      className={cn("border-primary/40", className)}
      bodyClassName=""
    >
      {list.length === 0 ? (
        <Empty
          icon={CalendarDays}
          title="Nada marcado neste dia"
          text="Vistoria, expurgo, manutenção, aeração ou amostragem."
          action={
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => onNew(day)}>
              <Plus /> Marcar
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-primary/25">
          {list.map((a) => (
            <AgendaRow key={a.id} item={a} quarantine={inQuarantine(a, day)} onEdit={onEdit} onDone={onDone} compact={compact} />
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default DayDetail;
