/** datas por dia, no formato AAAA-MM-DD, no fuso do navegador */

const pad = (n: number) => String(n).padStart(2, "0");

export const dayKey = (d: Date | number = Date.now()) => {
  const date = new Date(d);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const parseDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key: string, days: number) => {
  const d = parseDay(key);
  d.setDate(d.getDate() + days);
  return dayKey(d);
};

export const todayKey = () => dayKey();

export const daysBetween = (from: string, to: string) => Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000);

/** 29/12 */
export const fmtDay = (key: string) => parseDay(key).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** ter., 29/12 */
export const fmtDayShort = (key: string) => parseDay(key).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

/** terça-feira, 29 de dezembro */
export const fmtDayLong = (key: string) => parseDay(key).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

/** Hoje · Amanhã · Ontem · ter., 29/12 */
export function relativeDay(key: string, today = todayKey()) {
  const diff = daysBetween(today, key);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff === -1) return "Ontem";
  return fmtDayShort(key);
}

export const fmtDateTime = (at: number) =>
  new Date(at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export const fmtTime = (at: number) => new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export const monthKey = (key: string) => key.slice(0, 7);

/** dezembro de 2026 */
export const fmtMonth = (key: string) => parseDay(`${key.slice(0, 7)}-01`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
