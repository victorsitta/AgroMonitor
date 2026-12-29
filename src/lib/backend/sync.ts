/**
 * Sincronização dos stores com o banco (`farm_state`): um documento JSON por store, com versão.
 *
 * Ao entrar: descobre a fazenda do usuário (ou cria "Minha fazenda" com ele de dono) e puxa cada
 * documento que existe (substitui o local). O que NÃO existe no servidor fica vazio: nada de
 * exemplo sobe do navegador; a primeira mudança do produtor é que cria o documento. Depois, cada
 * `set()` de um store vira uma gravação com atraso de 600 ms e versão +1; se o servidor já passou
 * da versão conhecida, puxa em vez de sobrescrever. Um canal realtime traz o que outra pessoa
 * gravou (`farm_state`) e avisa quando a central falou (`gateways`), para reler as leituras na hora.
 * Sem banco (`isLive()` falso), nada aqui roda.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { allStores, setCreatedHook, setResetHook, setSyncHook, type Store } from "@/lib/store";
import { refreshReadings, startReadings, stopReadings } from "./readings";
import { setBackendStatus } from "./status";
import { friendlyError, isLive, supabase } from "./supabase";
import { debounce, decideOnChange, decideOnOpen, nextVersion, type Debounced } from "./syncLogic";

export interface SyncUser {
  id: string;
  email?: string | null;
}

export interface Farm {
  id: string;
  name: string;
}

export const SYNC_DEBOUNCE_MS = 600;
/** a central mandou leituras: espera um pouco e relê (vários silos chegam em sequência) */
export const READINGS_REFRESH_DEBOUNCE_MS = 1500;
export const DEFAULT_FARM_NAME = "Minha fazenda";
/** a fazenda que o admin da plataforma escolheu ver como se fosse o cliente (id, neste navegador) */
export const ADMIN_FARM_KEY = "agromonitor_admin_farm";

export interface SyncOptions {
  /** quem entrou é admin da plataforma: vê a fazenda escolhida e não ganha "Minha fazenda" */
  admin?: boolean;
}

/** onde a abertura da fazenda está: parada, abrindo, pronta ou (admin) sem fazenda para abrir */
export type FarmPhase = "parado" | "abrindo" | "pronta" | "sem-fazenda";

interface StateRow {
  key: string;
  data: unknown;
  version: number;
}

let farm: Farm | undefined;
let phase: FarmPhase = "parado";
/** a fazenda aberta veio da escolha do admin (e não de ele ser membro)? */
let viewingAsAdmin = false;
let lastUser: SyncUser | undefined;
let lastOptions: SyncOptions = {};
/** última versão do servidor que conhecemos, por documento */
const known: Record<string, number> = {};
const pending: Record<string, Debounced<[]>> = {};
/** sobe a cada start/stop para ignorar respostas atrasadas */
let session = 0;
let channel: RealtimeChannel | undefined;
let readingsRefresh: Debounced<[]> | undefined;
const farmListeners = new Set<() => void>();

export const currentFarm = () => farm;
export const currentFarmId = () => farm?.id;
export const currentFarmPhase = () => phase;
/** a fazenda aberta é a que o admin escolheu ver (mostra a faixa "como admin") */
export const isViewingAsAdmin = () => viewingAsAdmin;

/** avisa quando a fazenda fica pronta ou some (para as telas que leem o banco direto) */
export function subscribeFarm(fn: () => void) {
  farmListeners.add(fn);
  return () => {
    farmListeners.delete(fn);
  };
}
const notifyFarm = () => farmListeners.forEach((l) => l());
const setFarm = (next: Farm | undefined) => {
  farm = next;
  setBackendStatus({ farmName: next?.name });
  notifyFarm();
};
const setPhase = (next: FarmPhase) => {
  if (phase === next) return;
  phase = next;
  notifyFarm();
};

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

/** a fazenda que o admin escolheu neste navegador */
export function adminFarmId(): string | undefined {
  try {
    return localStorage.getItem(ADMIN_FARM_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}
function writeAdminFarm(id: string | undefined) {
  try {
    if (id) localStorage.setItem(ADMIN_FARM_KEY, id);
    else localStorage.removeItem(ADMIN_FARM_KEY);
  } catch {
    // sem localStorage: vale só nesta visita
  }
}

/**
 * A primeira fazenda em que o usuário é membro ativo, se houver. `userId` só para o admin:
 * a regra do banco deixa o admin ler a equipe de todas as fazendas, então sem o filtro a primeira
 * linha de qualquer fazenda viria como se fosse dele.
 */
async function findMemberFarm(userId?: string): Promise<Farm | undefined> {
  if (!supabase) throw new Error("sem banco");
  // convites feitos para este e-mail viram membro ativo
  await supabase.rpc("claim_invites");

  let query = supabase.from("farm_members").select("farm_id, farms(name)").eq("status", "ativo");
  if (userId) query = query.eq("user_id", userId);
  const { data, error } = await query.order("created_at").limit(1).maybeSingle();
  fail(error);
  if (!data) return undefined;
  const row = data as { farm_id: string; farms: { name: string } | { name: string }[] | null };
  const f = Array.isArray(row.farms) ? row.farms[0] : row.farms;
  return { id: row.farm_id, name: f?.name ?? DEFAULT_FARM_NAME };
}

/** a primeira fazenda em que o usuário é membro ativo; se não houver, cria uma com ele de dono */
async function findOrCreateFarm(): Promise<Farm> {
  if (!supabase) throw new Error("sem banco");
  const found = await findMemberFarm();
  if (found) return found;
  const created = await supabase.rpc("create_farm", { p_name: DEFAULT_FARM_NAME });
  fail(created.error);
  return { id: String(created.data), name: DEFAULT_FARM_NAME };
}

/**
 * A fazenda do admin: a escolhida neste navegador (se o banco ainda a conhece), senão uma em que
 * ele é membro; nunca cria "Minha fazenda". Sem nenhuma, devolve undefined e a tela vai para /admin.
 */
async function findAdminFarm(userId: string): Promise<Farm | undefined> {
  if (!supabase) throw new Error("sem banco");
  const chosen = adminFarmId();
  if (chosen) {
    const { data, error } = await supabase.rpc("admin_farm", { p_farm: chosen });
    const detail = data as { farm?: { id: string; name: string } } | null;
    if (!error && detail?.farm) {
      viewingAsAdmin = true;
      return { id: detail.farm.id, name: detail.farm.name };
    }
    // a fazenda sumiu (apagada) ou o banco não respondeu: esquece a escolha
    writeAdminFarm(undefined);
  }
  viewingAsAdmin = false;
  return findMemberFarm(userId);
}

/** lê um documento do servidor e põe no store; devolve se existia */
async function pullOne(store: Store<unknown>, farmId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.from("farm_state").select("key, data, version").eq("farm_id", farmId).eq("key", store.key).maybeSingle();
  fail(error);
  if (!data) return false;
  const row = data as StateRow;
  known[store.key] = row.version;
  store.replace(row.data);
  return true;
}

/** grava o estado local como primeira versão (a primeira mudança do produtor); se alguém chegou antes, puxa */
async function insertOne(store: Store<unknown>, farmId: string) {
  if (!supabase) return;
  const { error } = await supabase.from("farm_state").insert({ farm_id: farmId, key: store.key, data: store.get(), version: 1 });
  if (error) {
    if (error.code === "23505") {
      await pullOne(store, farmId);
      return;
    }
    throw new Error(error.message);
  }
  known[store.key] = 1;
}

/** ao entrar: o que existe no servidor manda; o que não existe fica vazio (nunca sobe o exemplo) */
async function pullAll(farmId: string) {
  if (!supabase) return;
  const { data, error } = await supabase.from("farm_state").select("key, data, version").eq("farm_id", farmId);
  fail(error);
  const rows = new Map(((data ?? []) as StateRow[]).map((r) => [r.key, r]));
  for (const store of allStores()) {
    const row = rows.get(store.key);
    if (decideOnOpen(row) === "puxar" && row) {
      known[store.key] = row.version;
      store.replace(row.data);
    } else {
      // sem documento no banco: o cache deste navegador também não vale
      delete known[store.key];
      store.replace(store.empty());
    }
  }
}

/** store que nasceu depois do pullAll (módulo carregado mais tarde): puxa só ele; sem documento, fica vazio */
async function pullLate(store: Store<unknown>, farmId: string, mySession: number) {
  try {
    const had = await pullOne(store, farmId);
    if (mySession !== session) return;
    if (!had) {
      delete known[store.key];
      store.replace(store.empty());
    }
  } catch (e) {
    if (mySession === session) setBackendStatus({ error: friendlyError(e, "Não deu para ler a fazenda no banco.") });
  }
}

/** "voltar ao exemplo" ao vivo: relê tudo do banco (os stores já foram esvaziados pelo resetDemo) */
async function repull() {
  if (!farm) return;
  const mySession = session;
  try {
    await pullAll(farm.id);
    if (mySession === session) setBackendStatus({ lastSyncAt: Date.now(), error: undefined });
  } catch (e) {
    if (mySession === session) setBackendStatus({ error: friendlyError(e, "Não deu para reler a fazenda no banco.") });
  }
}

/** grava um store em cima da versão conhecida; se o servidor avançou, puxa */
async function pushOne(store: Store<unknown>, farmId: string, mySession: number) {
  if (!supabase) return;
  try {
    const v = known[store.key];
    if (v === undefined) {
      await insertOne(store, farmId);
    } else {
      const next = nextVersion(v);
      const { data, error } = await supabase
        .from("farm_state")
        .update({ data: store.get(), version: next, updated_at: new Date().toISOString() })
        .eq("farm_id", farmId)
        .eq("key", store.key)
        .eq("version", v)
        .select("version");
      fail(error);
      if (mySession !== session) return;
      if (!data || (data as StateRow[]).length === 0) {
        // outra pessoa gravou antes: a versão do servidor manda
        const { data: cur } = await supabase.from("farm_state").select("version").eq("farm_id", farmId).eq("key", store.key).maybeSingle();
        const server = cur as { version: number } | null;
        if (decideOnChange(v, server) === "puxar") await pullOne(store, farmId);
        else await insertOne(store, farmId);
      } else {
        known[store.key] = next;
      }
    }
    if (mySession === session) setBackendStatus({ lastSyncAt: Date.now(), error: undefined });
  } catch (e) {
    if (mySession === session) setBackendStatus({ error: friendlyError(e, "Não deu para salvar no banco. Suas mudanças ficam neste navegador.") });
  }
}

/** chegou pelo realtime um documento gravado por outra pessoa: entra se for mais novo que o que conhecemos */
export function applyRemoteState(row: Partial<StateRow> | null | undefined): boolean {
  if (!row || typeof row.key !== "string" || typeof row.version !== "number") return false;
  const store = allStores().find((s) => s.key === row.key);
  if (!store) return false;
  const v = known[row.key];
  if (v !== undefined && row.version <= v) return false;
  known[row.key] = row.version;
  store.replace(row.data);
  setBackendStatus({ lastSyncAt: Date.now(), error: undefined });
  return true;
}

/** abre o canal realtime da fazenda: documentos de outras pessoas e "a central falou" */
function openChannel(farmId: string) {
  if (!supabase || typeof supabase.channel !== "function") return;
  readingsRefresh = debounce(() => void refreshReadings(), READINGS_REFRESH_DEBOUNCE_MS);
  channel = supabase
    .channel(`fazenda:${farmId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "farm_state", filter: `farm_id=eq.${farmId}` }, (payload) => {
      applyRemoteState(payload.new as Partial<StateRow>);
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "gateways", filter: `farm_id=eq.${farmId}` }, () => {
      readingsRefresh?.call();
    })
    .subscribe();
}

function closeChannel() {
  readingsRefresh?.cancel();
  readingsRefresh = undefined;
  if (channel && supabase) void supabase.removeChannel(channel);
  channel = undefined;
}

/** grava agora tudo o que está esperando (ao sair da página) */
export function flushSync() {
  Object.values(pending).forEach((d) => d.flush());
}

const onHide = () => {
  if (document.visibilityState === "hidden") flushSync();
};

/**
 * Liga a sincronização para o usuário que entrou; resolve quando a fazenda está pronta.
 * Admin (`options.admin`): abre a fazenda escolhida (ou uma em que é membro) e, sem nenhuma,
 * resolve undefined com a fase "sem-fazenda" em vez de criar "Minha fazenda".
 */
export async function startSync(user: SyncUser, options: SyncOptions = {}): Promise<Farm | undefined> {
  if (!isLive()) return undefined;
  const mySession = ++session;
  lastUser = user;
  lastOptions = options;
  setPhase("abrindo");
  setBackendStatus({ mode: "ao-vivo", error: undefined });
  try {
    const found = options.admin ? await findAdminFarm(user.id) : await findOrCreateFarm();
    if (mySession !== session) return undefined;
    if (!found) {
      setPhase("sem-fazenda");
      return undefined;
    }
    setFarm(found);
    // documentos e leituras ao mesmo tempo: a tela abre na metade da espera
    let docsDone = () => {};
    startReadings(found.id, new Promise<void>((resolve) => (docsDone = resolve)));
    await pullAll(found.id);
    if (mySession !== session) return undefined;
    setPhase("pronta");

    setSyncHook((key) => {
      const store = allStores().find((s) => s.key === key);
      if (!store) return;
      pending[key] ??= debounce(() => void pushOne(store, found.id, mySession), SYNC_DEBOUNCE_MS);
      pending[key].call();
    });
    setResetHook(() => void repull());
    setCreatedHook((store) => void pullLate(store, found.id, mySession));
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onHide);
    setBackendStatus({ lastSyncAt: Date.now(), error: undefined });
    docsDone();
    openChannel(found.id);
    return found;
  } catch (e) {
    if (mySession === session) {
      setBackendStatus({ error: friendlyError(e, "Não deu para abrir a fazenda no banco.") });
      setPhase(farm ? "pronta" : "sem-fazenda");
    }
    return undefined;
  }
}

/**
 * O admin escolhe a fazenda que quer ver como cliente (ou sai dela, com undefined): guarda a
 * escolha neste navegador e religa a sincronização. Resolve com a fazenda aberta.
 */
export async function viewFarmAsAdmin(id: string | undefined): Promise<Farm | undefined> {
  writeAdminFarm(id);
  if (!lastUser || !isLive()) {
    viewingAsAdmin = false;
    return undefined;
  }
  stopSync();
  return startSync(lastUser, { ...lastOptions, admin: true });
}

/** desliga a sincronização (ao sair); o que estava esperando é gravado antes */
export function stopSync() {
  flushSync();
  session++;
  setSyncHook(undefined);
  setResetHook(undefined);
  setCreatedHook(undefined);
  Object.values(pending).forEach((d) => d.cancel());
  for (const k of Object.keys(pending)) delete pending[k];
  for (const k of Object.keys(known)) delete known[k];
  if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onHide);
  closeChannel();
  stopReadings();
  setFarm(undefined);
  viewingAsAdmin = false;
  setPhase("parado");
  setBackendStatus({ mode: isLive() ? "ao-vivo" : "exemplo", lastSyncAt: undefined, error: undefined });
}
