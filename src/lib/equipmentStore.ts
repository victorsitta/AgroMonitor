/**
 * O que o produtor registra sobre o equipamento: calibração do sensor de CO₂ de cada módulo.
 * O ajuste (offset) entra nas leituras de CO₂ do silo e fica no diário.
 */
import { nodes } from "@/data/equipment";
import { HOUR, setCo2Offset, siloName } from "@/data/siloData";
import { log } from "./journal";
import { createStore } from "./store";

/** CO₂ do ar livre: a referência para calibrar */
export const FRESH_AIR_PPM = 420;

/** depois disso a calibração está vencida */
export const CALIBRATION_MAX_DAYS = 180;

/** quantos minutos ao ar livre antes de ler o valor */
export const CALIBRATION_WAIT_MIN = 10;

export interface Co2Calibration {
  /** o que o sensor marcava ao ar livre */
  rawPpm: number;
  /** quanto somar à leitura para dar 420 ppm ao ar livre */
  offset: number;
  at: number;
  by: string;
}

export interface EquipmentState {
  /** por módulo (nó) */
  co2: Record<string, Co2Calibration>;
}

/** de exemplo: a maioria calibrada na instalação ou depois; o módulo do Silo C está vencido */
const seed = (): EquipmentState => {
  const now = Date.now();
  const daysAgo: Record<string, number> = { "silo-a": 40, "silo-b": 40, "silo-c": 215, "silo-d": 12, "silo-e": 95, "silo-f": 40 };
  const co2: Record<string, Co2Calibration> = {};
  nodes.forEach((n) => {
    const days = daysAgo[n.siloId];
    if (days === undefined) return;
    const raw = 420 + [-6, 4, 11, -3, 7, 2][Number(n.id.slice(-1)) % 6];
    co2[n.id] = { rawPpm: raw, offset: FRESH_AIR_PPM - raw, at: now - days * 24 * HOUR, by: "Equipe de instalação" };
  });
  return { co2 };
};

export const equipmentStore = createStore<EquipmentState>("equipment", seed);

export const useEquipment = equipmentStore.use;

/** aplica os ajustes salvos nas leituras de exemplo do silo */
function pushOffsets() {
  const { co2 } = equipmentStore.get();
  nodes.forEach((n) => setCo2Offset(n.siloId, co2[n.id]?.offset ?? 0));
}
pushOffsets();

export const co2Calibration = (nodeId: string) => equipmentStore.get().co2[nodeId];

export const calibrationAgeDays = (c: Co2Calibration | undefined, now = Date.now()) => (c ? Math.floor((now - c.at) / (24 * HOUR)) : undefined);

export const calibrationOverdue = (c: Co2Calibration | undefined, now = Date.now()) => {
  const days = calibrationAgeDays(c, now);
  return days === undefined || days > CALIBRATION_MAX_DAYS;
};

/** grava a calibração: o sensor ao ar livre marcou `rawPpm`; passa a marcar 420 ppm */
export function calibrateCo2(nodeId: string, rawPpm: number, by?: string) {
  const node = nodes.find((n) => n.id === nodeId);
  const at = Date.now();
  const entry: Co2Calibration = { rawPpm, offset: FRESH_AIR_PPM - rawPpm, at, by: by ?? "Você" };
  equipmentStore.set((s) => ({ ...s, co2: { ...s.co2, [nodeId]: entry } }));
  pushOffsets();
  log({
    siloId: node?.siloId,
    kind: "equipamento",
    text: `Sensor de CO₂ do módulo ${nodeId}${node ? ` (${siloName(node.siloId)})` : ""} calibrado: marcava ${rawPpm} ppm ao ar livre, ajustado para ${FRESH_AIR_PPM} ppm (${entry.offset > 0 ? "+" : ""}${entry.offset} ppm)`,
    by,
  });
  return entry;
}
