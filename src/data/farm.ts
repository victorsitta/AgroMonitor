/**
 * A fazenda de EXEMPLO: contatos, motoristas, contratos, cargas, estoque e agenda.
 * As datas são contadas a partir de hoje, para a demonstração nunca parecer velha.
 */
import { addDays, todayKey } from "@/lib/dates";
import type { GrainLimits } from "./grains";
import { GRAIN_NAMES } from "./grains";
import { HOUR, silos } from "./siloData";

// ---------- configurações ----------

export type Channel = "whatsapp" | "sms" | "ligacao" | "email";

export interface Contact {
  id: string;
  name: string;
  role: string;
  phone: string;
  channels: Channel[];
  /** quando pode ser avisado */
  hours: "sempre" | "dia";
}

export interface FarmInfo {
  name: string;
  city: string;
  state: string;
  /** coordenadas para a previsão do tempo (Open-Meteo); sem elas a previsão é de exemplo */
  lat?: number;
  lon?: number;
  /** nome do lugar que a busca devolveu ("Ribeirão Preto, SP") */
  place?: string;
}

/** limites de CO₂ no grão (ppm); a umidade segura vem de cada grão (data/grains) */
export interface GasLimits {
  co2Attention: number;
  co2Critical: number;
}

export const DEFAULT_GAS_LIMITS: GasLimits = { co2Attention: 1500, co2Critical: 3000 };

export interface Settings {
  farm: FarmInfo;
  contacts: Contact[];
  limits: Record<string, GrainLimits>;
  /** pode faltar em configurações salvas antes: use `gasLimitsOf(settings)` */
  gasLimits?: GasLimits;
  connection: { network: "4G" | "Wi-Fi" | "Rádio"; intervalMin: number; keepDays: number };
  notify: { dailySummary: boolean; dailyAt: string; attentionAtNight: boolean; sound: boolean };
}

export const seedSettings = (): Settings => ({
  farm: { name: "Fazenda Santa Luzia", city: "Ribeirão Preto", state: "SP" },
  gasLimits: { ...DEFAULT_GAS_LIMITS },
  contacts: [
    { id: "c1", name: "Você", role: "Dono", phone: "(00) 90000-0001", channels: ["whatsapp", "ligacao"], hours: "sempre" },
    { id: "c2", name: "Carlos Mendes", role: "Operador", phone: "(00) 90000-0002", channels: ["whatsapp", "sms"], hours: "sempre" },
    { id: "c3", name: "Helena Prado", role: "Agrônoma responsável", phone: "(00) 90000-0003", channels: ["whatsapp", "email"], hours: "dia" },
  ],
  limits: Object.fromEntries(GRAIN_NAMES.map((g) => [g, { attention: 25, critical: 35 }])),
  connection: { network: "4G", intervalMin: 60, keepDays: 30 },
  notify: { dailySummary: true, dailyAt: "07:00", attentionAtNight: false, sound: true },
});

// ---------- logística ----------

export type VehicleType = "Truck" | "Carreta" | "Bitrem" | "Rodotrem";

export interface Driver {
  id: string;
  name: string;
  phone: string;
  cnhUntil: string;
  vehicle: { plate: string; type: VehicleType; capacityT: number };
  tripsSeason: number;
  tonsSeason: number;
  /** horas de uma viagem completa (ida, descarga e volta) */
  cycleHours: number;
  /** até quando está fora (viagem, folga, oficina) */
  unavailableUntil?: string;
  note?: string;
}

export interface Contract {
  id: string;
  buyer: string;
  city: string;
  grain: string;
  totalT: number;
  deadline: string;
  /** onde descarrega, para a rota do motorista e o mapa da Expedição */
  lat?: number;
  lon?: number;
  place?: string;
}

export type LoadStatus = "planejada" | "aguardando" | "carregando" | "saiu" | "entregue" | "cancelada";

export interface Ticket {
  number: string;
  grossKg: number;
  tareKg: number;
  moisture: number;
  impurity: number;
}

export interface Load {
  id: string;
  day: string;
  period: "manha" | "tarde";
  siloId: string;
  contractId: string;
  driverId?: string;
  plannedT: number;
  status: LoadStatus;
  ticket?: Ticket;
  note?: string;
  updatedAt: number;
  /** código do link do motorista (/carga/:token); 10 letras e números sem 0/O/1/I */
  token: string;
}

export interface Logistics {
  drivers: Driver[];
  contracts: Contract[];
  loads: Load[];
}

export const seedLogistics = (): Logistics => {
  const T = todayKey();
  const now = Date.now();
  const drivers: Driver[] = [
    { id: "d1", name: "Marcos Lima", phone: "(00) 90000-0101", cnhUntil: addDays(T, 410), vehicle: { plate: "BRA2E19", type: "Bitrem", capacityT: 37 }, tripsSeason: 42, tonsSeason: 1480, cycleHours: 9 },
    { id: "d2", name: "Jair Souza", phone: "(00) 90000-0102", cnhUntil: addDays(T, 230), vehicle: { plate: "QXD7H44", type: "Carreta", capacityT: 30 }, tripsSeason: 35, tonsSeason: 1010, cycleHours: 8 },
    { id: "d3", name: "Edson Pereira", phone: "(00) 90000-0103", cnhUntil: addDays(T, 620), vehicle: { plate: "RTE4J21", type: "Rodotrem", capacityT: 48 }, tripsSeason: 28, tonsSeason: 1290, cycleHours: 11, unavailableUntil: T, note: "Em viagem longa, volta hoje à noite" },
    { id: "d4", name: "Ana Paula Ramos", phone: "(00) 90000-0104", cnhUntil: addDays(T, 150), vehicle: { plate: "LMN9K77", type: "Truck", capacityT: 14 }, tripsSeason: 58, tonsSeason: 760, cycleHours: 4 },
    { id: "d5", name: "Rogério Alves", phone: "(00) 90000-0105", cnhUntil: addDays(T, 18), vehicle: { plate: "PQR3S55", type: "Carreta", capacityT: 30 }, tripsSeason: 21, tonsSeason: 600, cycleHours: 8 },
  ];
  const contracts: Contract[] = [
    { id: "k1", buyer: "Cooperativa Vale Verde", city: "Uberaba, MG", grain: "Soja", totalT: 600, deadline: addDays(T, 12), lat: -19.7472, lon: -47.9381, place: "Uberaba, MG" },
    { id: "k2", buyer: "Cerealista Boa Safra", city: "Araraquara, SP", grain: "Milho", totalT: 400, deadline: addDays(T, 20), lat: -21.7946, lon: -48.1758, place: "Araraquara, SP" },
    { id: "k3", buyer: "Moinho São Jorge", city: "Franca, SP", grain: "Trigo", totalT: 300, deadline: addDays(T, 25), lat: -20.5386, lon: -47.4006, place: "Franca, SP" },
  ];
  const ticket = (number: string, grossKg: number, tareKg: number, moisture: number, impurity: number): Ticket => ({ number, grossKg, tareKg, moisture, impurity });
  const at = (daysAgo: number, hour: number) => now - daysAgo * 24 * HOUR + (hour - 12) * HOUR;
  const loads: Load[] = [
    { id: "C-1041", day: addDays(T, -6), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d1", plannedT: 37, status: "entregue", ticket: ticket("48211", 52340, 15420, 13.2, 1.1), token: "MLIMA1041X", updatedAt: at(6, 15) },
    { id: "C-1042", day: addDays(T, -6), period: "tarde", siloId: "silo-e", contractId: "k1", driverId: "d2", plannedT: 30, status: "entregue", ticket: ticket("48212", 44900, 14980, 13.1, 1.0), token: "JSOUZ1042X", updatedAt: at(6, 19) },
    { id: "C-1043", day: addDays(T, -4), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d3", plannedT: 48, status: "entregue", ticket: ticket("48230", 62110, 14300, 13.4, 1.2), token: "EPERE1043X", updatedAt: at(4, 16) },
    { id: "C-1044", day: addDays(T, -2), period: "manha", siloId: "silo-c", contractId: "k2", driverId: "d1", plannedT: 37, status: "entregue", ticket: ticket("48251", 52100, 15420, 13.9, 0.8), token: "MLIMA1044X", updatedAt: at(2, 14) },
    { id: "C-1045", day: addDays(T, -2), period: "tarde", siloId: "silo-e", contractId: "k1", driverId: "d4", plannedT: 14, status: "entregue", ticket: ticket("48252", 22780, 8900, 13.3, 1.0), token: "ARAMO1045X", updatedAt: at(2, 17) },
    { id: "C-1046", day: T, period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d1", plannedT: 37, status: "saiu", note: "Saiu às 06:40", token: "MLIMA1046X", updatedAt: at(0, 7) },
    { id: "C-1047", day: T, period: "tarde", siloId: "silo-c", contractId: "k2", driverId: "d2", plannedT: 30, status: "carregando", token: "JSOUZ1047X", updatedAt: at(0, 13) },
    { id: "C-1048", day: T, period: "tarde", siloId: "silo-e", contractId: "k1", driverId: "d5", plannedT: 30, status: "aguardando", token: "RALVE1048X", updatedAt: at(0, 11) },
    { id: "C-1049", day: addDays(T, 1), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d3", plannedT: 48, status: "planejada", token: "EPERE1049X", updatedAt: at(1, 9) },
    { id: "C-1050", day: addDays(T, 1), period: "tarde", siloId: "silo-c", contractId: "k2", driverId: "d4", plannedT: 14, status: "planejada", token: "ARAMO1050X", updatedAt: at(1, 9) },
    { id: "C-1051", day: addDays(T, 3), period: "manha", siloId: "silo-e", contractId: "k1", plannedT: 37, status: "planejada", note: "Falta definir o motorista", token: "SEMMT1051X", updatedAt: at(1, 9) },
    { id: "C-1052", day: addDays(T, 6), period: "manha", siloId: "silo-b", contractId: "k3", driverId: "d1", plannedT: 37, status: "planejada", token: "MLIMA1052X", updatedAt: at(1, 9) },
  ];
  return { drivers, contracts, loads };
};

export const netTons = (t: Ticket) => Math.round((t.grossKg - t.tareKg) / 10) / 100;

// ---------- estoque ----------

export interface Lot {
  siloId: string;
  label: string;
  season: string;
  origin: string;
  /** primeira entrada */
  entryDay: string;
  moistureIn: number;
  impurityIn: number;
}

export type MovementType = "entrada" | "saida" | "ajuste";

export interface Movement {
  id: string;
  at: number;
  type: MovementType;
  siloId: string;
  tons: number;
  moisture?: number;
  impurity?: number;
  plate?: string;
  ticket?: string;
  note?: string;
  loadId?: string;
}

export interface Stock {
  lots: Lot[];
  movements: Movement[];
}

/** divide um total em `n` cargas parecidas, com centavos redondos */
function spread(total: number, n: number, seedKey: number) {
  const parts: number[] = [];
  let left = total;
  for (let i = 0; i < n - 1; i++) {
    const wobble = 0.85 + ((seedKey * 7 + i * 13) % 10) / 33;
    const part = Math.round((total / n) * wobble * 10) / 10;
    parts.push(part);
    left -= part;
  }
  parts.push(Math.round(left * 10) / 10);
  return parts;
}

export const seedStock = (): Stock => {
  const T = todayKey();
  const now = Date.now();
  const { loads } = seedLogistics();
  // dias desde a colheita de cada grão
  const entry: Record<string, { daysAgo: number; trucks: number; moisture: number; impurity: number; origin: string }> = {
    "silo-a": { daysAgo: 95, trucks: 14, moisture: 13.8, impurity: 1.4, origin: "Talhões 7 e 8" },
    "silo-b": { daysAgo: 48, trucks: 24, moisture: 12.6, impurity: 1.1, origin: "Talhões 1 a 4" },
    "silo-c": { daysAgo: 150, trucks: 20, moisture: 14.2, impurity: 1.6, origin: "Talhões 5 e 6" },
    "silo-d": { daysAgo: 120, trucks: 9, moisture: 11.8, impurity: 0.9, origin: "Lavoura do morro" },
    "silo-e": { daysAgo: 280, trucks: 32, moisture: 13.5, impurity: 1.2, origin: "Talhões 9 a 14" },
    "silo-f": { daysAgo: 240, trucks: 12, moisture: 12.9, impurity: 1.3, origin: "Várzea" },
  };
  // só os silos de exemplo têm lote e entradas prontas; os criados pelo produtor começam do zero
  const seedSilos = silos.filter((s) => !s.custom);
  const lots: Lot[] = seedSilos.map((s) => ({
    siloId: s.id,
    label: `Lote ${s.name.slice(-1)}-01`,
    season: "2025/26",
    origin: entry[s.id].origin,
    entryDay: addDays(T, -entry[s.id].daysAgo),
    moistureIn: entry[s.id].moisture,
    impurityIn: entry[s.id].impurity,
  }));
  const movements: Movement[] = [];
  seedSilos.forEach((s, si) => {
    const e = entry[s.id];
    const tonsNow = Math.round((s.capacityT * s.level) / s.height);
    const out = loads.filter((l) => l.siloId === s.id && l.status === "entregue" && l.ticket).reduce((sum, l) => sum + netTons(l.ticket!), 0);
    // a quebra técnica fica entre 0,3 % e 0,6 %
    const shrink = Math.round(tonsNow * (0.003 + si * 0.0006) * 10) / 10;
    const parts = spread(tonsNow + out + shrink, e.trucks, si + 1);
    parts.forEach((tons, i) => {
      const daysAgo = e.daysAgo - Math.floor((i / e.trucks) * 9);
      movements.push({
        id: `E-${String(900 + si * 40 + i)}`,
        at: now - daysAgo * 24 * HOUR - (18 - (i % 9)) * HOUR,
        type: "entrada",
        siloId: s.id,
        tons,
        moisture: Math.round((e.moisture + Math.sin(i * 1.7) * 0.6) * 10) / 10,
        impurity: Math.round((e.impurity + Math.cos(i * 1.3) * 0.3) * 10) / 10,
        plate: ["BRA2E19", "QXD7H44", "LMN9K77", "PQR3S55"][i % 4],
        note: i === 0 ? "Primeira carga da colheita" : undefined,
      });
    });
  });
  loads
    .filter((l) => l.status === "entregue" && l.ticket)
    .forEach((l) => {
      movements.push({
        id: `S-${l.id.slice(2)}`,
        at: l.updatedAt,
        type: "saida",
        siloId: l.siloId,
        tons: netTons(l.ticket!),
        moisture: l.ticket!.moisture,
        impurity: l.ticket!.impurity,
        ticket: l.ticket!.number,
        loadId: l.id,
        note: `Carga ${l.id}`,
      });
    });
  movements.sort((a, b) => b.at - a.at);
  return { lots, movements };
};

// ---------- agenda ----------

export type EventKind = "vistoria" | "expurgo" | "manutencao" | "aeracao" | "amostragem" | "outro";

export interface CalEvent {
  id: string;
  day: string;
  time?: string;
  kind: EventKind;
  siloId?: string;
  title: string;
  note?: string;
  done?: boolean;
  /** fim da carência do expurgo: até esse dia não se expede nem se entra no silo */
  untilDay?: string;
}

export const seedEvents = (): CalEvent[] => {
  const T = todayKey();
  return [
    { id: "ev1", day: addDays(T, -7), time: "07:30", kind: "vistoria", title: "Vistoria semanal", note: "Sem cheiro, sem crosta, sem inseto na superfície", done: true },
    { id: "ev2", day: addDays(T, -20), kind: "expurgo", siloId: "silo-f", title: "Expurgo do Silo F", untilDay: addDays(T, -15), note: "Fosfina, 5 dias de carência", done: true },
    { id: "ev3", day: addDays(T, -3), time: "19:00", kind: "aeracao", siloId: "silo-a", title: "Aeração do Silo A", note: "8 h, ar de fora a 17 °C", done: true },
    { id: "ev4", day: T, time: "07:30", kind: "vistoria", title: "Vistoria semanal", note: "Todos os silos: cheiro, crosta, insetos" },
    { id: "ev5", day: addDays(T, 2), time: "08:00", kind: "amostragem", siloId: "silo-e", title: "Amostragem de umidade", note: "Antes das cargas da Vale Verde" },
    { id: "ev6", day: addDays(T, 5), kind: "expurgo", siloId: "silo-b", title: "Expurgo do Silo B", untilDay: addDays(T, 10), note: "Inseto na amostragem. Carência de 5 dias: não expedir nem entrar" },
    { id: "ev7", day: addDays(T, 8), time: "09:00", kind: "manutencao", title: "Troca da bateria de reserva da central", note: "Técnico do suporte" },
    { id: "ev8", day: addDays(T, 7), time: "07:30", kind: "vistoria", title: "Vistoria semanal" },
    { id: "ev9", day: addDays(T, 14), time: "07:30", kind: "vistoria", title: "Vistoria semanal" },
  ];
};

// ---------- diário ----------

export type JournalKind = "estado" | "nivel" | "aeracao" | "alerta" | "carga" | "estoque" | "evento" | "equipamento" | "nota";

export interface JournalEntry {
  id: string;
  at: number;
  siloId?: string;
  kind: JournalKind;
  text: string;
  by: string;
}

export const seedJournal = (): JournalEntry[] => {
  const now = Date.now();
  const h = (hoursAgo: number) => now - hoursAgo * HOUR;
  return [
    { id: "j1", at: h(26), siloId: "silo-c", kind: "equipamento", text: "Sensor do cabo Oeste, 3 m, parou de enviar", by: "Sistema" },
    { id: "j2", at: h(30), siloId: "silo-e", kind: "carga", text: "Carga C-1045 entregue: 13,88 t para Cooperativa Vale Verde", by: "Carlos Mendes" },
    { id: "j3", at: h(34), siloId: "silo-c", kind: "carga", text: "Carga C-1044 entregue: 36,68 t para Cerealista Boa Safra", by: "Carlos Mendes" },
    { id: "j4", at: h(44), siloId: "silo-a", kind: "alerta", text: "Aviso \"Grão esquentando\" resolvido: voltou a 24 °C depois da aeração", by: "Você" },
    { id: "j5", at: h(64), siloId: "silo-a", kind: "aeracao", text: "Aeração desligada", by: "Carlos Mendes" },
    { id: "j6", at: h(72), siloId: "silo-a", kind: "aeracao", text: "Aeração ligada: ar de fora a 17 °C", by: "Carlos Mendes" },
    { id: "j7", at: h(96), siloId: "silo-a", kind: "alerta", text: "Aviso aberto: grão esquentando no cabo Centro, 7 m", by: "Sistema" },
    { id: "j8", at: h(120), siloId: "silo-d", kind: "alerta", text: "Aviso aberto: temperatura subindo no cabo Centro, 3 m", by: "Sistema" },
    { id: "j9", at: h(168), kind: "evento", text: "Vistoria semanal feita: sem cheiro, sem crosta", by: "Carlos Mendes" },
    { id: "j10", at: h(240), siloId: "silo-f", kind: "alerta", text: "Aviso \"Grão esquentando\" resolvido depois de 8 h de aeração", by: "Você" },
    { id: "j11", at: h(360), siloId: "silo-f", kind: "evento", text: "Fim da carência do expurgo: silo liberado", by: "Sistema" },
  ];
};

// ---------- avisos antigos ----------

export interface PastAlert {
  key: string;
  siloId: string;
  pointId?: string;
  level: "atencao" | "critico";
  title: string;
  detail: string;
  openedAt: number;
  resolvedAt: number;
  note: string;
}

export const seedPastAlerts = (): PastAlert[] => {
  const now = Date.now();
  const h = (hoursAgo: number) => now - hoursAgo * HOUR;
  return [
    { key: "silo-a/silo-a-c2-p4", siloId: "silo-a", pointId: "silo-a-c2-p4", level: "atencao", title: "Grão esquentando", detail: "26,4 °C no cabo Centro, a 7 m, +2,3 °C em 7 dias.", openedAt: h(96), resolvedAt: h(44), note: "Aeração por 8 h; voltou a 24 °C" },
    { key: "silo-f/silo-f-c1-p5", siloId: "silo-f", pointId: "silo-f-c1-p5", level: "atencao", title: "Grão esquentando", detail: "27,1 °C no cabo Oeste, a 9 m, +2,6 °C em 7 dias.", openedAt: h(300), resolvedAt: h(240), note: "Aerado 8 h na madrugada" },
    { key: "silo-c/silo-c-c2-p3", siloId: "silo-c", pointId: "silo-c-c2-p3", level: "atencao", title: "Um sensor parou de enviar", detail: "Sem leitura no cabo Norte, a 5 m, por 2 dias.", openedAt: h(900), resolvedAt: h(850), note: "Suporte trocou o conector do cabo" },
  ];
};
