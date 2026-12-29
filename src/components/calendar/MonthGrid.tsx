/**
 * Grade do mês, seg a dom. No computador cada dia mostra até 3 itens em chips pequenos da cor do tipo;
 * no celular só bolinhas. Dias de carência de expurgo ganham uma faixa vermelha. Hoje tem o número cheio.
 */
import { Ban, Check } from "lucide-react";
import { KIND_TONE } from "@/components/home/Today";
import { fmtDay, todayKey } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import { AGENDA_KIND_LABEL, type AgendaKind } from "@/lib/useAgenda";
import { cap, inQuarantine, KIND_ICON, monthGrid, sortItems, timeLabel, TONE_HEX, TONE_TINT, WEEKDAYS } from "./shared";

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
  // a legenda só mostra os tipos que aparecem neste mês, com quantos são
  const legend = (Object.keys(AGENDA_KIND_LABEL) as AgendaKind[]).map((kind) => ({ kind, n: items.filter((a) => a.kind === kind && a.day.slice(0, 7) === month).length })).filter((l) => l.n > 0);
  return (
    <div className="overflow-hidden rounded-lg border border-primary/40 bg-card">
      <div role="row" className="grid grid-cols-7 divide-x-2 divide-primary/35 border-b-2 border-primary">
        {WEEKDAYS.map((w) => (
          <span key={w} role="columnheader" className="bg-primary/[0.05] px-1 py-1.5 text-center text-xs font-semibold text-foreground">
            {cap(w)}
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
                "relative flex min-h-[3rem] flex-col gap-0.5 border-b border-r border-primary/25 p-1 text-left outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-[6.75rem] sm:gap-1 sm:p-1.5",
                i % 7 === 6 && "border-r-0",
                i >= days.length - 7 && "border-b-0",
                i % 7 > 4 && "bg-muted/30",
                !inMonth && "bg-muted/60 text-muted-foreground",
                isToday && "bg-primary/[0.04]",
                on && "bg-primary/[0.08] shadow-[inset_0_0_0_2px_hsl(var(--primary))]",
              )}
            >
              <span className="flex items-center justify-between gap-1">
                <span className={cn("grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs font-semibold tabular-nums", isToday && "bg-primary text-primary-foreground")}>{Number(day.slice(8))}</span>
                {isToday && <span className="text-[11px] font-semibold text-primary max-sm:hidden">Hoje</span>}
              </span>
              {quarantine && (
                <span className={cn("flex h-5 items-center gap-1 rounded px-1 text-[11px] font-semibold leading-none", TONE_TINT.red)} title={`${quarantine.title}: carência até ${quarantine.untilDay ? fmtDay(quarantine.untilDay) : ""}`}>
                  <Ban className="h-2.5 w-2.5 shrink-0" aria-hidden />
                  <span className="truncate max-sm:hidden">Carência: não expedir</span>
                </span>
              )}
              {/* computador: um chip pequeno por item, com a cor do tipo */}
              <span className="hidden flex-col gap-0.5 sm:flex">
                {dayItems.slice(0, MAX).map((a) => {
                  const tone = KIND_TONE[a.kind];
                  const time = timeLabel(a);
                  const Icon = a.done ? Check : KIND_ICON[a.kind];
                  return (
                    <span
                      key={a.id}
                      className={cn("flex h-5 min-w-0 items-center gap-1 rounded px-1 text-[11px] font-medium leading-none", a.done ? "bg-muted/70 text-muted-foreground" : TONE_TINT[tone])}
                      title={`${time ? `${time} · ` : ""}${a.title} · ${a.siloLabel}${a.done ? " · feito" : ""}`}
                    >
                      <Icon className="h-3 w-3 shrink-0" aria-hidden />
                      <span className="truncate leading-tight">{a.title}</span>
                    </span>
                  );
                })}
                {extra > 0 && <span className="px-1 text-[11px] font-semibold leading-tight text-primary">mais {extra}</span>}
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
      {legend.length > 0 && (
        <ul aria-label="O que tem neste mês" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-primary/35 bg-primary/[0.03] px-3 py-2 text-xs">
          {legend.map(({ kind, n }) => {
            const Icon = KIND_ICON[kind];
            return (
              <li key={kind} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("grid h-5 w-5 place-items-center rounded", TONE_TINT[KIND_TONE[kind]])}>
                  <Icon className="h-3 w-3" />
                </span>
                {AGENDA_KIND_LABEL[kind]} <b className="font-semibold tabular-nums">{n}</b>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default MonthGrid;
