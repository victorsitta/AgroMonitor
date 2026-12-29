/** contas da tela de Relatórios: meses, amostras de temperatura, aeração e avisos por período */
import type { JournalEntry } from "@/data/farm";
import { HISTORY_HOURS, HOUR, measuredReading, type Silo } from "@/data/siloData";
import { dayKey, parseDay } from "@/lib/dates";
import type { AlertItem } from "@/lib/alerts";
import { aerationRuns } from "@/lib/journal";
import type { SiloItem } from "@/lib/siloStore";

export interface Range {
  start: number;
  /** fim do período, nunca depois de agora */
  end: number;
}

const MONTH_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** dez/26 */
export const monthShort = (key: string) => `${MONTH_SHORT[Number(key.slice(5, 7)) - 1]}/${key.slice(2, 4)}`;

/** chaves AAAA-MM dos últimos `n` meses, do mais antigo ao atual */
export function lastMonths(now: number, n = 3) {
  const d = new Date(now);
  return Array.from({ length: n }, (_, i) => dayKey(new Date(d.getFullYear(), d.getMonth() - (n - 1 - i), 1)).slice(0, 7));
}

export function monthRange(key: string, now: number): Range {
  const first = parseDay(`${key}-01`);
  const start = first.getTime();
  const next = new Date(first.getFullYear(), first.getMonth() + 1, 1).getTime();
  return { start, end: Math.min(next, now) };
}

export const inRange = (at: number, r: Range) => at >= r.start && at < r.end;

/** o histórico de exemplo só vai até 90 dias atrás */
export const oldestAt = (now: number) => now - HISTORY_HOURS * HOUR;

/** sensores que estão dentro do grão: só eles dizem a temperatura do produto */
export function grainPoints({ silo, settings }: SiloItem): [number, number][] {
  if (settings.state === "vazio") return [];
  return silo.cables.flatMap((cable, c) => cable.points.flatMap((p, i): [number, number][] => (p.height <= settings.level ? [[c, i]] : [])));
}

/** temperatura mais alta do silo num instante passado; sem dado fora do histórico */
export function siloMaxAt(now: number, item: SiloItem, at: number) {
  if (at > now || at < oldestAt(now)) return undefined;
  const points = grainPoints(item);
  if (!points.length) return undefined;
  const hoursAgo = (now - at) / HOUR;
  const values = points.flatMap(([c, p]) => measuredReading(now, item.silo, c, p, hoursAgo) ?? []);
  return values.length ? Math.max(...values.map((r) => r.value)) : undefined;
}

/** média e máxima do silo no período: uma amostra por dia e, se o período chega até agora, a leitura de agora */
export function siloTemps(now: number, item: SiloItem, range: Range) {
  const points = grainPoints(item);
  const values: number[] = [];
  let max = -Infinity;
  const times: number[] = [];
  for (let at = range.start; at < Math.min(range.end, now); at += 24 * HOUR) times.push(at);
  if (now >= range.start && now <= range.end) times.push(now);
  for (const at of times) {
    if (at > now || at < oldestAt(now)) continue;
    const hoursAgo = (now - at) / HOUR;
    points.forEach(([c, p]) => {
      const v = measuredReading(now, item.silo, c, p, hoursAgo)?.value;
      if (v === undefined) return;
      values.push(v);
      if (v > max) max = v;
    });
  }
  if (!values.length) return undefined;
  return { avg: values.reduce((s, v) => s + v, 0) / values.length, max };
}

/** horas de aeração dentro do período */
export function aerationHours(now: number, siloId: string, journal: JournalEntry[], range: Range) {
  return aerationRuns(now, siloId, journal).reduce((sum, a) => sum + Math.max(0, Math.min(a.to, range.end) - Math.max(a.from, range.start)) / HOUR, 0);
}

/** avisos que abriram no período, os de agora e os já resolvidos: cada problema conta uma vez */
export function alertCount(alerts: AlertItem[], range: Range, siloId?: string) {
  return alerts.filter((a) => (siloId === undefined || a.item.silo.id === siloId) && inRange(a.openedAt, range)).length;
}

/** máxima semanal dos últimos `weeks` semanas, uma amostra por dia */
export function weeklyMax(now: number, item: SiloItem, weeks = 13) {
  const out: { at: number; value: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = now - w * 7 * 24 * HOUR;
    let max = -Infinity;
    for (let d = 6; d >= 0; d--) {
      const v = siloMaxAt(now, item, end - d * 24 * HOUR);
      if (v !== undefined && v > max) max = v;
    }
    if (max > -Infinity) out.push({ at: end, value: Math.round(max * 10) / 10 });
  }
  return out;
}

/** as últimas `n` segundas-feiras às 7 h, da mais antiga à mais recente */
export function mondaysAt7(now: number, n = 12) {
  const d = new Date(now);
  d.setHours(7, 0, 0, 0);
  // volta até a segunda-feira mais recente que já passou das 7 h
  while (d.getDay() !== 1 || d.getTime() > now) d.setDate(d.getDate() - 1);
  return Array.from({ length: n }, (_, i) => {
    const m = new Date(d);
    m.setDate(d.getDate() - (n - 1 - i) * 7);
    return m.getTime();
  });
}

export const temp = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const tons = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
export const hours = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
