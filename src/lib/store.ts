/**
 * Guarda-dados pequeno para a demonstração: fica na memória e no navegador (localStorage),
 * então o que o produtor muda sobrevive a recarregar a página. Quando o banco entrar,
 * cada store troca o `localStorage` por chamadas ao servidor sem mexer nas telas.
 */
import { useSyncExternalStore } from "react";

/** versão dos dados de exemplo: mudar o formato de um seed pede um número novo */
export const DEMO_VERSION = 3;
const PREFIX = "agromonitor_demo_";

const stores: { reset: () => void }[] = [];

export interface Store<T> {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  reset: () => void;
  use: () => T;
}

export function createStore<T>(key: string, seed: () => T): Store<T> {
  const storageKey = PREFIX + key;
  const listeners = new Set<() => void>();

  const load = (): T => {
    try {
      const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { v: number; data: T };
        if (saved.v === DEMO_VERSION) return saved.data;
      }
    } catch {
      // arquivo estragado: volta ao exemplo
    }
    return seed();
  };

  let state = load();

  const set = (next: T | ((prev: T) => T)) => {
    state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ v: DEMO_VERSION, data: state }));
    } catch {
      // sem espaço ou sem localStorage: segue só na memória
    }
    listeners.forEach((l) => l());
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

  const store: Store<T> = { get: () => state, set, reset: () => set(seed()), use: useStore };
  stores.push(store);
  return store;
}

/** volta tudo ao exemplo (botão em Configurações) */
export function resetDemo() {
  stores.forEach((s) => s.reset());
}

export const uid = () => Math.random().toString(36).slice(2, 9);
