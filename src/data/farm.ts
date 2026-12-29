/**
 * A fazenda de EXEMPLO: contatos, motoristas, contratos, cargas, estoque e agenda.
 * As datas são contadas a partir de hoje, para a demonstração nunca parecer velha.
 */
import { addDays, todayKey } from "@/lib/dates";
import type { GrainLimits } from "./grains";
import { GRAIN_NAMES } from "./grains";
import { HOUR, silos } from "./siloData";

/** um instante do exemplo: `daysAgo` dias atrás, no horário de parede; nunca depois de agora */
const clock = (daysAgo: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return Math.min(d.getTime(), Date.now() - 5 * 60_000);
};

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
  const drivers: Driver[] = [
    { id: "d1", name: "Marcos Lima", phone: "(00) 90000-0101", cnhUntil: addDays(T, 410), vehicle: { plate: "BRA2E19", type: "Bitrem", capacityT: 37 }, tripsSeason: 42, tonsSeason: 1480, cycleHours: 9 },
    { id: "d2", name: "Jair Souza", phone: "(00) 90000-0102", cnhUntil: addDays(T, 230), vehicle: { plate: "QXD7H44", type: "Carreta", capacityT: 30 }, tripsSeason: 35, tonsSeason: 1010, cycleHours: 8 },
    { id: "d3", name: "Edson Pereira", phone: "(00) 90000-0103", cnhUntil: addDays(T, 620), vehicle: { plate: "RTE4J21", type: "Rodotrem", capacityT: 48 }, tripsSeason: 28, tonsSeason: 1290, cycleHours: 11, unavailableUntil: T, note: "Em viagem longa, volta hoje à noite" },
    { id: "d4", name: "Ana Paula Ramos", phone: "(00) 90000-0104", cnhUntil: addDays(T, 150), vehicle: { plate: "LMN9K77", type: "Truck", capacityT: 14 }, tripsSeason: 58, tonsSeason: 760, cycleHours: 4 },
    { id: "d5", name: "Rogério Alves", phone: "(00) 90000-0105", cnhUntil: addDays(T, 18), vehicle: { plate: "PQR3S55", type: "Carreta", capacityT: 30 }, tripsSeason: 21, tonsSeason: 600, cycleHours: 8 },
    { id: "d6", name: "Luciana Teixeira", phone: "(00) 90000-0106", cnhUntil: addDays(T, 505), vehicle: { plate: "STU5V62", type: "Bitrem", capacityT: 37 }, tripsSeason: 31, tonsSeason: 1105, cycleHours: 9 },
    { id: "d7", name: "Paulo Henrique Dias", phone: "(00) 90000-0107", cnhUntil: addDays(T, 320), vehicle: { plate: "VWX8Y13", type: "Truck", capacityT: 14 }, tripsSeason: 47, tonsSeason: 640, cycleHours: 5 },
    { id: "d8", name: "Sérgio Nogueira", phone: "(00) 90000-0108", cnhUntil: addDays(T, 275), vehicle: { plate: "ZAB6C28", type: "Carreta", capacityT: 30 }, tripsSeason: 26, tonsSeason: 765, cycleHours: 8, unavailableUntil: addDays(T, 4), note: "Caminhão na oficina" },
  ];
  const contracts: Contract[] = [
    { id: "k1", buyer: "Cooperativa Vale Verde", city: "Uberaba, MG", grain: "Soja", totalT: 600, deadline: addDays(T, 12), lat: -19.7472, lon: -47.9381, place: "Uberaba, MG" },
    { id: "k2", buyer: "Cerealista Boa Safra", city: "Araraquara, SP", grain: "Milho", totalT: 400, deadline: addDays(T, 20), lat: -21.7946, lon: -48.1758, place: "Araraquara, SP" },
    { id: "k3", buyer: "Moinho São Jorge", city: "Franca, SP", grain: "Trigo", totalT: 300, deadline: addDays(T, 25), lat: -20.5386, lon: -47.4006, place: "Franca, SP" },
    { id: "k4", buyer: "Empacotadora Casa Cheia", city: "São Carlos, SP", grain: "Feijão", totalT: 120, deadline: addDays(T, 32), lat: -22.0087, lon: -47.8909, place: "São Carlos, SP" },
    { id: "k5", buyer: "Torrefação Serra Clara", city: "Poços de Caldas, MG", grain: "Café", totalT: 150, deadline: addDays(T, 40), lat: -21.7878, lon: -46.5614, place: "Poços de Caldas, MG" },
    { id: "k6", buyer: "Beneficiadora Rio Manso", city: "São José do Rio Pardo, SP", grain: "Arroz", totalT: 140, deadline: addDays(T, 28), lat: -21.5953, lon: -46.8886, place: "São José do Rio Pardo, SP" },
    { id: "k7", buyer: "Granja Santa Rita", city: "Batatais, SP", grain: "Milho", totalT: 115, deadline: addDays(T, -9), lat: -20.8911, lon: -47.5853, place: "Batatais, SP" },
  ];
  const ticket = (number: string, grossKg: number, tareKg: number, moisture: number, impurity: number): Ticket => ({ number, grossKg, tareKg, moisture, impurity });
  const at = clock;
  // as entregas do último mês: [nº, dias atrás, hora, silo, contrato, motorista, líquido (kg), tara (kg), umidade, impureza]
  type Row = [number, number, number, string, string, string, number, number, number, number];
  const rows: Row[] = [
    [1021, 34, 10, "silo-c", "k7", "d1", 36900, 15420, 13.8, 1.1],
    [1022, 33, 15, "silo-c", "k7", "d2", 29840, 14980, 13.7, 1.0],
    [1023, 31, 11, "silo-b", "k3", "d6", 36780, 15600, 12.6, 0.9],
    [1024, 30, 16, "silo-a", "k4", "d4", 13920, 8900, 13.6, 1.3],
    [1025, 28, 10, "silo-c", "k7", "d6", 36720, 15600, 13.9, 1.0],
    [1026, 27, 17, "silo-f", "k6", "d5", 29610, 15100, 12.7, 1.2],
    [1027, 26, 11, "silo-c", "k7", "d4", 13760, 8900, 13.8, 0.9],
    [1028, 24, 10, "silo-d", "k5", "d2", 29870, 14980, 11.6, 0.8],
    [1029, 23, 15, "silo-b", "k3", "d5", 29660, 15100, 12.5, 1.0],
    [1030, 21, 11, "silo-e", "k1", "d8", 29790, 15050, 13.3, 1.1],
    [1032, 19, 16, "silo-d", "k5", "d7", 13820, 8750, 11.7, 0.9],
    [1033, 17, 10, "silo-b", "k3", "d1", 36930, 15420, 12.6, 1.0],
    [1034, 16, 15, "silo-f", "k6", "d8", 29920, 15050, 12.8, 1.1],
    [1035, 14, 11, "silo-a", "k4", "d7", 13870, 8750, 13.5, 1.2],
    [1036, 13, 16, "silo-c", "k2", "d2", 29930, 14980, 13.8, 0.9],
    [1037, 12, 10, "silo-e", "k1", "d6", 36690, 15600, 13.2, 1.0],
    [1038, 10, 15, "silo-d", "k5", "d5", 29740, 15100, 11.6, 0.8],
    [1039, 9, 11, "silo-b", "k3", "d3", 47520, 14300, 12.5, 0.9],
    [1040, 8, 16, "silo-d", "k5", "d4", 13980, 8900, 11.7, 0.8],
  ];
  const truck = (id: string) => drivers.find((d) => d.id === id)!.vehicle.capacityT;
  const delivered = rows.map(
    ([n, days, hour, siloId, contractId, driverId, net, tare, moisture, impurity], i): Load => ({
      id: `C-${n}`,
      day: addDays(T, -days),
      period: hour < 12 ? "manha" : "tarde",
      siloId,
      contractId,
      driverId,
      plannedT: truck(driverId),
      status: "entregue",
      ticket: ticket(String(48020 + i * 9), net + tare, tare, moisture, impurity),
      token: `ENTRE${n}X`,
      updatedAt: at(days, hour + 3, (i * 17) % 60),
    }),
  );
  const loads: Load[] = [
    ...delivered,
    { id: "C-1031", day: addDays(T, -20), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d3", plannedT: 48, status: "cancelada", note: "Chuva forte: a cooperativa pediu para remarcar", token: "CANCE1031X", updatedAt: at(21, 17) },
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
    { id: "C-1053", day: T, period: "manha", siloId: "silo-d", contractId: "k5", driverId: "d7", plannedT: 14, status: "entregue", ticket: ticket("48266", 22590, 8750, 11.7, 0.8), token: "PDIAS1053X", updatedAt: at(0, 10, 20) },
    { id: "C-1054", day: addDays(T, 2), period: "manha", siloId: "silo-c", contractId: "k2", driverId: "d2", plannedT: 30, status: "planejada", token: "JSOUZ1054X", updatedAt: at(1, 10) },
    { id: "C-1055", day: addDays(T, 2), period: "tarde", siloId: "silo-e", contractId: "k1", driverId: "d6", plannedT: 37, status: "planejada", token: "LTEIX1055X", updatedAt: at(1, 10) },
    { id: "C-1056", day: addDays(T, 4), period: "manha", siloId: "silo-f", contractId: "k6", driverId: "d2", plannedT: 30, status: "planejada", token: "JSOUZ1056X", updatedAt: at(1, 10) },
    { id: "C-1057", day: addDays(T, 4), period: "tarde", siloId: "silo-a", contractId: "k4", driverId: "d7", plannedT: 14, status: "planejada", token: "PDIAS1057X", updatedAt: at(1, 10) },
    { id: "C-1058", day: addDays(T, 5), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d3", plannedT: 48, status: "planejada", token: "EPERE1058X", updatedAt: at(1, 10) },
    { id: "C-1059", day: addDays(T, 7), period: "manha", siloId: "silo-d", contractId: "k5", driverId: "d8", plannedT: 30, status: "planejada", token: "SNOGU1059X", updatedAt: at(1, 11) },
    { id: "C-1060", day: addDays(T, 8), period: "manha", siloId: "silo-e", contractId: "k1", driverId: "d1", plannedT: 37, status: "planejada", token: "MLIMA1060X", updatedAt: at(1, 11) },
    { id: "C-1061", day: addDays(T, 9), period: "tarde", siloId: "silo-c", contractId: "k2", driverId: "d6", plannedT: 37, status: "planejada", token: "LTEIX1061X", updatedAt: at(1, 11) },
    { id: "C-1062", day: addDays(T, 12), period: "manha", siloId: "silo-b", contractId: "k3", driverId: "d1", plannedT: 37, status: "planejada", note: "Só depois da carência do expurgo", token: "MLIMA1062X", updatedAt: at(1, 11) },
    { id: "C-1063", day: addDays(T, 15), period: "tarde", siloId: "silo-b", contractId: "k3", plannedT: 30, status: "planejada", note: "Falta definir o motorista", token: "SEMMT1063X", updatedAt: at(1, 11) },
    { id: "C-1064", day: addDays(T, 17), period: "manha", siloId: "silo-f", contractId: "k6", driverId: "d7", plannedT: 14, status: "planejada", token: "PDIAS1064X", updatedAt: at(1, 11) },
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
    // semanas passadas
    ...[14, 21, 28, 35].map((d, i): CalEvent => ({ id: `ev-v${d}`, day: addDays(T, -d), time: "07:30", kind: "vistoria", title: "Vistoria semanal", note: ["Sem cheiro nem inseto", "Crosta fina no Silo B, desfeita na hora", "Tudo certo nos seis silos", "Goteira pequena no Silo F, já vedada"][i], done: true })),
    { id: "ev10", day: addDays(T, -1), time: "20:00", kind: "aeracao", siloId: "silo-d", title: "Aeração do Silo D", note: "9 h, ar de fora a 18 °C", done: true },
    { id: "ev11", day: addDays(T, -5), time: "09:00", kind: "amostragem", siloId: "silo-b", title: "Amostragem do Silo B", note: "12,6 % de umidade; inseto vivo em 1 de 5 amostras", done: true },
    { id: "ev12", day: addDays(T, -10), time: "08:30", kind: "amostragem", siloId: "silo-c", title: "Amostragem do Silo C", note: "13,8 % de umidade, sem inseto", done: true },
    { id: "ev13", day: addDays(T, -12), time: "10:00", kind: "manutencao", siloId: "silo-d", title: "Calibração do CO₂ do Silo D", note: "Equipe do suporte", done: true },
    { id: "ev14", day: addDays(T, -17), time: "14:00", kind: "manutencao", siloId: "silo-e", title: "Limpeza das canaletas de ar", done: true },
    { id: "ev15", day: addDays(T, -18), time: "19:30", kind: "aeracao", siloId: "silo-e", title: "Aeração do Silo E", note: "Terceira noite seguida, junto com a agrônoma", done: true },
    { id: "ev16", day: addDays(T, -24), time: "10:00", kind: "outro", title: "Visita da agrônoma", note: "Helena Prado revisou os limites de cada grão", done: true },
    { id: "ev17", day: addDays(T, -27), time: "08:00", kind: "amostragem", siloId: "silo-d", title: "Amostragem do Silo D", note: "11,8 % de umidade", done: true },
    // próximos dias
    { id: "ev18", day: T, time: "21:00", kind: "aeracao", siloId: "silo-d", title: "Aeração do Silo D", note: "Só com o ar de fora mais frio que o grão" },
    { id: "ev19", day: addDays(T, 1), time: "09:30", kind: "manutencao", siloId: "silo-c", title: "Troca do conector do cabo Oeste", note: "O sensor de 3 m parou de enviar. Técnico do suporte" },
    { id: "ev20", day: addDays(T, 1), time: "15:00", kind: "amostragem", siloId: "silo-d", title: "Amostragem perto do cabo Centro", note: "Umidade, cheiro e grão ardido" },
    { id: "ev21", day: addDays(T, 3), time: "10:00", kind: "outro", title: "Visita da agrônoma", note: "Ver o foco do Silo D com a Helena" },
    { id: "ev22", day: addDays(T, 11), time: "09:00", kind: "vistoria", siloId: "silo-b", title: "Liberar o Silo B depois do expurgo", note: "Medir o gás antes de qualquer pessoa entrar" },
    { id: "ev23", day: addDays(T, 13), time: "08:00", kind: "amostragem", siloId: "silo-f", title: "Amostragem do Silo F" },
    { id: "ev24", day: addDays(T, 16), time: "10:00", kind: "manutencao", siloId: "silo-c", title: "Calibração do CO₂ do Silo C", note: "Está vencida" },
    { id: "ev25", day: addDays(T, 18), time: "19:30", kind: "aeracao", siloId: "silo-a", title: "Aeração do Silo A" },
    { id: "ev26", day: addDays(T, 21), time: "07:30", kind: "vistoria", title: "Vistoria semanal" },
    { id: "ev27", day: addDays(T, 23), time: "14:00", kind: "outro", title: "Reunião com a Cooperativa Vale Verde", note: "Próximo contrato de soja" },
    { id: "ev28", day: addDays(T, 28), time: "07:30", kind: "vistoria", title: "Vistoria semanal" },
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

/** corridas de aeração do exemplo: [silo, dias atrás, hora em que ligou, horas ligada, ar de fora] */
const AERATION_RUNS: [string, number, number, number, number][] = [
  ["silo-d", 1, 20, 9, 18],
  ["silo-a", 3, 19, 8, 17],
  ["silo-d", 4, 21, 7, 19],
  ["silo-f", 11, 20, 8, 18],
  ["silo-e", 18, 19, 10, 17],
  ["silo-e", 19, 20, 9, 17],
  ["silo-e", 20, 20, 9, 18],
  ["silo-a", 21, 21, 7, 18],
  ["silo-d", 25, 20, 10, 18],
  ["silo-c", 15, 20, 8, 19],
  ["silo-b", 29, 19, 6, 18],
  ["silo-c", 37, 20, 8, 17],
  ["silo-f", 41, 21, 6, 18],
];

export const seedJournal = (): JournalEntry[] => {
  const { loads, contracts } = seedLogistics();
  const carlos = "Carlos Mendes";
  const entries: Omit<JournalEntry, "id">[] = [
    { at: clock(1, 11), siloId: "silo-c", kind: "equipamento", text: "Sensor do cabo Oeste, 3 m, parou de enviar", by: "Sistema" },
    { at: clock(1, 14), siloId: "silo-c", kind: "alerta", text: "Assumiu o aviso: técnico marcado para trocar o conector", by: carlos },
    { at: clock(2, 9), kind: "nota", text: "Previsão de noites mais frias: aproveitar para aerar o Silo D", by: "Você" },
    { at: clock(5, 11), siloId: "silo-b", kind: "nota", text: "Inseto vivo em 1 de 5 amostras: expurgo marcado", by: "Helena Prado" },
    { at: clock(5, 6), siloId: "silo-d", kind: "alerta", text: "Aviso aberto: temperatura subindo no cabo Centro, 3 m", by: "Sistema" },
    { at: clock(12, 11), siloId: "silo-d", kind: "equipamento", text: "CO₂ calibrado", by: "Equipe do suporte" },
    { at: clock(15, 8), siloId: "silo-f", kind: "evento", text: "Fim da carência do expurgo: silo liberado", by: "Sistema" },
    { at: clock(20, 8), siloId: "silo-f", kind: "estado", text: "Estado: em expurgo", by: "Você" },
    { at: clock(17, 16), siloId: "silo-e", kind: "equipamento", text: "Canaletas de ar limpas", by: carlos },
    { at: clock(21, 17), kind: "carga", text: "Carga C-1031 cancelada: chuva forte, a cooperativa pediu para remarcar", by: carlos },
    { at: clock(24, 12), kind: "nota", text: "Limites de cada grão revisados na visita", by: "Helena Prado" },
    { at: clock(35, 9), siloId: "silo-f", kind: "nota", text: "Goteira pequena na chapa do lado sul, vedada na hora", by: carlos },
    { at: clock(40, 10), kind: "equipamento", text: "CO₂ calibrado nos Silos A, B e F", by: "Equipe do suporte" },
    ...[7, 14, 21, 28].map((d): Omit<JournalEntry, "id"> => ({ at: clock(d, 9), kind: "evento", text: "Vistoria semanal feita: sem cheiro, sem inseto na superfície", by: carlos })),
  ];
  for (const [siloId, days, hour, hours, air] of AERATION_RUNS) {
    const on = clock(days, hour);
    entries.push({ at: on, siloId, kind: "aeracao", text: `Aeração ligada: ar de fora a ${air} °C`, by: carlos }, { at: Math.min(on + hours * HOUR, Date.now() - 4 * 60_000), siloId, kind: "aeracao", text: "Aeração desligada", by: carlos });
  }
  for (const l of loads) {
    if (l.status !== "entregue" || !l.ticket) continue;
    const buyer = contracts.find((c) => c.id === l.contractId)?.buyer ?? "destino";
    entries.push({ at: l.updatedAt, siloId: l.siloId, kind: "carga", text: `Carga ${l.id} entregue: ${netTons(l.ticket).toLocaleString("pt-BR")} t para ${buyer}`, by: carlos });
  }
  for (const p of seedPastAlerts()) {
    entries.push({ at: p.openedAt, siloId: p.siloId, kind: "alerta", text: `Aviso aberto: ${p.title.toLowerCase()}. ${p.detail}`, by: "Sistema" }, { at: p.resolvedAt, siloId: p.siloId, kind: "alerta", text: `Aviso resolvido: ${p.note}`, by: "Você" });
  }
  return entries.sort((a, b) => b.at - a.at).map((e, i) => ({ id: `j${i + 1}`, ...e }));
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
    { key: "silo-e/silo-e-c3-p2", siloId: "silo-e", pointId: "silo-e-c3-p2", level: "critico", title: "Foco de calor", detail: "31,4 °C no cabo Centro, a 3 m, +7,2 °C em 7 dias.", openedAt: h(490), resolvedAt: h(420), note: "Três noites de aeração com a agrônoma; voltou a 23 °C" },
    { key: "silo-a/silo-a-c3-p2", siloId: "silo-a", pointId: "silo-a-c3-p2", level: "atencao", title: "Temperatura alta", detail: "25,8 °C no cabo Leste, a 3 m, +1,9 °C em 7 dias.", openedAt: h(530), resolvedAt: h(490), note: "Aeração por 7 h; voltou a 23 °C" },
    { key: "silo-d/silo-d-c1-p1", siloId: "silo-d", pointId: "silo-d-c1-p1", level: "atencao", title: "Temperatura alta", detail: "26,2 °C no cabo Oeste, a 1 m, +2,1 °C em 7 dias.", openedAt: h(640), resolvedAt: h(585), note: "Aeração por 10 h; voltou a 24 °C" },
    { key: "silo-b/silo-b-c4-p1", siloId: "silo-b", pointId: "silo-b-c4-p1", level: "atencao", title: "Um sensor parou de enviar", detail: "Sem leitura no cabo Sul, a 1 m, por 1 dia.", openedAt: h(780), resolvedAt: h(745), note: "Suporte refez a ligação do módulo" },
  ];
};
