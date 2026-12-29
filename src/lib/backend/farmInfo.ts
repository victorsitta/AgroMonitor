/**
 * O que Configurações › Conexão mostra do banco: os silos cadastrados (com a chave que a central
 * usa) e a central (quando falou por último, bateria, sinal, firmware).
 */
import { useCallback, useEffect, useState } from "react";
import { friendlyError, isLive, supabase } from "./supabase";
import { currentFarmId, subscribeFarm } from "./sync";

export interface DbSiloInfo {
  id: string;
  code: string;
  name: string;
  deviceKey: string;
}

export interface DbGateway {
  name: string;
  lastSeenAt?: number;
  battery?: number;
  signal?: number;
  firmware?: string;
}

/** esconde o meio da chave: 1a2b3c4d-····-····-····-9f8e */
export const maskKey = (key: string) => (key.length >= 12 ? `${key.slice(0, 8)}-····-····-····-${key.slice(-4)}` : "····");

export function useFarmInfo() {
  const [silos, setSilos] = useState<DbSiloInfo[]>([]);
  const [gateway, setGateway] = useState<DbGateway | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [farmId, setFarmId] = useState(currentFarmId());

  useEffect(() => subscribeFarm(() => setFarmId(currentFarmId())), []);

  /** relê silos e central; devolve a central lida (para quem chamou usar na hora) */
  const refresh = useCallback(async (): Promise<DbGateway | undefined> => {
    if (!supabase || !farmId) return undefined;
    setLoading(true);
    const [s, g] = await Promise.all([
      supabase.from("silos").select("id, code, name, device_key").eq("farm_id", farmId).order("code"),
      supabase.from("gateways").select("name, last_seen_at, battery, signal, firmware").eq("farm_id", farmId).order("created_at").limit(1).maybeSingle(),
    ]);
    setLoading(false);
    if (s.error || g.error) {
      setError(friendlyError(s.error ?? g.error, "Não deu para ler os silos do banco."));
      return undefined;
    }
    setError(undefined);
    setSilos(((s.data ?? []) as { id: string; code: string; name: string; device_key: string }[]).map((r) => ({ id: r.id, code: r.code, name: r.name, deviceKey: r.device_key })));
    const row = g.data as { name: string; last_seen_at: string | null; battery: number | null; signal: number | null; firmware: string | null } | null;
    const next: DbGateway | undefined = row
      ? {
          name: row.name,
          lastSeenAt: row.last_seen_at ? Date.parse(row.last_seen_at) : undefined,
          battery: row.battery ?? undefined,
          signal: row.signal ?? undefined,
          firmware: row.firmware ?? undefined,
        }
      : undefined;
    setGateway(next);
    return next;
  }, [farmId]);

  useEffect(() => {
    if (isLive() && farmId) void refresh();
  }, [farmId, refresh]);

  return { silos, gateway, loading, error, refresh, live: isLive() && Boolean(farmId) };
}
