import { beforeEach, describe, expect, it, vi } from "vitest";

/* ---------- um banco de mentira: só rpc e upsert ---------- */
const fake = vi.hoisted(() => {
  const rpcs: { name: string; args?: Record<string, unknown> }[] = [];
  const upserts: { table: string; payload: unknown; opts?: unknown }[] = [];
  let rpcHandler: (name: string, args?: Record<string, unknown>) => { data?: unknown; error?: { message: string } | null } = () => ({ data: null, error: null });
  const supabase = {
    rpc: (name: string, args?: Record<string, unknown>) => {
      rpcs.push({ name, args });
      return Promise.resolve(rpcHandler(name, args));
    },
    from: (table: string) => ({
      upsert: (payload: unknown, opts?: unknown) => {
        upserts.push({ table, payload, opts });
        return Promise.resolve({ error: null });
      },
    }),
  };
  return {
    supabase,
    rpcs,
    upserts,
    setRpc: (h: typeof rpcHandler) => (rpcHandler = h),
    reset: () => {
      rpcs.length = 0;
      upserts.length = 0;
      rpcHandler = () => ({ data: null, error: null });
    },
  };
});

vi.mock("./supabase", () => ({ supabase: fake.supabase, isLive: () => true, friendlyError: (_e: unknown, f = "erro") => f }));
vi.mock("./sync", () => ({ currentFarmId: () => "farm-1", subscribeFarm: () => () => undefined }));

import { logisticsStore } from "@/lib/logisticsStore";
import { fetchDriverLoad, publishLoadLink, sendDriverEvent, sendDriverPosition, summarize } from "./driver";

describe("área do motorista no banco", () => {
  beforeEach(() => {
    fake.reset();
    logisticsStore.reset();
  });

  it("o resumo da carga junta fazenda, silo, destino, motorista e veículo", () => {
    const load = logisticsStore.get().loads.find((l) => l.id === "C-1046")!;
    const s = summarize(load);
    expect(s).toMatchObject({ loadId: "C-1046", farmName: "Fazenda Santa Luzia", siloName: "Silo E", buyer: "Cooperativa Vale Verde", place: "Uberaba, MG", lat: -19.7472, plannedT: 37, driverName: "Marcos Lima", vehicle: "Bitrem BRA2E19", status: "saiu" });
    expect(s.farmPhone).toBeTruthy();
  });

  it("publicar o link grava token, fazenda, carga, resumo e validade", async () => {
    const load = logisticsStore.get().loads.find((l) => l.id === "C-1049")!;
    await publishLoadLink(load);
    expect(fake.upserts).toHaveLength(1);
    const { table, payload, opts } = fake.upserts[0];
    expect(table).toBe("load_links");
    expect(payload).toMatchObject({ token: load.token, farm_id: "farm-1", load_id: "C-1049" });
    expect((payload as { summary: { buyer: string } }).summary.buyer).toBe("Cooperativa Vale Verde");
    expect(new Date((payload as { expires_at: string }).expires_at).getTime()).toBeGreaterThan(Date.now());
    expect(opts).toEqual({ onConflict: "token" });
  });

  it("carga do link: null quando vencido; senão converte eventos e posição", async () => {
    expect(await fetchDriverLoad("NAOEXISTE1")).toBeNull();
    fake.setRpc(() => ({
      data: {
        token: "MLIMA1046X",
        loadId: "C-1046",
        summary: { loadId: "C-1046", status: "saiu", buyer: "X" },
        expiresAt: "2030-01-01T00:00:00Z",
        events: [{ id: "e1", stage: "saiu", at: 1700000000000, lat: null, lon: null, note: null, ticketNo: null, netT: "36.8" }],
        position: { at: 1700000100000, lat: -20.5, lon: -47.9, speed: 62, accuracy: null },
      },
      error: null,
    }));
    const data = (await fetchDriverLoad("mlima1046x"))!;
    expect(fake.rpcs[1]).toEqual({ name: "driver_load", args: { p_token: "mlima1046x" } });
    expect(data.events[0]).toMatchObject({ id: "e1", loadId: "C-1046", stage: "saiu", at: 1700000000000, netT: 36.8, lat: undefined, note: undefined });
    expect(data.position).toMatchObject({ loadId: "C-1046", at: 1700000100000, lat: -20.5, speed: 62, accuracy: undefined });
    expect(data.expiresAt).toBe(new Date("2030-01-01T00:00:00Z").getTime());
  });

  it("marcar etapa e mandar posição chamam as funções certas; erro do banco vira exceção", async () => {
    fake.setRpc((name) => (name === "driver_event" ? { data: { token: "T", loadId: "C-1", summary: { status: "carregando" }, events: [], position: null }, error: null } : { data: null, error: null }));
    const out = await sendDriverEvent("T", { stage: "carregando", lat: -21, lon: -47 });
    expect(fake.rpcs[0]).toEqual({ name: "driver_event", args: { p_token: "T", p_stage: "carregando", p_lat: -21, p_lon: -47, p_note: null, p_ticket_no: null, p_net_t: null } });
    expect(out.loadId).toBe("C-1");

    await sendDriverPosition("T", { lat: -21, lon: -47, speed: 60 });
    expect(fake.rpcs[1]).toEqual({ name: "driver_position", args: { p_token: "T", p_lat: -21, p_lon: -47, p_speed: 60, p_accuracy: null } });

    fake.setRpc(() => ({ data: null, error: { message: "link não encontrado ou vencido" } }));
    await expect(sendDriverPosition("T", { lat: 0, lon: 0 })).rejects.toThrow("link não encontrado ou vencido");
  });
});
