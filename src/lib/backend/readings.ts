/**
 * Leituras de verdade: busca no banco a última leitura por ponto, o histórico de 30 dias e o ar
 * de cada silo, monta `LiveData` e entrega em `setLive()`. Quem lê (siloData) não sabe de onde veio.
 *
 * Ao vivo a LISTA de silos também é a do banco (`silos` + `cables`): a cada leitura, monta os silos
 * com `buildSilo` e troca a lista do app (`setSilos`), então os seis silos de exemplo do código nunca
 * aparecem com o banco ligado; o que não está cadastrado no banco não existe na tela.
 *
 * Mapeamento de ids: o silo do banco tem `code` igual ao id do exemplo quando bate ("silo-a");
 * senão vira "silo-<code>". Cabo pela ordem da posição; ponto pela ordem da altura.
 */
import { buildSilo, SEED_SILO_IDS, silos as currentSilos, setSilos, subscribeSilos, type Silo } from "@/data/siloData";
import { siloStore } from "@/lib/siloStore";
import { pointKey, setLive, type LiveAir, type LiveData, type LivePoint, type LiveSample } from "./live";
import { setBackendStatus } from "./status";
import { friendlyError, supabase } from "./supabase";

/** de quanto em quanto tempo busca a última leitura */
export const READINGS_EVERY_MS = 60_000;
/** o histórico muda devagar: busca a cada 15 min */
export const HISTORY_EVERY_MS = 15 * 60_000;
export const HISTORY_DAYS = 30;
/** bloco do histórico em horas (30 dias ÷ 6 h = 120 amostras por ponto) */
export const HISTORY_STEP_HOURS = 6;

export interface DbSilo {
  id: string;
  code: string;
}
/** o cadastro completo do silo, para montar a lista do app */
export interface DbSiloFull extends DbSilo {
  name: string;
  grain: string;
  capacity_t: number | string;
  height_m: number | string;
  diameter_m: number | string;
}
export interface DbCable {
  id: string;
  silo_id: string;
  position: number;
}
export interface DbPoint {
  id: string;
  silo_id: string;
  cable_id: string;
  height_m: number;
}
export interface LastReadingRow {
  point_id: string;
  at: string;
  temp: number;
  co2: number | null;
  moisture: number | null;
}
export interface HistoryRow {
  point_id: string;
  /** [[epoch_ms, temp], …] do mais antigo ao mais novo */
  samples: [number, number][] | null;
}
export interface GasRow {
  point_id: string;
  /** [[epoch_ms, umidade, co2], …] nos mesmos blocos do histórico de temperatura */
  samples: [number, number | null, number | null][] | null;
}
export interface AirHistoryRow {
  silo_code: string;
  /** [[epoch_ms, co2, temp_dentro, umidade_dentro, temp_fora], …] */
  samples: [number, number | null, number | null, number | null, number | null][] | null;
}
export interface AirRow {
  silo_code: string;
  at: string;
  co2: number | null;
  temp_in: number | null;
  humidity_in: number | null;
  temp_out: number | null;
}

/** id do silo na plataforma a partir do código do banco */
export function mapSiloId(code: string, knownIds: readonly string[]): string {
  const c = code.trim();
  return knownIds.includes(c) || c.startsWith("silo-") ? c : `silo-${c}`;
}

export interface PointAddress {
  siloId: string;
  cableIndex: number;
  pointIndex: number;
}

/** endereço (silo, cabo, ponto) de cada ponto do banco, pela ordem de posição e de altura */
export function indexPoints(silos: DbSilo[], cables: DbCable[], points: DbPoint[], knownIds: readonly string[]): Record<string, PointAddress> {
  const siloId = new Map(silos.map((s) => [s.id, mapSiloId(s.code, knownIds)]));

  const cableIndex = new Map<string, number>();
  for (const s of silos) {
    cables
      .filter((c) => c.silo_id === s.id)
      .sort((a, b) => a.position - b.position)
      .forEach((c, i) => cableIndex.set(c.id, i));
  }

  const out: Record<string, PointAddress> = {};
  const byCable = new Map<string, DbPoint[]>();
  for (const p of points) {
    const list = byCable.get(p.cable_id) ?? [];
    list.push(p);
    byCable.set(p.cable_id, list);
  }
  for (const [cableId, list] of byCable) {
    const ci = cableIndex.get(cableId);
    const cable = cables.find((c) => c.id === cableId);
    const sid = cable ? siloId.get(cable.silo_id) : undefined;
    if (ci === undefined || !sid) continue;
    list
      .sort((a, b) => Number(a.height_m) - Number(b.height_m))
      .forEach((p, pi) => {
        out[p.id] = { siloId: sid, cableIndex: ci, pointIndex: pi };
      });
  }
  return out;
}

const num = (v: unknown): number | undefined => (v === null || v === undefined ? undefined : Number(v));

export interface BuildInput {
  silos: DbSilo[];
  cables: DbCable[];
  points: DbPoint[];
  last: LastReadingRow[];
  history: HistoryRow[];
  air: AirRow[];
  gas?: GasRow[];
  airHistory?: AirHistoryRow[];
  knownIds: readonly string[];
  fetchedAt: number;
}

/** monta o `LiveData` a partir das linhas do banco (função pura) */
export function buildLiveData(input: BuildInput): LiveData {
  const address = indexPoints(input.silos, input.cables, input.points, input.knownIds);
  const history = new Map(input.history.map((h) => [h.point_id, h.samples ?? []]));

  const gas = new Map((input.gas ?? []).map((g) => [g.point_id, new Map((g.samples ?? []).map((s) => [Number(s[0]), s]))]));

  const points: Record<string, LivePoint> = {};
  for (const r of input.last) {
    const a = address[r.point_id];
    if (!a) continue;
    const at = Date.parse(r.at);
    if (!Number.isFinite(at)) continue;
    const samples: LiveSample[] = (history.get(r.point_id) ?? [])
      .map(([t, temp]) => {
        const g = gas.get(r.point_id)?.get(Number(t));
        return { at: Number(t), temp: Number(temp), moisture: num(g?.[1]), co2: num(g?.[2]) };
      })
      .filter((s) => Number.isFinite(s.at) && Number.isFinite(s.temp))
      .sort((x, y) => x.at - y.at);
    points[pointKey(a.siloId, a.cableIndex, a.pointIndex)] = {
      at,
      temp: Number(r.temp),
      co2: num(r.co2),
      moisture: num(r.moisture),
      history: samples,
    };
  }

  const air: Record<string, LiveAir> = {};
  for (const row of input.air) {
    const at = Date.parse(row.at);
    const co2 = num(row.co2);
    const tempIn = num(row.temp_in);
    const humidityIn = num(row.humidity_in);
    const tempOut = num(row.temp_out);
    // sem as quatro medidas o ar fica no exemplo, em vez de mostrar zero
    if (!Number.isFinite(at) || co2 === undefined || tempIn === undefined || humidityIn === undefined || tempOut === undefined) continue;
    air[mapSiloId(row.silo_code, input.knownIds)] = { at, co2, tempIn, humidityIn, tempOut };
  }

  const airHistory: Record<string, LiveAir[]> = {};
  for (const row of input.airHistory ?? []) {
    airHistory[mapSiloId(row.silo_code, input.knownIds)] = (row.samples ?? []).flatMap(([at, co2, tempIn, humidityIn, tempOut]) =>
      co2 === null || tempIn === null || humidityIn === null || tempOut === null ? [] : [{ at: Number(at), co2: Number(co2), tempIn: Number(tempIn), humidityIn: Number(humidityIn), tempOut: Number(tempOut) }],
    );
  }

  return { points, air, airHistory, fetchedAt: input.fetchedAt };
}

/* ---------- a lista de silos vem do banco ---------- */

/** a cada silo do banco, um `Silo` do app; sem nível informado, conta como cheio e armazenando (todo sensor vale) */
export function dbSiloList(rows: DbSiloFull[], cables: DbCable[], knownIds: readonly string[]): Silo[] {
  return [...rows]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((r) => {
      const height = Number(r.height_m) || 1;
      const n = cables.filter((c) => c.silo_id === r.id).length;
      const id = mapSiloId(r.code, knownIds);
      return buildSilo(id, {
        name: r.name,
        grain: r.grain,
        capacityT: Number(r.capacity_t) || 0,
        height,
        diameter: Number(r.diameter_m) || 1,
        level: height,
        cables: n === 1 || n === 3 || n === 5 ? n : n <= 1 ? 1 : n <= 3 ? 3 : 5,
        state: "armazenando",
        custom: !SEED_SILO_IDS.includes(id),
      });
    });
}

const signature = (list: readonly Silo[]) => list.map((s) => [s.id, s.name, s.grain, s.capacityT, s.height, s.diameter, s.cables.length].join("|")).join(";");

/** a lista que o banco mandou por último; enquanto existir, é ela que vale na tela */
let dbSilos: Silo[] | undefined;
let applying = false;

function enforceDbSilos() {
  if (!dbSilos || applying) return;
  if (signature(currentSilos) === signature(dbSilos)) return;
  applying = true;
  try {
    setSilos(dbSilos);
  } finally {
    applying = false;
  }
}

// se algo do app repõe os silos de exemplo (ex.: cadastro local), a lista do banco volta na hora
subscribeSilos(enforceDbSilos);

/** garante que cada silo do banco tem estado/nível no documento `silos` (senão não dá para editar) */
function ensureSiloDocs(list: Silo[]) {
  const doc = siloStore.get();
  const missing = list.filter((s) => !doc[s.id]);
  if (!missing.length) return;
  siloStore.set((all) => ({ ...all, ...Object.fromEntries(missing.map((s) => [s.id, { state: s.state, level: s.level, aerating: false, care: {} }])) }));
}

/* ---------- busca no banco ---------- */

let timer: ReturnType<typeof setInterval> | undefined;
let farm: string | undefined;
let historyCache: { at: number; rows: HistoryRow[] } | undefined;
/** ar e gases do passado: vêm depois da primeira tela, para não atrasar a abertura */
let extrasCache: { gas: GasRow[]; air: AirHistoryRow[] } | undefined;
let inFlight = false;

async function fetchRows<T>(promise: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await promise;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

/** busca tudo uma vez e entrega em `setLive`; devolve se deu certo */
export async function refreshReadings(): Promise<boolean> {
  if (!supabase || !farm || inFlight) return false;
  inFlight = true;
  const farmId = farm;
  try {
    const silos = await fetchRows<DbSiloFull>(supabase.from("silos").select("id, code, name, grain, capacity_t, height_m, diameter_m").eq("farm_id", farmId));
    const siloIds = silos.map((s) => s.id);
    const now = Date.now();
    const staleHistory = !historyCache || now - historyCache.at > HISTORY_EVERY_MS;
    const none = Promise.resolve([]);
    const [cables, points, last, air, history] = await Promise.all([
      siloIds.length ? fetchRows<DbCable>(supabase.from("cables").select("id, silo_id, position").in("silo_id", siloIds)) : (none as Promise<DbCable[]>),
      siloIds.length ? fetchRows<DbPoint>(supabase.from("points").select("id, silo_id, cable_id, height_m").in("silo_id", siloIds)) : (none as Promise<DbPoint[]>),
      fetchRows<LastReadingRow>(supabase.rpc("last_readings", { p_farm: farmId })),
      fetchRows<AirRow>(supabase.rpc("last_air", { p_farm: farmId })),
      staleHistory ? fetchRows<HistoryRow>(supabase.rpc("readings_history", { p_farm: farmId, p_days: HISTORY_DAYS, p_step_hours: HISTORY_STEP_HOURS })) : undefined,
      docsReady,
    ]);
    if (farm !== farmId) return false;
    if (history) historyCache = { at: now, rows: history };

    const knownIds = currentSilos.map((s) => s.id);
    // a lista de silos da tela passa a ser a do banco (e fica assim enquanto estiver ao vivo)
    dbSilos = dbSiloList(silos, cables, knownIds);
    enforceDbSilos();
    ensureSiloDocs(dbSilos);
    const show = () => setLive(buildLiveData({ silos, cables, points, last, history: historyCache?.rows ?? [], air, gas: extrasCache?.gas, airHistory: extrasCache?.air, knownIds, fetchedAt: now }));
    show();
    setBackendStatus({ lastSyncAt: now, error: undefined });
    if (staleHistory) {
      // banco sem o 09_historico.sql: os gráficos do ar dizem que não há histórico, o resto segue igual
      const [gas, airHistory] = await Promise.all([
        fetchRows<GasRow>(supabase.rpc("gas_history", { p_farm: farmId, p_days: HISTORY_DAYS, p_step_hours: HISTORY_STEP_HOURS })).catch(() => []),
        fetchRows<AirHistoryRow>(supabase.rpc("air_history", { p_farm: farmId, p_days: HISTORY_DAYS })).catch(() => []),
      ]);
      if (farm !== farmId) return false;
      extrasCache = { gas, air: airHistory };
      show();
    }
    return true;
  } catch (e) {
    // fica na tela a última leitura boa (com a hora dela); nunca volta para números de exemplo
    if (farm === farmId) setBackendStatus({ error: friendlyError(e, "Não deu para ler as leituras do banco.") });
    return false;
  } finally {
    inFlight = false;
  }
}

/** os documentos da fazenda já chegaram? as leituras vêm em paralelo, mas só entram na tela depois deles */
let docsReady: Promise<unknown> | undefined;

/** começa a buscar as leituras da fazenda: agora e a cada minuto */
export function startReadings(farmId: string, ready?: Promise<unknown>) {
  stopReadings();
  farm = farmId;
  docsReady = ready;
  void refreshReadings();
  timer = setInterval(() => void refreshReadings(), READINGS_EVERY_MS);
}

/** para de buscar e volta ao exemplo */
export function stopReadings() {
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
  farm = undefined;
  historyCache = undefined;
  extrasCache = undefined;
  docsReady = undefined;
  dbSilos = undefined;
  setLive(undefined);
}
