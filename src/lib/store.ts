/**
 * Guarda-dados pequeno para a demonstração: fica na memória e no navegador (localStorage),
 * então o que o produtor muda sobrevive a recarregar a página.
 *
 * Dois modos:
 *  • exemplo (sem `VITE_SUPABASE_*`): cada store começa com o `seed()` da Fazenda Santa Luzia.
 *  • ao vivo (banco configurado): NADA de exemplo sai do navegador. Um store sincronizado começa
 *    "vazio" (`emptyFor`), o sync (`backend/sync.ts`) troca pelo que está em `farm_state` e, se o
 *    banco não tem o documento, a tela mostra o estado vazio até o produtor cadastrar algo.
 *    Os dados de exemplo ao vivo nascem no banco, por SQL (supabase/05_estado_de_exemplo.sql).
 *
 * Com o banco ligado, cada store vira um documento JSON em `farm_state`: o sync registra um gancho
 * aqui, recebe cada `set()` e devolve o que vem do servidor por `replace()`. Stores `local: true`
 * ficam só neste navegador nos dois modos.
 */
import { useSyncExternalStore } from "react";
import { isBackendConfigured } from "./backend/status";

/** versão dos dados de exemplo: mudar o formato de um seed pede um número novo */
export const DEMO_VERSION = 4;
const PREFIX = "agromonitor_demo_";
/** ao vivo o cache do navegador fica separado, para o exemplo nunca vazar para o banco */
const LIVE_PREFIX = "agromonitor_live_";

const stores: Store<unknown>[] = [];

export interface Store<T> {
  /** nome do documento (settings, silos, stock…) */
  key: string;
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  /** volta ao exemplo (exemplo) ou ao vazio (ao vivo, sem mandar para o banco) */
  reset: () => void;
  use: () => T;
  /** troca o estado com o que veio do servidor, sem mandar de volta */
  replace: (next: T) => void;
  /** o estado inicial ao vivo: o seed sem os itens de exemplo */
  empty: () => T;
  /** fica só neste navegador mesmo com o banco ligado */
  local: boolean;
}

export interface StoreOptions {
  /** não sincroniza com o banco (padrão: sincroniza) */
  local?: boolean;
}

/* ---------- modo ---------- */

let liveOverride: boolean | undefined;

/**
 * Os stores sincronizados estão no modo ao vivo? Vale o que `setStoresLive` mandou; senão, o banco
 * configurado. Nos testes (vitest) o padrão é exemplo, porque o .env.local do computador aponta
 * para o banco local e os testes dos stores contam com o seed.
 */
export function storesLive(): boolean {
  if (liveOverride !== undefined) return liveOverride;
  return isBackendConfigured() && !import.meta.env.VITEST;
}

/** força o modo (testes e scripts); `undefined` volta ao automático. Vale para stores criados depois. */
export function setStoresLive(on: boolean | undefined) {
  liveOverride = on;
}

/* ---------- o vazio de um store ---------- */

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Documentos cujo "vazio" a regra geral não acerta: são mapas por id (silo, módulo), que a regra
 * geral manteria com os itens do exemplo dentro.
 */
const EMPTY_BY_KEY: Record<string, () => unknown> = {
  silos: () => ({}),
  "silo-specs": () => ({}),
  equipment: () => ({ co2: {} }),
};

/**
 * O estado inicial ao vivo, derivado do seed: lista → lista vazia; objeto → cada chave de primeiro
 * nível que é lista vira `[]` e o resto fica (limites, conexão, avisos continuam com os padrões).
 */
export function emptyFor<T>(key: string, seed: T): T {
  const special = EMPTY_BY_KEY[key];
  if (special) return special() as T;
  if (Array.isArray(seed)) return [] as unknown as T;
  if (isPlainObject(seed)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(seed)) out[k] = Array.isArray(v) ? [] : v;
    return out as T;
  }
  return seed;
}

/* ---------- ganchos do sync ---------- */

type SyncHook = (key: string, data: unknown) => void;
let syncHook: SyncHook | undefined;
let resetHook: (() => void) | undefined;

/** quem sincroniza com o banco se registra aqui; `undefined` desliga */
export function setSyncHook(fn: SyncHook | undefined) {
  syncHook = fn;
}

/** ao vivo, "voltar ao exemplo" vira "reler do banco": o sync registra aqui o que fazer */
export function setResetHook(fn: (() => void) | undefined) {
  resetHook = fn;
}

type CreatedHook = (store: Store<unknown>) => void;
let createdHook: CreatedHook | undefined;

/**
 * Store sincronizado criado depois de o sync já ter puxado tudo (o módulo dele carregou mais tarde):
 * o sync registra aqui o que fazer, para puxar só esse documento na hora.
 */
export function setCreatedHook(fn: CreatedHook | undefined) {
  createdHook = fn;
}

/** todos os stores criados, para o sync puxar e gravar cada um */
export const allStores = (): Store<unknown>[] => stores.filter((s) => !s.local);

export function createStore<T>(key: string, seed: () => T, options: StoreOptions = {}): Store<T> {
  const local = Boolean(options.local);
  const listeners = new Set<() => void>();
  /** ao vivo e sincronizado: começa vazio e guarda num cache separado */
  const live = !local && storesLive();
  const storageKey = (live ? LIVE_PREFIX : PREFIX) + key;
  const empty = (): T => (live ? emptyFor(key, seed()) : seed());

  const load = (): T => {
    try {
      const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { v: number; data: T };
        if (saved.v === DEMO_VERSION) return saved.data;
      }
    } catch {
      // arquivo estragado: volta ao início
    }
    return empty();
  };

  let state = load();

  const persist = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ v: DEMO_VERSION, data: state }));
    } catch {
      // sem espaço ou sem localStorage: segue só na memória
    }
  };

  const notify = () => listeners.forEach((l) => l());

  const set = (next: T | ((prev: T) => T)) => {
    state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
    persist();
    notify();
    if (!local) syncHook?.(key, state);
  };

  const replace = (next: T) => {
    state = next;
    persist();
    notify();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  function useStore() {
    return useSyncExternalStore(subscribe, () => state);
  }

  // ao vivo, resetar não manda o exemplo para o banco: só limpa; o sync relê (ver resetDemo)
  const reset = () => (live ? replace(empty()) : set(seed()));

  const store: Store<T> = { key, get: () => state, set, reset, use: useStore, replace, empty, local };
  stores.push(store as Store<unknown>);
  if (!local) createdHook?.(store as Store<unknown>);
  return store;
}

/** volta tudo ao exemplo (botão em Configurações); ao vivo, limpa e relê do banco */
export function resetDemo() {
  stores.forEach((s) => s.reset());
  resetHook?.();
}

export const uid = () => Math.random().toString(36).slice(2, 9);
