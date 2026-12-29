/**
 * Avisos com estado: os que as regras geram agora (abertos, vistos, em tratamento, resolvidos)
 * mais os antigos já resolvidos. Um aviso = um problema, não um sensor.
 */
import { useMemo } from "react";
import type { PastAlert } from "@/data/farm";
import { pastAlertStore, usePastAlerts } from "./pastAlerts";
import { actionsFor, NEVER_AGE_MIN, type Action } from "./siloRules";
import { useSiloItems, type Care, type CareStatus, type SiloItem } from "./siloStore";

export type AlertStatus = "aberto" | CareStatus;

export interface AlertItem extends Action {
  key: string;
  item: SiloItem;
  status: AlertStatus;
  care?: Care;
  /** quando o sistema abriu (estimado pela subida nos exemplos) */
  openedAt: number;
  /** o problema ainda está acontecendo agora */
  active: boolean;
  past?: PastAlert;
}

export const alertKey = (siloId: string, pointId?: string) => `${siloId}/${pointId ?? "geral"}`;

const RANK: Record<AlertStatus, number> = { aberto: 0, visto: 1, cuidando: 2, resolvido: 3 };

export function buildAlerts(items: SiloItem[], now: number, past: PastAlert[] = pastAlertStore.get()): AlertItem[] {
  const live = items.flatMap((item) =>
    actionsFor(item.evaluation, item.settings.state).map((a): AlertItem => {
      const key = alertKey(item.silo.id, a.pointId);
      const care = item.settings.care[key];
      const point = item.evaluation.points.find((p) => p.id === a.pointId);
      // sem registro de abertura: estima pelo tempo sem sinal ou pela subida da semana
      const openedAt = point?.kind === "mudo" ? (point.ageMin > NEVER_AGE_MIN ? now : now - point.ageMin * 60_000) : now - 5 * 24 * 3_600_000;
      return { ...a, key, item, status: care?.status ?? "aberto", care, openedAt, active: true };
    }),
  );
  const old = past
    .filter((p) => !live.some((l) => l.key === p.key))
    .flatMap((p): AlertItem[] => {
      const item = items.find((i) => i.silo.id === p.siloId);
      if (!item) return [];
      return [{ key: p.key, item, title: p.title, detail: p.detail, steps: [], level: p.level, pointId: p.pointId, status: "resolvido", care: { status: "resolvido", at: p.resolvedAt, note: p.note }, openedAt: p.openedAt, active: false, past: p }];
    });
  return [...live, ...old].sort(
    (a, b) => RANK[a.status] - RANK[b.status] || Number(b.level === "critico") - Number(a.level === "critico") || b.openedAt - a.openedAt,
  );
}

export const isPending = (a: AlertItem) => a.status !== "resolvido";

export function useAlerts(now: number) {
  const items = useSiloItems(now);
  const past = usePastAlerts();
  return useMemo(() => buildAlerts(items, now, past), [items, now, past]);
}
