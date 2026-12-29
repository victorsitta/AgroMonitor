/** estoque: lotes e movimentos (entrada, saída, ajuste). Toda saída ou entrada mexe no nível do silo. */
import { seedStock, type Movement, type Stock } from "@/data/farm";
import { siloName, silos, subscribeSilos } from "@/data/siloData";
import { log } from "./journal";
import { moveTons, tonsAt, type SiloItem } from "./siloStore";
import { createStore, uid } from "./store";

export const stockStore = createStore<Stock>("stock", seedStock);

export const useStock = stockStore.use;

export const MOVEMENT_LABEL: Record<Movement["type"], string> = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" };

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function addMovement(m: Omit<Movement, "id" | "at"> & { at?: number }, by?: string) {
  const movement: Movement = { ...m, id: m.type === "entrada" ? `E-${uid().slice(0, 4).toUpperCase()}` : m.type === "saida" ? `S-${uid().slice(0, 4).toUpperCase()}` : `A-${uid().slice(0, 4).toUpperCase()}`, at: m.at ?? Date.now() };
  stockStore.set((s) => ({ ...s, movements: [movement, ...s.movements] }));
  moveTons(m.siloId, m.type === "saida" ? -m.tons : m.tons);
  const verb = m.type === "entrada" ? "Entrada de" : m.type === "saida" ? "Saída de" : "Ajuste de";
  log({ siloId: m.siloId, kind: "estoque", text: `${verb} ${fmtT(m.tons)} t${m.note ? `: ${m.note}` : ""}`, by });
  return movement;
}

export interface SiloStock {
  item: SiloItem;
  tons: number;
  inT: number;
  outT: number;
  adjustT: number;
  /** o que deveria ter pelos movimentos */
  expectedT: number;
  /** diferença entre o esperado e o nível informado: quebra técnica estimada */
  shrinkT: number;
  shrinkPct: number;
  lastMovementAt?: number;
}

export function stockBySilo(items: SiloItem[], movements: Movement[]): SiloStock[] {
  return items.map((item) => {
    const own = movements.filter((m) => m.siloId === item.silo.id);
    const sum = (type: Movement["type"]) => own.filter((m) => m.type === type).reduce((s, m) => s + m.tons, 0);
    const inT = sum("entrada");
    const outT = sum("saida");
    const adjustT = sum("ajuste");
    const tons = tonsAt(item.silo, item.settings);
    const expectedT = inT - outT + adjustT;
    const shrinkT = Math.round((expectedT - tons) * 10) / 10;
    return { item, tons, inT, outT, adjustT, expectedT, shrinkT, shrinkPct: expectedT > 0 ? (shrinkT / expectedT) * 100 : 0, lastMovementAt: own[0]?.at };
  });
}

/** toneladas por grão, somando os silos */
export function stockByGrain(items: SiloItem[]) {
  const grains = new Map<string, { grain: string; tons: number; capacityT: number; silos: string[] }>();
  items.forEach((i) => {
    const g = grains.get(i.silo.grain) ?? { grain: i.silo.grain, tons: 0, capacityT: 0, silos: [] };
    g.tons += tonsAt(i.silo, i.settings);
    g.capacityT += i.silo.capacityT;
    g.silos.push(i.silo.name);
    grains.set(i.silo.grain, g);
  });
  return [...grains.values()].sort((a, b) => b.tons - a.tons);
}

export const movementSiloName = (m: Movement) => siloName(m.siloId);

const siloOption = (s: { id: string; name: string; grain: string }) => ({ value: s.id, label: `${s.name} · ${s.grain}` });

/** opções de silo para selects; acompanha silos criados ou editados */
export const SILO_OPTIONS = silos.map(siloOption);
subscribeSilos(() => SILO_OPTIONS.splice(0, SILO_OPTIONS.length, ...silos.map(siloOption)));
