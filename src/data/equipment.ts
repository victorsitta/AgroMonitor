/** equipamento instalado na fazenda: dados de EXEMPLO */
import { LAST_AGE_MIN, silos, subscribeSilos, type Silo } from "./siloData";

export interface Gateway {
  id: string;
  model: string;
  firmware: string;
  network: "4G" | "Wi-Fi" | "Rádio";
  carrier?: string;
  /** força do sinal em dBm (mais perto de zero é melhor) */
  signalDbm: number;
  /** bateria de reserva, em % */
  backupBattery: number;
  power: "Rede elétrica" | "Solar";
  /** minutos entre envios */
  intervalMin: number;
  installedAt: string;
}

export interface Node {
  id: string;
  siloId: string;
  /** bateria do módulo do silo, em % */
  battery: number;
  signalDbm: number;
  /** minutos desde o último contato */
  lastSeenMin: number;
  cables: number;
  /** sensores de temperatura nos cabos */
  sensors: number;
  /** sensores de umidade do grão (um por cabo, no meio da altura) */
  moistureSensors: number;
  /** sensores de CO₂ (um por cabo, junto do de umidade) */
  co2Sensors: number;
  installedAt: string;
}

export const gateway: Gateway = {
  id: "CT-0142",
  model: "Central AgroMonitor C2",
  firmware: "1.4.2",
  network: "4G",
  carrier: "operadora local",
  signalDbm: -71,
  backupBattery: 82,
  power: "Rede elétrica",
  intervalMin: 60,
  installedAt: "2026-03-14",
};

const nodeFor = (s: Silo, i: number): Node => ({
  id: `N-${String(21 + i).padStart(3, "0")}`,
  siloId: s.id,
  battery: [96, 91, 34, 88, 93, 79][i] ?? 90,
  signalDbm: [-62, -70, -84, -66, -73, -68][i] ?? -68,
  lastSeenMin: LAST_AGE_MIN,
  cables: s.cables.length,
  sensors: s.cables.reduce((n, c) => n + c.points.length, 0),
  moistureSensors: s.cables.length,
  co2Sensors: s.cables.length,
  // silo criado pelo produtor: a instalação ainda vai acontecer
  installedAt: s.custom ? "a instalar" : "2026-03-14",
});

/** um módulo por silo; acompanha silos criados ou removidos */
export const nodes: Node[] = silos.map(nodeFor);
subscribeSilos(() => nodes.splice(0, nodes.length, ...silos.map(nodeFor)));

export const signalLabel = (dbm: number) => (dbm >= -70 ? "Bom" : dbm >= -85 ? "Médio" : "Fraco");

export const batteryLabel = (pct: number) => (pct >= 50 ? "Boa" : pct >= 20 ? "Baixa" : "Trocar");

/** o módulo que atende um silo */
export const nodeOfSilo = (siloId: string) => nodes.find((n) => n.siloId === siloId);
