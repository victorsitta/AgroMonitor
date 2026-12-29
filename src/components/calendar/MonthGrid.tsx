/**
 * Grade do mês, seg a dom. No computador cada dia mostra até 3 itens em chips pequenos da cor do tipo;
 * no celular só bolinhas. Dias de carência de expurgo ganham uma faixa vermelha. Hoje tem o número cheio.
 */
import { Ban, Check } from "lucide-react";
import { KIND_TONE } from "@/components/home/Today";
import { fmtDay, todayKey } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import { inQuarantine, monthGrid, sortItems, timeLabel, TONE_HEX, TONE_TINT, WEEKDAYS } from "./shared";

interface Props {
  month: string;
  items: AgendaItem[];
  selected: string;
  onSelect: (day: string) => void;
}

const MAX = 3;

const MonthGrid = ({ month, items, selected, onSelect }: Props) => {
  const today = todayKey();
  const days = monthGrid(month);
  return (
    <div className="overflow-hidden rounded-lg border border-primary/40 bg-card">
      <div role="row" className="grid grid-cols-7 divide-x-2 divide-primary/35 border-b-2 border-primary">
        {WEEKDAYS.map((w) => (
          <span key={w} role="columnheader" className="px-1 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:px-2 sm:text-left">
            {w}
          </span>
        ))}
      </div>
      <div role="grid" aria-label="Dias do mês" className="grid grid-cols-7">
        {days.map((day, i) => {
          const inMonth = day.slice(0, 7) === month;
          const dayItems = items.filter((a) => a.day === day).sort(sortItems);
          const quarantine = items.find((a) => inQuarantine(a, day));
          const isToday = day === today;
          const on = day === selected;
          const extra = dayItems.length - MAX;
          return (
            <button
              key={day}
              type="button"
              role="gridcell"
              aria-selected={on}
              aria-current={isToday ? "date" : undefined}
              aria-label={`${fmtDay(day)}${isToday ? ", hoje" : ""}, ${dayItems.length} ${dayItems.length === 1 ? "item" : "itens"}${quarantine ? ", carência de expurgo" : ""}`}
              onClick={() => onSelect(day)}
              className={cn(
                "relative flex min-h-[3rem] flex-col gap-0.5 border-b border-r border-primary/25 p-1 text-left outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-[5.75rem] sm:p-1.5",
                i % 7 === 6 && "border-r-0",
                i >= days.length - 7 && "border-b-0",
                !inMonth && "bg-muted/40 text-muted-foreground",
                isToday && "bg-primary/[0.04]",
                on && "bg-primary/[0.08] shadow-[inset_0_0_0_2px_hsl(var(--primary))]",
              )}
            >
              <span className="flex items-center justify-between gap-1">
                <span className={cn("grid h-5 min-w-5 place-items-center rounded px-1 text-xs font-medium tabular-nums", isToday && "bg-primary font-semibold text-primary-foreground")}>{Number(day.slice(8))}</span>
                {isToday && <span className="text-[10px] font-semibold uppercase tracking-wide text-primary max-sm:hidden">hoje</span>}
                {extra > 0 && <span className="text-[10px] font-medium tabular-nums text-muted-foreground max-sm:hidden">+{extra}</span>}
              </span>
              {quarantine && (
                <span className={cn("flex h-4 items-center gap-1 rounded-sm px-1 text-[10px] font-semibold leading-none", TONE_TINT.red)} title={`${quarantine.title}: carência até ${quarantine.untilDay ? fmtDay(quarantine.untilDay) : ""}`}>
                  <Ban className="h-2.5 w-2.5 shrink-0" aria-hidden />
                  <span className="truncate max-sm:hidden">Carência: não expedir</span>
                </span>
              )}
              {/* computador: um chip pequeno por item, com a cor do tipo */}
              <span className="hidden flex-col gap-0.5 sm:flex">
                {dayItems.slice(0, MAX).map((a) => {
                  const tone = KIND_TONE[a.kind];
                  const time = timeLabel(a);
                  return (
                    <span key={a.id} className={cn("flex h-4 min-w-0 items-center gap-1 rounded-sm px-1 text-[10px] font-medium leading-none", TONE_TINT[tone], a.done && "opacity-60")} title={`${time ? `${time} · ` : ""}${a.title} · ${a.siloLabel}`}>
                      {a.done ? <Check className="h-2.5 w-2.5 shrink-0" aria-hidden /> : <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: TONE_HEX[tone] }} />}
                      {time && <span className="shrink-0 tabular-nums opacity-80 max-lg:hidden">{time}</span>}
                      <span className={cn("truncate", a.done && "line-through")}>{a.title}</span>
                    </span>
                  );
                })}
              </span>
              {/* celular: só bolinhas */}
              <span className="flex flex-wrap gap-0.5 sm:hidden">
                {dayItems.slice(0, 6).map((a) => (
                  <span key={a.id} aria-hidden className={cn("h-1.5 w-1.5 rounded-full", a.done && "opacity-40")} style={{ backgroundColor: TONE_HEX[KIND_TONE[a.kind]] }} />
                ))}
                {dayItems.length > 6 && <span className="text-[9px] leading-none text-muted-foreground">+{dayItems.length - 6}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MonthGrid;
