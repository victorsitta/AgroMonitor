/**
 * Avisos que já passaram, com o que foi feito. Com o banco ligado moram em `farm_state`, como o resto:
 * fazenda nova começa sem nenhum. Resolver um aviso guarda uma cópia aqui, para o histórico não sumir
 * quando o sensor volta ao normal.
 */
import { seedPastAlerts, type PastAlert } from "@/data/farm";
import { createStore } from "./store";

export const pastAlertStore = createStore<PastAlert[]>("past-alerts", seedPastAlerts);

export const usePastAlerts = pastAlertStore.use;

const MAX = 200;

export function addPastAlert(alert: PastAlert) {
  pastAlertStore.set((list) => [alert, ...list.filter((p) => p.key !== alert.key || p.openedAt !== alert.openedAt)].slice(0, MAX));
}

export function removePastAlert(key: string, resolvedAt: number) {
  pastAlertStore.set((list) => list.filter((p) => p.key !== key || p.resolvedAt !== resolvedAt));
}
