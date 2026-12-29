/** o que as peças da Expedição têm em comum: cores de situação, formatos e o próximo passo de uma carga */
import { CheckCircle2, LogIn, PackageOpen, Truck, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/app/Chip";
import type { Driver, Load, LoadStatus } from "@/data/farm";
import { silos } from "@/data/siloData";
import { parseDay } from "@/lib/dates";

export const STATUS_TONE: Record<LoadStatus, Tone> = {
  planejada: "slate",
  aguardando: "blue",
  carregando: "amber",
  saiu: "teal",
  entregue: "green",
  cancelada: "gray",
};

/** o botão principal de cada carga: o que acontece quando se aperta */
export const NEXT_STEP: Partial<Record<LoadStatus, { status: LoadStatus; label: string; icon: LucideIcon }>> = {
  planejada: { status: "aguardando", label: "Chegou", icon: LogIn },
  aguardando: { status: "carregando", label: "Carregar", icon: PackageOpen },
  carregando: { status: "saiu", label: "Saiu", icon: Truck },
  saiu: { status: "entregue", label: "Entregue", icon: CheckCircle2 },
};

export const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** 29/12/2026 */
export const fmtDayYear = (key: string) => parseDay(key).toLocaleDateString("pt-BR");

export const phoneDigits = (phone: string) => phone.replace(/\D/g, "");

/** selo da CNH: amarelo quando falta menos de 30 dias, vermelho vencida */
export const cnhTone = (daysLeft: number): Tone | undefined => (daysLeft < 0 ? "red" : daysLeft < 30 ? "amber" : undefined);

export const cnhText = (daysLeft: number) => (daysLeft < 0 ? `vencida há ${-daysLeft} ${daysLeft === -1 ? "dia" : "dias"}` : daysLeft === 0 ? "vence hoje" : `vence em ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`);

export const vehicleLabel = (d: Driver) => `${d.vehicle.type} ${d.vehicle.plate}`;

export const SILO_ITEMS = silos.map((s) => ({ value: s.id, label: `${s.name} · ${s.grain}`, grain: s.grain }));

/** dia desc; dentro do dia, tarde antes da manhã (o mais recente em cima) */
export const byDayDesc = (a: Load, b: Load) => b.day.localeCompare(a.day) || (a.period === b.period ? 0 : a.period === "tarde" ? -1 : 1);

/** dia asc; dentro do dia, manhã antes da tarde */
export const byDayAsc = (a: Load, b: Load) => a.day.localeCompare(b.day) || (a.period === b.period ? 0 : a.period === "manha" ? -1 : 1);

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** texto âmbar legível nos dois temas, para avisos em linha */
export const AMBER_TEXT = "text-[#6b4a00] dark:text-[#fcd270]";
/** texto vermelho legível nos dois temas */
export const RED_TEXT = "text-[#a01f20] dark:text-[#f28b8b]";
