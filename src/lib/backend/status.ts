/**
 * Situação da conexão com o banco, para a barra de cima e para Configurações › Conexão.
 * Sem `VITE_SUPABASE_URL` e a chave pública (`VITE_SUPABASE_PUBLISHABLE_KEY` ou `VITE_SUPABASE_ANON_KEY`) a plataforma roda com dados de exemplo.
 */
import { useSyncExternalStore } from "react";

export type BackendMode = "exemplo" | "ao-vivo";

export interface BackendStatus {
  mode: BackendMode;
  /** nome da fazenda vinda do banco, quando ao vivo */
  farmName?: string;
  /** última vez que o banco respondeu */
  lastSyncAt?: number;
  /** erro curto, em linguagem de produtor, quando algo falhou */
  error?: string;
}

let status: BackendStatus = { mode: "exemplo" };
const listeners = new Set<() => void>();

export const backendStatus = () => status;

export function setBackendStatus(patch: Partial<BackendStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

export function useBackendStatus(): BackendStatus {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => status,
  );
}

/** as variáveis do banco estão configuradas? (não quer dizer que já conectou) */
export const isBackendConfigured = () => Boolean(import.meta.env.VITE_SUPABASE_URL && (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY));
