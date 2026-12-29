/**
 * O lado do banco da área do motorista (ver `supabase/03_motorista.sql`).
 *
 * - A fazenda publica o link da carga (`load_links`) sempre que a carga muda (`publishLoadLink`).
 * - O motorista, sem conta, lê e grava só pelas funções `driver_load`, `driver_event` e `driver_position`.
 * - A Expedição assina o realtime de `load_events`/`load_positions` e despeja no `driverStore`,
 *   então o mapa anda sozinho (`subscribeRoute` / `useLiveRoute`).
 *
 * Sem banco (`isLive()` falso) nada aqui roda: o link funciona só neste navegador, pelo localStorage.
 */
import { useEffect } from "react";
import type { Load, LoadStatus } from "@/data/farm";
import { findSilo } from "@/data/siloData";
import { addDays } from "@/lib/dates";
import { addEvent, addPosition, removeEvent, replaceDriverData, type LoadEvent, type LoadPosition, type Stage } from "@/lib/driverStore";
import { logisticsStore } from "@/lib/logisticsStore";
import { settingsStore } from "@/lib/settingsStore";
import { isLive, supabase } from "./supabase";
import { currentFarmId, subscribeFarm } from "./sync";

/** o que o motorista vê da carga: gravado em `load_links.summary` pela fazenda */
export interface LoadSummary {
  loadId: string;
  farmName: string;
  farmPhone?: string;
  siloName: string;
  grain?: string;
  buyer: string;
  place?: string;
  lat?: number;
  lon?: number;
  plannedT: number;
  day: string;
  period: Load["period"];
  driverName?: string;
  vehicle?: string;
  status: LoadStatus;
  note?: string;
}

export interface DriverLoad {
  token: string;
  loadId: string;
  summary: LoadSummary;
  events: LoadEvent[];
  position?: LoadPosition;
  expiresAt?: number;
}

export const LINK_DAYS = 7;

/** monta o resumo da carga com o que está nos stores locais */
export function summarize(load: Load): LoadSummary {
  const { contracts, drivers } = logisticsStore.get();
  const { farm, contacts } = settingsStore.get();
  const contract = contracts.find((c) => c.id === load.contractId);
  const driver = drivers.find((d) => d.id === load.driverId);
  const silo = findSilo(load.siloId);
  return {
    loadId: load.id,
    farmName: farm.name,
    farmPhone: contacts[0]?.phone,
    siloName: silo?.name ?? load.siloId,
    grain: silo?.grain,
    buyer: contract?.buyer ?? "destino",
    place: contract?.place ?? contract?.city,
    lat: contract?.lat,
    lon: contract?.lon,
    plannedT: load.plannedT,
    day: load.day,
    period: load.period,
    driverName: driver?.name,
    vehicle: driver ? `${driver.vehicle.type} ${driver.vehicle.plate}` : undefined,
    status: load.status,
    note: load.note,
  };
}

/** grava (ou atualiza) o link da carga no banco; chamado pelo logisticsStore a cada mudança */
export async function publishLoadLink(load: Load) {
  if (!supabase || !load.token) return;
  const farmId = currentFarmId();
  if (!farmId) return;
  const expires = new Date(`${addDays(load.day, LINK_DAYS)}T23:59:59`);
  await supabase.from("load_links").upsert({ token: load.token, farm_id: farmId, load_id: load.id, summary: summarize(load), expires_at: expires.toISOString() }, { onConflict: "token" });
}

/**
 * Publica de uma vez o link de todas as cargas abertas (ao assinar a rota): assim as cargas que já
 * existiam antes do link (as de exemplo, as criadas no modo exemplo) também abrem no celular do motorista.
 */
export async function publishOpenLinks() {
  if (!supabase) return;
  const farmId = currentFarmId();
  if (!farmId) return;
  const rows = logisticsStore
    .get()
    .loads.filter((l) => l.token && l.status !== "entregue" && l.status !== "cancelada")
    .map((l) => ({ token: l.token as string, farm_id: farmId, load_id: l.id, summary: summarize(l), expires_at: new Date(`${addDays(l.day, LINK_DAYS)}T23:59:59`).toISOString() }));
  if (!rows.length) return;
  await supabase.from("load_links").upsert(rows, { onConflict: "token" });
}

interface RpcEvent {
  id: string;
  stage: Stage;
  at: number;
  lat?: number | null;
  lon?: number | null;
  note?: string | null;
  ticketNo?: string | null;
  netT?: number | string | null;
}
interface RpcPosition {
  at: number;
  lat: number;
  lon: number;
  speed?: number | null;
  accuracy?: number | null;
}
interface RpcLoad {
  token: string;
  loadId: string;
  summary: LoadSummary;
  expiresAt?: string;
  events: RpcEvent[] | null;
  position: RpcPosition | null;
}

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? undefined : Number(v));

function fromRpc(data: RpcLoad): DriverLoad {
  return {
    token: data.token,
    loadId: data.loadId,
    summary: data.summary,
    expiresAt: data.expiresAt ? new Date(data.expiresAt).getTime() : undefined,
    events: (data.events ?? []).map((e) => ({ id: e.id, loadId: data.loadId, stage: e.stage, at: Number(e.at), lat: num(e.lat), lon: num(e.lon), note: e.note ?? undefined, ticketNo: e.ticketNo ?? undefined, netT: num(e.netT) })),
    position: data.position ? { loadId: data.loadId, at: Number(data.position.at), lat: data.position.lat, lon: data.position.lon, speed: num(data.position.speed), accuracy: num(data.position.accuracy) } : undefined,
  };
}

/** a carga do link; `null` quando não existe ou venceu */
export async function fetchDriverLoad(token: string): Promise<DriverLoad | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("driver_load", { p_token: token });
  if (error) throw new Error(error.message);
  return data ? fromRpc(data as RpcLoad) : null;
}

export interface DriverEventInput {
  stage: Stage;
  lat?: number;
  lon?: number;
  note?: string;
  ticketNo?: string;
  netT?: number;
}

/** o motorista marcou uma etapa; devolve a carga já atualizada */
export async function sendDriverEvent(token: string, input: DriverEventInput): Promise<DriverLoad> {
  if (!supabase) throw new Error("sem banco");
  const { data, error } = await supabase.rpc("driver_event", {
    p_token: token,
    p_stage: input.stage,
    p_lat: input.lat ?? null,
    p_lon: input.lon ?? null,
    p_note: input.note ?? null,
    p_ticket_no: input.ticketNo ?? null,
    p_net_t: input.netT ?? null,
  });
  if (error) throw new Error(error.message);
  return fromRpc(data as RpcLoad);
}

/** o motorista desfez a última etapa; devolve a carga já atualizada */
export async function sendDriverUndo(token: string): Promise<DriverLoad> {
  if (!supabase) throw new Error("sem banco");
  const { data, error } = await supabase.rpc("driver_undo", { p_token: token });
  if (error) throw new Error(error.message);
  return fromRpc(data as RpcLoad);
}

export async function sendDriverPosition(token: string, pos: { lat: number; lon: number; speed?: number; accuracy?: number }) {
  if (!supabase) return;
  const { error } = await supabase.rpc("driver_position", { p_token: token, p_lat: pos.lat, p_lon: pos.lon, p_speed: pos.speed ?? null, p_accuracy: pos.accuracy ?? null });
  if (error) throw new Error(error.message);
}

/* ---------- lado da fazenda: realtime → driverStore ---------- */

interface EventRow {
  id: string;
  load_id: string;
  stage: Stage;
  at: string;
  lat: number | null;
  lon: number | null;
  note: string | null;
  ticket_no: string | null;
  net_t: number | string | null;
}
interface PositionRow {
  load_id: string;
  at: string;
  lat: number;
  lon: number;
  speed: number | null;
  accuracy: number | null;
}

const eventFromRow = (r: EventRow): LoadEvent => ({ id: r.id, loadId: r.load_id, stage: r.stage, at: new Date(r.at).getTime(), lat: r.lat ?? undefined, lon: r.lon ?? undefined, note: r.note ?? undefined, ticketNo: r.ticket_no ?? undefined, netT: num(r.net_t) });
const positionFromRow = (r: PositionRow): LoadPosition => ({ loadId: r.load_id, at: new Date(r.at).getTime(), lat: r.lat, lon: r.lon, speed: r.speed ?? undefined, accuracy: r.accuracy ?? undefined });

/** lê tudo da fazenda uma vez e põe no store (troca os dados de exemplo) */
async function pullRoute(farmId: string) {
  if (!supabase) return;
  const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const [ev, pos] = await Promise.all([
    supabase.from("load_events").select("id, load_id, stage, at, lat, lon, note, ticket_no, net_t").eq("farm_id", farmId).order("at"),
    supabase.from("load_positions").select("load_id, at, lat, lon, speed, accuracy").eq("farm_id", farmId).gte("at", since).order("at"),
  ]);
  if (ev.error) throw new Error(ev.error.message);
  if (pos.error) throw new Error(pos.error.message);
  replaceDriverData({ events: ((ev.data ?? []) as EventRow[]).map(eventFromRow), positions: ((pos.data ?? []) as PositionRow[]).map(positionFromRow) });
}

/**
 * Assina as etapas e posições da fazenda. Uma etapa nova do motorista também anda a situação da
 * carga aqui na fazenda (`addEvent`), que por sua vez sobe para `farm_state` pelo sync normal.
 * Devolve a função que desliga.
 */
export function subscribeRoute(farmId: string, onChange?: () => void): () => void {
  if (!supabase) return () => undefined;
  const client = supabase;
  let alive = true;
  const seen = new Set<string>();
  void pullRoute(farmId)
    .then(() => {
      if (alive) onChange?.();
    })
    .catch(() => undefined);
  void publishOpenLinks().catch(() => undefined);
  const channel = client
    .channel(`rota:${farmId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "load_events", filter: `farm_id=eq.${farmId}` }, (payload) => {
      const row = payload.new as EventRow;
      if (seen.has(row.id)) return;
      seen.add(row.id);
      const e = eventFromRow(row);
      addEvent({ loadId: e.loadId, stage: e.stage, at: e.at, lat: e.lat, lon: e.lon, note: e.note, ticketNo: e.ticketNo, netT: e.netT });
      onChange?.();
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "load_events" }, (payload) => {
      const old = payload.old as Partial<EventRow>;
      if (old.id) removeEvent(old.id);
      else void pullRoute(farmId).catch(() => undefined);
      onChange?.();
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "load_positions", filter: `farm_id=eq.${farmId}` }, (payload) => {
      addPosition(positionFromRow(payload.new as PositionRow));
      onChange?.();
    })
    .subscribe();
  return () => {
    alive = false;
    void client.removeChannel(channel);
  };
}

/** liga o realtime da rota enquanto a tela estiver aberta (só com banco e fazenda prontos) */
export function useLiveRoute() {
  useEffect(() => {
    if (!isLive()) return;
    let off: (() => void) | undefined;
    const start = () => {
      off?.();
      off = undefined;
      const id = currentFarmId();
      if (id) off = subscribeRoute(id);
    };
    start();
    const unsub = subscribeFarm(start);
    return () => {
      unsub();
      off?.();
    };
  }, []);
}
