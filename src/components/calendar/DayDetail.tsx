/** tudo de um dia, com os botões: o que a grade do mês e da semana não têm espaço para mostrar */
import { CalendarDays, Plus } from "lucide-react";
import Empty from "@/components/app/Empty";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { CalEvent } from "@/data/farm";
import { daysBetween, parseDay, todayKey } from "@/lib/dates";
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
  const date = parseDay(day);
  const diff = daysBetween(todayKey(), day);
  const near = isToday ? "Hoje" : diff === 1 ? "Amanhã" : diff === -1 ? "Ontem" : diff > 0 ? `Daqui a ${diff} dias` : `Há ${-diff} dias`;
  const summary = list.length === 0 ? "nada marcado" : pending > 0 ? `${pending} por fazer` : "tudo feito";
  return (
    <section aria-label="O dia escolhido" className={cn("surface flex min-w-0 flex-col overflow-hidden rounded-lg border border-primary/40 bg-card", className)}>
      {/* o dia grande, como uma folhinha: não é a mesma cara dos outros painéis */}
      <header className="flex items-center gap-3 border-b-2 border-primary bg-primary/[0.05] px-3 py-2 dark:bg-primary/[0.08]">
        <span aria-hidden className="w-11 shrink-0 overflow-hidden rounded-md border border-primary/50 bg-card text-center shadow-sm">
          <span className="block bg-primary py-0.5 text-[10px] font-semibold leading-tight text-primary-foreground">{date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
          <span className="block py-0.5 text-lg font-bold leading-tight tabular-nums">{date.getDate()}</span>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold leading-tight">{cap(date.toLocaleDateString("pt-BR", { weekday: "long" }))}</h2>
          <p className="mt-0.5 text-xs leading-tight text-muted-foreground">
            <span className={cn(isToday && "font-semibold text-primary")}>{near}</span> · <span className="tabular-nums">{summary}</span>
          </p>
        </div>
        <Button size="sm" variant="outline" className={cn("h-8 shrink-0 px-2.5 text-xs", SOFT_HOVER)} onClick={() => onNew(day)} aria-label="Marcar um evento neste dia">
          <Plus aria-hidden /> Marcar
        </Button>
      </header>
      {list.length === 0 ? (
        <Empty
          icon={CalendarDays}
          title="Nada marcado neste dia"
          text="Use o botão Marcar para vistoria, expurgo, manutenção, aeração ou amostragem."
        />
      ) : (
        <ul className="divide-y divide-primary/25">
          {list.map((a) => (
            <AgendaRow key={a.id} item={a} quarantine={inQuarantine(a, day)} onEdit={onEdit} onDone={onDone} compact={compact} />
          ))}
        </ul>
      )}
    </section>
  );
};

export default DayDetail;
