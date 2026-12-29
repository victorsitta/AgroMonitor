/**
 * O que o motorista marca pelo link da carga: as etapas (a caminho, carregando, saiu, na estrada,
 * chegando, entregue) e a posição do caminhão enquanto a página dele está aberta.
 *
 * Cada etapa também muda a situação da carga na Expedição (`setLoadStatus`) e entra no diário.
 * Sem banco, tudo fica neste navegador; com banco, `backend/driver.ts` alimenta este store pelo realtime.
 */
import type { Contract, Load, LoadStatus, Ticket } from "@/data/farm";
import { fmtTime } from "./dates";
import { log } from "./journal";
import { logisticsStore, newToken, setLoadStatus, STATUS_LABEL } from "./logisticsStore";
import { settingsStore } from "./settingsStore";
import { createStore, uid } from "./store";

export type Stage = "a_caminho" | "carregando" | "saiu" | "na_estrada" | "chegando" | "entregue";

export const STAGES: Stage[] = ["a_caminho", "carregando", "saiu", "na_estrada", "chegando", "entregue"];

/** o que está escrito no botão grande do motorista */
export const STAGE_ACTION: Record<Stage, string> = {
  a_caminho: "Estou a caminho",
  carregando: "Comecei a carregar",
  saiu: "Carreguei, saindo",
  na_estrada: "Na estrada",
  chegando: "Chegando, descarregando",
  entregue: "Entreguei",
};

/** como a etapa aparece depois de marcada (linha do tempo, diário, painel da fazenda) */
export const STAGE_LABEL: Record<Stage, string> = {
  a_caminho: "A caminho da fazenda",
  carregando: "Carregando",
  saiu: "Saiu da fazenda",
  na_estrada: "Na estrada",
  chegando: "Chegando, descarregando",
  entregue: "Entregue",
};

/** etapa do motorista → situação da carga na Expedição */
export const STAGE_STATUS: Record<Stage, LoadStatus> = {
  a_caminho: "aguardando",
  carregando: "carregando",
  saiu: "saiu",
  na_estrada: "saiu",
  chegando: "saiu",
  entregue: "entregue",
};

/** situação já marcada pela fazenda → até que etapa o motorista já passou */
export function stageFromStatus(status: LoadStatus): Stage | undefined {
  if (status === "aguardando") return "a_caminho";
  if (status === "carregando") return "carregando";
  if (status === "saiu") return "saiu";
  if (status === "entregue") return "entregue";
  return undefined;
}

export const stageIndex = (stage?: Stage) => (stage ? STAGES.indexOf(stage) : -1);

/** a etapa mais adiantada entre o que o motorista marcou e o que a fazenda marcou */
export function currentStage(status: LoadStatus, events: LoadEvent[]): Stage | undefined {
  const last = events.length ? events[events.length - 1].stage : undefined;
  const fromStatus = stageFromStatus(status);
  return stageIndex(fromStatus) > stageIndex(last) ? fromStatus : last;
}

export function nextStage(current?: Stage): Stage | undefined {
  const i = stageIndex(current);
  return i + 1 < STAGES.length ? STAGES[i + 1] : undefined;
}

export interface LoadEvent {
  id: string;
  loadId: string;
  stage: Stage;
  at: number;
  lat?: number;
  lon?: number;
  note?: string;
  ticketNo?: string;
  netT?: number;
  /** situação da carga antes desta etapa, para "desfazer" voltar certo */
  prevStatus?: LoadStatus;
}

export interface LoadPosition {
  loadId: string;
  at: number;
  lat: number;
  lon: number;
  /** km/h */
  speed?: number;
  /** metros */
  accuracy?: number;
}

export interface DriverData {
  events: LoadEvent[];
  positions: LoadPosition[];
}

export const MAX_POSITIONS = 500;
/** coordenadas da fazenda quando ainda não foram marcadas em Configurações */
export const FALLBACK_FARM = { lat: -21.17, lon: -47.81 };
/** velocidade usada na previsão de chegada quando não há posições recentes (km/h) */
export const DEFAULT_SPEED_KMH = 60;

export const farmCoords = () => {
  const { farm } = settingsStore.get();
  return farm.lat !== undefined && farm.lon !== undefined ? { lat: farm.lat, lon: farm.lon } : FALLBACK_FARM;
};

/** distância em linha reta (km) */
export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export { newToken };

// ---------- dados de exemplo ----------

const MIN = 60_000;

/** a viagem do Marcos Lima (C-1046) saindo da fazenda rumo a Uberaba, e o Jair (C-1047) carregando */
export const seedDriverData = (): DriverData => {
  const now = Date.now();
  const { loads, contracts } = logisticsStore.get();
  const events: LoadEvent[] = [];
  const positions: LoadPosition[] = [];

  const trip = loads.find((l) => l.id === "C-1046");
  const dest = contracts.find((c) => c.id === trip?.contractId);
  if (trip && dest && dest.lat !== undefined && dest.lon !== undefined) {
    const from = FALLBACK_FARM;
    const today = new Date(now);
    today.setHours(6, 40, 0, 0);
    let start = today.getTime();
    const end = now - MIN;
    const totalKm = haversineKm(from.lat, from.lon, dest.lat, dest.lon);
    const doneKm = totalKm * 0.82;
    // se já passou muito tempo desde 06:40 (ou ainda nem deu), a viagem começa de modo que a média fique perto de 65 km/h
    if (end - start < 20 * MIN || doneKm / ((end - start) / 3_600_000) < 40) start = end - (doneKm / 65) * 3_600_000;
    events.push(
      { id: "de1", loadId: trip.id, stage: "a_caminho", at: start - 40 * MIN, lat: from.lat - 0.05, lon: from.lon + 0.03, prevStatus: "planejada" },
      { id: "de2", loadId: trip.id, stage: "carregando", at: start - 25 * MIN, lat: from.lat, lon: from.lon, prevStatus: "aguardando" },
      { id: "de3", loadId: trip.id, stage: "saiu", at: start, lat: from.lat, lon: from.lon, prevStatus: "carregando" },
      { id: "de4", loadId: trip.id, stage: "na_estrada", at: start + 12 * MIN, prevStatus: "saiu" },
    );
    const n = 12;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      // a estrada não é reta: um desvio suave para dar forma ao trajeto
      const bend = Math.sin(f * Math.PI) * 0.08;
      const lat = from.lat + (dest.lat - from.lat) * f * 0.82 + bend * 0.3;
      const lon = from.lon + (dest.lon - from.lon) * f * 0.82 - bend;
      const at = Math.round(start + (end - start) * f);
      const speed = i === 0 ? 0 : Math.round(58 + Math.sin(i * 1.3) * 12);
      positions.push({ loadId: trip.id, at, lat: round5(lat), lon: round5(lon), speed, accuracy: 12 + (i % 4) * 5 });
    }
  }

  const loading = loads.find((l) => l.id === "C-1047");
  if (loading) {
    events.push(
      { id: "de5", loadId: loading.id, stage: "a_caminho", at: now - 50 * MIN, lat: FALLBACK_FARM.lat - 0.08, lon: FALLBACK_FARM.lon + 0.05, prevStatus: "planejada" },
      { id: "de6", loadId: loading.id, stage: "carregando", at: now - 20 * MIN, lat: FALLBACK_FARM.lat, lon: FALLBACK_FARM.lon, prevStatus: "aguardando" },
    );
  }
  events.sort((a, b) => a.at - b.at);
  return { events, positions };
};

const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

/** fica só neste navegador: com banco, os eventos e posições moram nas tabelas `load_events`/`load_positions` */
export const driverStore = createStore<DriverData>("driver", seedDriverData, { local: true });

export const useDriverData = driverStore.use;

// ---------- etapas ----------

export const eventsFor = (data: DriverData, loadId: string) => data.events.filter((e) => e.loadId === loadId).sort((a, b) => a.at - b.at);

export const positionsFor = (data: DriverData, loadId: string) => data.positions.filter((p) => p.loadId === loadId).sort((a, b) => a.at - b.at);

export const lastPosition = (loadId: string, data: DriverData = driverStore.get()) => {
  const list = positionsFor(data, loadId);
  return list.length ? list[list.length - 1] : undefined;
};

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export interface EventInput {
  loadId: string;
  stage: Stage;
  at?: number;
  lat?: number;
  lon?: number;
  note?: string;
  ticketNo?: string;
  netT?: number;
  /** quem marcou (padrão: o motorista da carga) */
  by?: string;
  /** só guarda no store, sem mexer na situação da carga (quando veio do banco e a fazenda já sabe) */
  silent?: boolean;
}

/** o motorista tocou numa etapa: guarda, muda a situação da carga e escreve no diário */
export function addEvent(input: EventInput): LoadEvent | undefined {
  const { loads, contracts, drivers } = logisticsStore.get();
  const load = loads.find((l) => l.id === input.loadId);
  if (!load) return undefined;
  const event: LoadEvent = {
    id: uid(),
    loadId: load.id,
    stage: input.stage,
    at: input.at ?? Date.now(),
    lat: input.lat,
    lon: input.lon,
    note: input.note?.trim() || undefined,
    ticketNo: input.ticketNo?.trim() || undefined,
    netT: input.netT,
    prevStatus: load.status,
  };
  driverStore.set((d) => ({ ...d, events: [...d.events, event] }));
  if (input.silent) return event;

  const driver = drivers.find((x) => x.id === load.driverId);
  const by = input.by ?? (driver ? `${driver.name} (motorista)` : "Motorista");
  const contract = contracts.find((c) => c.id === load.contractId);
  const target = STAGE_STATUS[input.stage];

  if (input.stage === "entregue") {
    const ticket = ticketFromDriver(event, load);
    setLoadStatus(load.id, "entregue", ticket);
    const extra = event.ticketNo ? ` · ticket ${event.ticketNo}` : "";
    log({ siloId: load.siloId, kind: "carga", text: `Carga ${load.id}: motorista marcou "Entreguei" às ${fmtTime(event.at)}${extra}${event.netT ? ` · ${fmtT(event.netT)} t líquido` : ""}${event.note ? ` · ${event.note}` : ""}`, by });
    return event;
  }

  // só avança: se a fazenda já marcou algo mais adiante, não volta
  const order: LoadStatus[] = ["planejada", "aguardando", "carregando", "saiu", "entregue"];
  if (order.indexOf(target) > order.indexOf(load.status)) setLoadStatus(load.id, target);
  log({ siloId: load.siloId, kind: "carga", text: `Carga ${load.id}: motorista marcou "${STAGE_ACTION[input.stage]}" às ${fmtTime(event.at)}${contract ? ` · ${contract.buyer}` : ""}${event.note ? ` · ${event.note}` : ""}`, by });
  return event;
}

/**
 * O ticket que o motorista consegue informar: número e peso líquido. Umidade e impureza ficam
 * em zero até a fazenda conferir o ticket de papel (aparece no diário).
 */
export function ticketFromDriver(event: Pick<LoadEvent, "ticketNo" | "netT">, load: Load): Ticket | undefined {
  if (!event.ticketNo && !event.netT) return load.ticket;
  const net = event.netT ?? load.plannedT;
  return { number: event.ticketNo ?? load.ticket?.number ?? "—", grossKg: Math.round(net * 1000), tareKg: 0, moisture: load.ticket?.moisture ?? 0, impurity: load.ticket?.impurity ?? 0 };
}

/** tira a última etapa da carga e devolve a situação de antes; entrega confirmada não se desfaz aqui */
export function undoEvent(loadId: string): LoadEvent | undefined {
  const list = eventsFor(driverStore.get(), loadId);
  const last = list[list.length - 1];
  if (!last || last.stage === "entregue") return undefined;
  driverStore.set((d) => ({ ...d, events: d.events.filter((e) => e.id !== last.id) }));
  const load = logisticsStore.get().loads.find((l) => l.id === loadId);
  if (load && last.prevStatus && last.prevStatus !== load.status && load.status !== "entregue") {
    setLoadStatus(loadId, last.prevStatus);
  }
  if (load) log({ siloId: load.siloId, kind: "carga", text: `Carga ${load.id}: motorista desfez "${STAGE_ACTION[last.stage]}"${last.prevStatus ? ` · volta para ${STATUS_LABEL[last.prevStatus].toLowerCase()}` : ""}`, by: "Motorista" });
  return last;
}

/** uma etapa sumiu no banco (o motorista desfez em outro aparelho): tira daqui e volta a situação da carga */
export function removeEvent(id: string) {
  const data = driverStore.get();
  const gone = data.events.find((e) => e.id === id);
  if (!gone) return;
  driverStore.set((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }));
  const load = logisticsStore.get().loads.find((l) => l.id === gone.loadId);
  if (!load || load.status === "entregue") return;
  const rest = eventsFor(driverStore.get(), gone.loadId);
  const last = rest[rest.length - 1];
  const back: LoadStatus = last ? STAGE_STATUS[last.stage] : gone.prevStatus ?? "planejada";
  if (back !== load.status) setLoadStatus(load.id, back);
}

// ---------- posição ----------

/** guarda uma posição; fica com as últimas 500 de cada carga */
export function addPosition(pos: LoadPosition) {
  driverStore.set((d) => {
    const own = d.positions.filter((p) => p.loadId === pos.loadId);
    const others = d.positions.filter((p) => p.loadId !== pos.loadId);
    const next = [...own, pos].sort((a, b) => a.at - b.at).slice(-MAX_POSITIONS);
    return { ...d, positions: [...others, ...next] };
  });
}

/** troca tudo pelo que veio do banco (modo ao vivo) */
export function replaceDriverData(data: DriverData) {
  driverStore.replace({ events: [...data.events].sort((a, b) => a.at - b.at), positions: data.positions });
}

export const distanceLeftKm = (pos: { lat: number; lon: number } | undefined, contract: Contract | undefined) =>
  pos && contract && contract.lat !== undefined && contract.lon !== undefined ? haversineKm(pos.lat, pos.lon, contract.lat, contract.lon) : undefined;

export interface Eta {
  kmLeft: number;
  /** km/h usada na conta */
  speedKmh: number;
  /** chegada prevista (ms) */
  at: number;
  /** a velocidade veio das posições dos últimos 10 min? */
  measured: boolean;
}

/**
 * Chegada prevista: distância em linha reta até o destino a 60 km/h, ou à velocidade média real
 * dos últimos 10 minutos quando o caminhão andou nesse tempo. Sem posição ou sem destino, nada.
 */
export function etaFor(load: Load, contract: Contract | undefined, positions: LoadPosition[], now = Date.now()): Eta | undefined {
  const own = positions.filter((p) => p.loadId === load.id).sort((a, b) => a.at - b.at);
  const last = own[own.length - 1];
  const kmLeft = distanceLeftKm(last, contract);
  if (!last || kmLeft === undefined) return undefined;
  const recent = own.filter((p) => p.at >= last.at - 10 * MIN);
  let speedKmh = DEFAULT_SPEED_KMH;
  let measured = false;
  if (recent.length >= 2) {
    const first = recent[0];
    const hours = (last.at - first.at) / 3_600_000;
    let km = 0;
    for (let i = 1; i < recent.length; i++) km += haversineKm(recent[i - 1].lat, recent[i - 1].lon, recent[i].lat, recent[i].lon);
    const avg = hours > 0 ? km / hours : 0;
    if (avg >= 15) {
      speedKmh = Math.min(avg, 110);
      measured = true;
    }
  }
  const base = Math.max(now, last.at);
  return { kmLeft, speedKmh, at: base + (kmLeft / speedKmh) * 3_600_000, measured };
}

/** cargas que estão na estrada ou carregando, as que interessam ao mapa */
export const onRoad = (loads: Load[]) => loads.filter((l) => l.status === "saiu" || l.status === "carregando");

/** motoristas que mandaram posição nos últimos `minutes` minutos */
export const liveCount = (loads: Load[], data: DriverData, minutes = 30, now = Date.now()) =>
  onRoad(loads).filter((l) => {
    const p = lastPosition(l.id, data);
    return p !== undefined && now - p.at <= minutes * MIN;
  }).length;
