/** ajudas da tela de Estoque: formatação, filtros e planilha dos movimentos */
import type { Tone } from "@/components/app/Chip";
import type { Movement, MovementType } from "@/data/farm";
import { HOUR, siloName } from "@/data/siloData";
import { fmtDateTime } from "@/lib/dates";
import { MOVEMENT_LABEL } from "@/lib/stockStore";

/** toneladas sem casa decimal sobrando: 640 · 36,68 */
export const tons = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** porcentagem com uma casa: 0,4 % */
export const pct = (n: number) => `${n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

/** +37 · −36,68 */
export const signed = (n: number) => `${n < 0 ? "−" : "+"}${tons(Math.abs(n))}`;

export const MOVEMENT_TONE: Record<MovementType, Tone> = { entrada: "green", saida: "blue", ajuste: "slate" };

export type TypeFilter = "todos" | MovementType;
export const TYPE_FILTER_LABEL: Record<TypeFilter, string> = { todos: "Todos", entrada: "Entradas", saida: "Saídas", ajuste: "Ajustes" };

export type Period = "30" | "90" | "safra";
export const PERIOD_LABEL: Record<Period, string> = { "30": "Últimos 30 dias", "90": "Últimos 90 dias", safra: "Safra toda" };

/** a partir de quando o movimento entra no período */
export const periodStart = (period: Period, now: number) => (period === "safra" ? 0 : now - Number(period) * 24 * HOUR);

/** quebra acima disso merece um selo amarelo */
export const SHRINK_WARN_PCT = 0.8;

export function movementRows(movements: Movement[]) {
  const header = ["Data e hora", "Tipo", "Silo", "Toneladas", "Umidade (%)", "Impureza (%)", "Placa", "Ticket", "Carga", "Observação"];
  const rows = movements.map((m) => [fmtDateTime(m.at), MOVEMENT_LABEL[m.type], siloName(m.siloId), m.tons, m.moisture, m.impurity, m.plate, m.ticket, m.loadId, m.note]);
  return { header, rows };
}
