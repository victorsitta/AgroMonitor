/** a semana em 7 colunas (no celular, 7 blocos um embaixo do outro) com tudo de cada dia */
import { Ban } from "lucide-react";
import { KIND_TONE } from "@/components/home/Today";
import { fmtDay, todayKey } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import { inQuarantine, sortItems, timeLabel, TONE_HEX, weekDays, WEEKDAYS } from "./shared";

interface Props {
  start: string;
  items: AgendaItem[];
  selected: string;
  onSelect: (day: string) => void;
}

const WeekView = ({ start, items, selected, onSelect }: Props) => {
  const today = todayKey();
  return (
    <div className="grid overflow-hidden rounded-lg border border-primary/40 bg-card max-md:divide-y-2 max-md:divide-primary/35 md:grid-cols-7 md:divide-x-2 md:divide-primary/35">
      {weekDays(start).map((day, i) => {
        const dayItems = items.filter((a) => a.day === day).sort(sortItems);
        const quarantine = items.find((a) => inQuarantine(a, day));
        const isToday = day === today;
        const on = day === selected;
        return (
          <section key={day} aria-label={`${WEEKDAYS[i]} ${fmtDay(day)}`} className={cn("flex min-w-0 flex-col", on && "bg-primary/[0.05]")}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(day)}
              className={cn("flex items-center justify-between gap-2 border-b-2 border-primary px-2 py-1.5 text-left outline-none transition-colors hover:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", isToday && "bg-primary/10")}
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{WEEKDAYS[i]}</span>
              <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold tabular-nums", isToday && "bg-primary text-primary-foreground")}>{fmtDay(day)}</span>
            </button>
            <ul className="flex-1 divide-y divide-primary/25">
              {quarantine && (
                <li className="flex items-center gap-1 bg-[#dc3c3d]/10 px-2 py-1 text-[11px] font-semibold text-[#a01f20]">
                  <Ban className="h-3 w-3 shrink-0" aria-hidden /> Carência: não expedir · {quarantine.siloLabel}
                </li>
              )}
              {dayItems.length === 0 && !quarantine && <li className="px-2 py-2 text-xs text-muted-foreground">—</li>}
              {dayItems.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => onSelect(day)} className={cn("flex w-full items-start gap-1.5 px-2 py-1.5 text-left text-xs outline-none hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", a.done && "text-muted-foreground")}>
                    <span aria-hidden className="mt-0.5 h-3.5 w-1 shrink-0 rounded-full" style={{ backgroundColor: TONE_HEX[KIND_TONE[a.kind]] }} />
                    <span className="min-w-0">
                      {timeLabel(a) && <span className="block tabular-nums text-muted-foreground">{timeLabel(a)}</span>}
                      <span className={cn("block font-medium leading-tight", a.done && "line-through")}>{a.title}</span>
                      <span className="block truncate text-muted-foreground">{a.siloLabel}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default WeekView;
