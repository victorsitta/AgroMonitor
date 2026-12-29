/**
 * Estado, nível, aeração e avisos assumidos de cada silo, iguais em todas as telas.
 * Fica no navegador (ver store.ts); o banco entra aqui depois.
 */
import { useMemo, useSyncExternalStore } from "react";
import type { GrainLimits } from "@/data/grains";
import { buildSilo, pointReading, SEED_SILO_IDS, setSilos, silos, silosVersion, STATE_LABEL, subscribeSilos, type Silo, type SiloSpec, type SiloState } from "@/data/siloData";
import { evaluateSilo, LIMITS, situationOf, SITUATION_RANK, type Evaluation, type Situation } from "@/lib/siloRules";
import { log } from "./journal";
import { settingsStore, useSettings } from "./settingsStore";
import { createStore } from "./store";

export type CareStatus = "visto" | "cuidando" | "resolvido";

export interface Care {
  status: CareStatus;
  at: number;
  note?: string;
}

export interface SiloSettings {
  state: SiloState;
  /** altura do grão, em metros */
  level: number;
  aerating: boolean;
  /** avisos vistos, assumidos ou resolvidos, pela chave do aviso */
  care: Record<string, Care>;
}

type AllSettings = Record<string, SiloSettings>;

/** no exemplo, o sensor mudo do Silo C já tem quem cuide */
const SEED_CARE: Record<string, () => Record<string, Care>> = {
  "silo-c": () => ({ "silo-c/silo-c-c1-p2": { status: "cuidando", at: Date.now() - 22 * 3_600_000, note: "Técnico marcado para trocar o conector" } }),
};

const seed = (): AllSettings => Object.fromEntries(silos.map((s) => [s.id, { state: s.state, level: s.level, aerating: false, care: SEED_CARE[s.id]?.() ?? {} }]));

export const siloStore = createStore<AllSettings>("silos", seed);

export const useSiloSettings = siloStore.use;

/* ---------- a lista de silos: os de exemplo, com as medidas que o produtor mudar, e os que ele criar ---------- */

export interface SiloInput {
  name: string;
  grain: string;
  capacityT: number;
  height: number;
  diameter: number;
  cables: 1 | 3 | 5;
  level?: number;
  state?: SiloState;
}

type SpecRecord = Record<string, SiloSpec & { order: number }>;

const SEED_SPECS: Record<string, SiloSpec> = Object.fromEntries(
  silos.map((s) => [s.id, { name: s.name, grain: s.grain, capacityT: s.capacityT, height: s.height, diameter: s.diameter, level: s.level, cables: s.cables.length }]),
);

/** só o que difere do exemplo: silos criados e medidas editadas */
export const specStore = createStore<SpecRecord>("silo-specs", () => ({}));

function applySpecs(specs: SpecRecord) {
  const base = SEED_SILO_IDS.map((id) => buildSilo(id, { ...SEED_SPECS[id], ...(specs[id] ?? {}), custom: false }));
  const extra = Object.entries(specs)
    .filter(([id]) => !SEED_SPECS[id])
    .sort((a, b) => a[1].order - b[1].order)
    .map(([id, spec]) => buildSilo(id, { ...spec, custom: true }));
  setSilos([...base, ...extra]);
}
applySpecs(specStore.get());

/** a lista de silos, reativa: a tela recebe a lista nova quando um silo é criado, editado ou removido */
export function useSilos(): Silo[] {
  const version = useSyncExternalStore(subscribeSilos, silosVersion, silosVersion);
  return useMemo(() => [...silos], [version]);
}

export const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function addSilo(input: SiloInput): Silo {
  let id = `silo-${slug(input.name) || "novo"}`;
  while (silos.some((s) => s.id === id) || specStore.get()[id]) id += "-2";
  const level = Math.min(input.level ?? 0, input.height);
  // com grão dentro o silo não está vazio, e sem grão não há o que armazenar
  const state: SiloState = level > 0 ? (input.state && input.state !== "vazio" ? input.state : "armazenando") : "vazio";
  const order = Date.now();
  specStore.set((all) => ({ ...all, [id]: { ...input, level, state, order } }));
  siloStore.set((all) => ({ ...all, [id]: { state, level, aerating: false, care: {} } }));
  applySpecs(specStore.get());
  log({ siloId: id, kind: "estado", text: `Silo criado: ${input.name}, ${input.grain}, ${input.capacityT.toLocaleString("pt-BR")} t` });
  return silos.find((s) => s.id === id)!;
}

/** medidas e grão; cabos não mudam (é instalação) */
export function editSilo(id: string, patch: Partial<Omit<SiloInput, "cables">>) {
  const current = silos.find((s) => s.id === id);
  if (!current) return;
  const prev = specStore.get()[id];
  const base = prev ?? { ...SEED_SPECS[id], order: 0 };
  const next = { ...base, ...patch };
  if (next.level !== undefined) next.level = Math.min(next.level, next.height);
  specStore.set((all) => ({ ...all, [id]: next }));
  if (patch.level !== undefined || patch.state !== undefined) {
    updateSilo(id, { ...(patch.level !== undefined ? { level: Math.min(patch.level, next.height) } : {}), ...(patch.state ? { state: patch.state } : {}) }, { silent: true });
  }
  applySpecs(specStore.get());
  log({ siloId: id, kind: "estado", text: `Dados do silo atualizados: ${next.name}, ${next.grain}, ${next.capacityT.toLocaleString("pt-BR")} t` });
}

/** só silos criados pelo produtor podem ser removidos */
export function removeSilo(id: string) {
  const silo = silos.find((s) => s.id === id);
  if (!silo?.custom) return false;
  specStore.set((all) => {
    const next = { ...all };
    delete next[id];
    return next;
  });
  siloStore.set((all) => {
    const next = { ...all };
    delete next[id];
    return next;
  });
  applySpecs(specStore.get());
  log({ kind: "estado", text: `Silo removido: ${silo.name}` });
  return true;
}

const fmt1 = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export const tonsAt = (silo: Silo, { level, state }: Pick<SiloSettings, "level" | "state">) =>
  state === "vazio" ? 0 : Math.round((silo.capacityT * Math.min(level, silo.height)) / silo.height);

export const levelFor = (silo: Silo, tons: number) => Math.min(silo.height, Math.max(0, Math.round((tons / silo.capacityT) * silo.height * 10) / 10));

export function updateSilo(id: string, patch: Partial<SiloSettings>, options: { silent?: boolean; by?: string } = {}) {
  const silo = silos.find((s) => s.id === id);
  const prev = siloStore.get()[id];
  if (!silo || !prev) return;
  const next = { ...prev, ...patch };
  // ar ligado durante o expurgo espalha o gás
  if (next.state === "expurgo") next.aerating = false;
  siloStore.set((all) => ({ ...all, [id]: next }));
  if (options.silent) return;
  const by = options.by;
  if (next.state !== prev.state) log({ siloId: id, kind: "estado", text: `Estado: ${STATE_LABEL[next.state].toLowerCase()}`, by });
  if (next.level !== prev.level) log({ siloId: id, kind: "nivel", text: `Nível ajustado para ${fmt1(next.level)} m (${tonsAt(silo, next)} t)`, by });
  if (next.aerating !== prev.aerating) log({ siloId: id, kind: "aeracao", text: next.aerating ? "Aeração ligada" : "Aeração desligada", by });
}

/** soma ou tira toneladas e recalcula o nível; o estado acompanha (vazio ↔ armazenando) */
export function moveTons(id: string, deltaT: number) {
  const silo = silos.find((s) => s.id === id);
  const current = siloStore.get()[id];
  if (!silo || !current) return;
  const tons = Math.max(0, tonsAt(silo, current) + deltaT);
  const state: SiloState = tons <= 0 ? "vazio" : current.state === "vazio" ? "armazenando" : current.state;
  updateSilo(id, { level: levelFor(silo, tons), state }, { silent: true });
}

export const CARE_LABEL: Record<CareStatus, string> = { visto: "Visto", cuidando: "Em tratamento", resolvido: "Resolvido" };

export function setCare(id: string, key: string, status?: CareStatus, note?: string) {
  const prev = siloStore.get()[id];
  if (!prev) return;
  const care = { ...prev.care };
  if (status) care[key] = { status, at: Date.now(), note };
  else delete care[key];
  siloStore.set((all) => ({ ...all, [id]: { ...prev, care } }));
  const text = !status ? "Aviso reaberto" : status === "resolvido" ? `Aviso resolvido${note ? `: ${note}` : ""}` : status === "cuidando" ? "Assumiu o aviso" : "Viu o aviso";
  log({ siloId: id, kind: "alerta", text });
}

export const limitsFor = (grain: string): GrainLimits => settingsStore.get().limits[grain] ?? LIMITS;

/** a situação de um silo agora, calculada sempre do mesmo jeito */
export function evaluateNow(silo: Silo, { level, state }: Pick<SiloSettings, "level" | "state">, now: number, limits: GrainLimits = limitsFor(silo.grain)): Evaluation {
  return evaluateSilo(
    silo,
    level,
    state,
    (c, p) => {
      const current = pointReading(now, silo, c, p);
      return {
        value: current.value,
        value24h: pointReading(now, silo, c, p, 24).value,
        value7d: pointReading(now, silo, c, p, 7 * 24).value,
        ageMin: (now - current.at) / 60_000,
      };
    },
    limits,
  );
}

export interface SiloItem {
  silo: Silo;
  settings: SiloSettings;
  evaluation: Evaluation;
  situation: Situation;
}

/** todos os silos avaliados, do mais urgente para o menos */
export function buildItems(now: number, settings: AllSettings = siloStore.get(), limits: Record<string, GrainLimits> = settingsStore.get().limits): SiloItem[] {
  return silos
    .map((silo): SiloItem => {
      const own: SiloSettings = settings[silo.id] ?? { state: silo.state, level: silo.level, aerating: false, care: {} };
      const evaluation = evaluateNow(silo, own, now, limits[silo.grain] ?? LIMITS);
      return { silo, settings: own, evaluation, situation: situationOf(evaluation, own.state) };
    })
    .sort((a, b) => SITUATION_RANK[a.situation] - SITUATION_RANK[b.situation]);
}

export function useSiloItems(now: number) {
  const settings = useSiloSettings();
  const { limits } = useSettings();
  // silos criados/removidos e leituras reais chegando mudam a versão da lista
  const version = useSyncExternalStore(subscribeSilos, silosVersion);
  return useMemo(() => buildItems(now, settings, limits), [now, settings, limits, version]);
}
