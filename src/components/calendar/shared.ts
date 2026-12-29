/** contas de calendário que o kit não tem: semana que começa na segunda, grade do mês, carência do expurgo */
import type { Tone } from "@/components/app/Chip";
import type { EventKind } from "@/data/farm";
import { addDays, dayKey, fmtDay, parseDay } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";

export const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

/** a segunda-feira da semana desse dia */
export function weekStart(key: string) {
  const d = parseDay(key);
  return addDays(key, -((d.getDay() + 6) % 7));
}

export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

/** 29/12 a 04/01 */
export const fmtWeekRange = (start: string) => `${fmtDay(start)} a ${fmtDay(addDays(start, 6))}`;

/** semanas completas (seg a dom) que cobrem o mês AAAA-MM */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const start = weekStart(first);
  const nextMonth = shiftMonth(month, 1);
  const days: string[] = [];
  for (let d = start; d < `${nextMonth}-01` || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}

export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return dayKey(new Date(y, m - 1 + n, 1)).slice(0, 7);
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** o item está nesse dia? Expurgo conta todos os dias da carência */
export const onDay = (a: AgendaItem, day: string) => a.day === day || (a.kind === "expurgo" && a.untilDay !== undefined && a.day < day && a.untilDay >= day);

/** dias de carência (depois do dia do expurgo) que caem nesse dia */
export const inQuarantine = (a: AgendaItem, day: string) => a.kind === "expurgo" && !a.done && a.untilDay !== undefined && a.day < day && a.untilDay >= day;

export const TONE_HEX: Record<Tone, string> = { green: "#0aac23", amber: "#fbb315", red: "#dc3c3d", blue: "#257de0", teal: "#0d9488", slate: "#64748b", gray: "#9ca3af" };

/** título que se escreve sozinho ao escolher o tipo e o silo */
export function defaultTitle(kind: EventKind, silo?: string) {
  const of = silo ? ` do ${silo}` : "";
  switch (kind) {
    case "vistoria":
      return silo ? `Vistoria${of}` : "Vistoria semanal";
    case "expurgo":
      return `Expurgo${of}`;
    case "manutencao":
      return `Manutenção${of}`;
    case "aeracao":
      return `Aeração${of}`;
    case "amostragem":
      return `Amostragem de umidade${of}`;
    default:
      return "";
  }
}

/** "manhã"/"tarde" das cargas e "07:30" dos eventos, lado a lado */
export const timeLabel = (a: AgendaItem) => (a.time ? cap(a.time) : undefined);

export const sortItems = (a: AgendaItem, b: AgendaItem) => a.day.localeCompare(b.day) || Number(Boolean(b.time)) - Number(Boolean(a.time)) || (a.time ?? "").localeCompare(b.time ?? "");
