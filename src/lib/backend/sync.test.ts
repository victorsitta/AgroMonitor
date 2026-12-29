import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { debounce, decideOnChange, decideOnOpen, nextVersion } from "./syncLogic";

/* ---------- um banco de mentira, só o que o sync usa ---------- */

interface Call {
  table: string;
  op: "select" | "insert" | "update" | "delete";
  payload?: unknown;
  filters: [string, unknown][];
  single: boolean;
}
type Result = { data?: unknown; error?: { message: string; code?: string } | null };

const fake = vi.hoisted(() => {
  const calls: Call[] = [];
  const rpcs: { name: string; args?: unknown }[] = [];
  let handler: (c: Call) => Result = () => ({ data: null, error: null });
  let rpcHandler: (name: string) => Result = () => ({ data: null, error: null });

  interface Builder extends PromiseLike<Result> {
    select: (cols?: string) => Builder;
    insert: (p: unknown) => Builder;
    update: (p: unknown) => Builder;
    delete: () => Builder;
    eq: (k: string, v: unknown) => Builder;
    in: (k: string, v: unknown) => Builder;
    order: (k: string) => Builder;
    limit: (n: number) => Builder;
    maybeSingle: () => Builder;
  }

  const from = (table: string): Builder => {
    const call: Call = { table, op: "select", filters: [], single: false };
    const b: Builder = {
      select: () => b,
      insert: (p) => ((call.op = "insert"), (call.payload = p), b),
      update: (p) => ((call.op = "update"), (call.payload = p), b),
      delete: () => ((call.op = "delete"), b),
      eq: (k, v) => (call.filters.push([k, v]), b),
      in: () => b,
      order: () => b,
      limit: () => b,
      maybeSingle: () => ((call.single = true), b),
      then: (res, rej) => {
        calls.push(call);
        return Promise.resolve(handler(call)).then(res, rej);
      },
    };
    return b;
  };

  type Handler = (payload: { new: unknown }) => void;
  const channels: { name: string; handlers: { table: string; fn: Handler }[]; removed: boolean }[] = [];
  const channel = (name: string) => {
    const ch = { name, handlers: [] as { table: string; fn: Handler }[], removed: false };
    channels.push(ch);
    // como no cliente de verdade, subscribe() devolve o próprio canal (removeChannel recebe ele)
    const api = {
      name,
      on: (_kind: string, opts: { table: string }, fn: Handler) => (ch.handlers.push({ table: opts.table, fn }), api),
      subscribe: () => api,
    };
    return api;
  };

  const supabase = {
    from,
    rpc: (name: string, args?: unknown) => {
      rpcs.push({ name, args });
      return Promise.resolve(rpcHandler(name));
    },
    channel,
    removeChannel: (ch: { name: string }) => {
      const found = channels.find((c) => c.name === ch.name);
      if (found) found.removed = true;
      return Promise.resolve("ok");
    },
  };

  return {
    supabase,
    calls,
    rpcs,
    channels,
    /** dispara um evento realtime da tabela em todos os canais abertos */
    emit: (table: string, row: unknown) => channels.filter((c) => !c.removed).forEach((c) => c.handlers.filter((h) => h.table === table).forEach((h) => h.fn({ new: row }))),
    setHandler: (h: typeof handler) => (handler = h),
    setRpc: (h: typeof rpcHandler) => (rpcHandler = h),
    reset: () => {
      calls.length = 0;
      rpcs.length = 0;
      channels.length = 0;
      handler = () => ({ data: null, error: null });
      rpcHandler = () => ({ data: null, error: null });
    },
  };
});

vi.mock("./supabase", () => ({
  supabase: fake.supabase,
  isLive: () => true,
  friendlyError: (_e: unknown, fallback = "erro") => fallback,
}));
const readingsMock = vi.hoisted(() => ({ startReadings: vi.fn(), stopReadings: vi.fn(), refreshReadings: vi.fn(() => Promise.resolve(true)) }));
vi.mock("./readings", () => readingsMock);

import { createStore, resetDemo, setStoresLive } from "@/lib/store";
import { backendStatus } from "./status";
import { ADMIN_FARM_KEY, adminFarmId, applyRemoteState, currentFarmPhase, isViewingAsAdmin, READINGS_REFRESH_DEBOUNCE_MS, startSync, stopSync, SYNC_DEBOUNCE_MS, viewFarmAsAdmin } from "./sync";

/* ---------- decisões puras ---------- */

describe("decisão puxar ou gravar", () => {
  it("ao abrir: o servidor manda quando existe; senão o store fica vazio (o exemplo nunca sobe sozinho)", () => {
    expect(decideOnOpen({ version: 3 })).toBe("puxar");
    expect(decideOnOpen(null)).toBe("vazio");
    expect(decideOnOpen(undefined)).toBe("vazio");
  });

  it("depois de mudar: grava se o servidor está na versão conhecida, puxa se ele avançou", () => {
    expect(decideOnChange(2, { version: 2 })).toBe("gravar");
    expect(decideOnChange(2, { version: 1 })).toBe("gravar");
    expect(decideOnChange(2, { version: 3 })).toBe("puxar");
    expect(decideOnChange(2, null)).toBe("gravar");
  });

  it("a próxima versão é sempre a conhecida + 1", () => {
    expect(nextVersion(0)).toBe(1);
    expect(nextVersion(7)).toBe(8);
    expect(nextVersion(-3)).toBe(1);
  });
});

describe("debounce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("junta chamadas seguidas numa só, com os últimos argumentos", () => {
    const fn = vi.fn();
    const d = debounce(fn, 600);
    d.call("a");
    d.call("b");
    vi.advanceTimersByTime(599);
    expect(fn).not.toHaveBeenCalled();
    expect(d.pending()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("b");
    expect(d.pending()).toBe(false);
  });

  it("flush roda na hora e cancel esquece", () => {
    const fn = vi.fn();
    const d = debounce(fn, 600);
    d.call(1);
    d.flush();
    expect(fn).toHaveBeenCalledWith(1);
    d.call(2);
    d.cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

/* ---------- o sync contra o banco de mentira ---------- */

const flushPromises = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe("sincronização com o banco", () => {
  const user = { id: "u1", email: "dono@fazenda.com.br" };

  beforeEach(() => {
    fake.reset();
    localStorage.clear();
    // os stores destes testes nascem como ao vivo: começam vazios, como no navegador com o banco ligado
    setStoresLive(true);
  });
  afterEach(() => {
    stopSync();
    setStoresLive(undefined);
    vi.useRealTimers();
  });

  it("sem fazenda cria 'Minha fazenda'; sem documento no banco o store fica vazio e nada do exemplo sobe", async () => {
    const store = createStore("t-config", () => ({ nome: "Santa Luzia", contatos: [{ id: "c1" }] }));
    expect(store.get()).toEqual({ nome: "Santa Luzia", contatos: [] });
    fake.setRpc((name) => (name === "create_farm" ? { data: "farm-1", error: null } : { data: null, error: null }));
    fake.setHandler((c) => (c.table === "farm_state" && c.op === "insert" ? { error: null } : { data: c.single ? null : [], error: null }));

    const farm = await startSync(user);

    expect(farm).toEqual({ id: "farm-1", name: "Minha fazenda" });
    expect(fake.rpcs.map((r) => r.name)).toEqual(["claim_invites", "create_farm"]);
    expect(fake.calls.filter((c) => c.table === "farm_state" && c.op === "insert")).toHaveLength(0);
    expect(backendStatus()).toMatchObject({ mode: "ao-vivo", farmName: "Minha fazenda" });
    expect(store.get()).toEqual({ nome: "Santa Luzia", contatos: [] });
  });

  it("a primeira mudança do produtor é que cria o documento (versão 1)", async () => {
    vi.useFakeTimers();
    const store = createStore("t-primeiro", () => ({ contatos: [{ id: "c1" }] }));
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-8", farms: { name: "F" } }, error: null };
      if (c.table === "farm_state" && c.op === "insert") return { error: null };
      return { data: c.single ? null : [], error: null };
    });
    const started = startSync(user);
    await flushPromises();
    await started;

    store.set({ contatos: [{ id: "novo" }] });
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS);
    await flushPromises();
    const inserted = fake.calls.find((c) => c.table === "farm_state" && c.op === "insert");
    expect(inserted?.payload).toMatchObject({ farm_id: "farm-8", key: "t-primeiro", data: { contatos: [{ id: "novo" }] }, version: 1 });
  });

  it("'voltar ao exemplo' ao vivo não manda o exemplo para o banco: esvazia e relê o que está lá", async () => {
    const store = createStore("t-reset", () => ({ lista: [{ id: "exemplo" }] }));
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-9", farms: { name: "F" } }, error: null };
      if (c.table === "farm_state" && c.op === "select") return { data: [{ key: "t-reset", data: { lista: [{ id: "do-banco" }] }, version: 2 }], error: null };
      return { error: null };
    });
    await startSync(user);
    expect(store.get()).toEqual({ lista: [{ id: "do-banco" }] });

    resetDemo();
    expect(store.get()).toEqual({ lista: [] });
    await flushPromises();
    expect(store.get()).toEqual({ lista: [{ id: "do-banco" }] });
    expect(fake.calls.filter((c) => c.table === "farm_state" && (c.op === "insert" || c.op === "update"))).toHaveLength(0);
  });

  it("documento que sumiu do banco não fica no cache do navegador", async () => {
    const store = createStore("t-cache", () => ({ lista: [{ id: "exemplo" }] }));
    store.replace({ lista: [{ id: "velho-no-cache" }] });
    fake.setHandler((c) => (c.table === "farm_members" ? { data: { farm_id: "farm-10", farms: { name: "F" } }, error: null } : { data: c.single ? null : [], error: null }));
    await startSync(user);
    expect(store.get()).toEqual({ lista: [] });
  });

  it("com documento no servidor, o servidor substitui o local", async () => {
    const store = createStore("t-silos", () => ({ "silo-a": { level: 11 } }));
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-2", farms: { name: "Fazenda Boa Vista" } }, error: null };
      if (c.table === "farm_state" && c.op === "select") return { data: [{ key: "t-silos", data: { "silo-a": { level: 7 } }, version: 4 }], error: null };
      return { error: null };
    });

    await startSync(user);

    expect(backendStatus().farmName).toBe("Fazenda Boa Vista");
    expect(store.get()).toEqual({ "silo-a": { level: 7 } });
  });

  it("store criado depois da abertura (módulo que carregou tarde) é puxado na hora; sem documento, fica vazio", async () => {
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-2", farms: { name: "Fazenda Boa Vista" } }, error: null };
      if (c.table === "farm_state" && c.op === "select") {
        const row = { key: "t-tarde", data: { loads: [{ id: "c-1" }] }, version: 3 };
        return { data: c.single ? row : [row], error: null };
      }
      return { error: null };
    });
    await startSync(user);

    const late = createStore("t-tarde", () => ({ loads: [{ id: "exemplo" }] }));
    expect(late.get()).toEqual({ loads: [] });
    await vi.waitFor(() => expect(late.get()).toEqual({ loads: [{ id: "c-1" }] }));

    fake.setHandler((c) => {
      if (c.table === "farm_state" && c.op === "select") return { data: c.single ? null : [], error: null };
      return { error: null };
    });
    localStorage.setItem("agromonitor_live_t-sem", JSON.stringify({ v: 4, data: { loads: [{ id: "velho" }] } }));
    const none = createStore("t-sem", () => ({ loads: [{ id: "exemplo" }] }));
    expect(none.get()).toEqual({ loads: [{ id: "velho" }] });
    await vi.waitFor(() => expect(none.get()).toEqual({ loads: [] }));
  });

  it("depois de um set(), grava com atraso de 600 ms em cima da versão conhecida", async () => {
    vi.useFakeTimers();
    const store = createStore("t-stock", () => ({ lots: 1 }));
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-3", farms: { name: "F" } }, error: null };
      if (c.table === "farm_state" && c.op === "select") return { data: [{ key: "t-stock", data: { lots: 1 }, version: 2 }], error: null };
      if (c.table === "farm_state" && c.op === "update") return { data: [{ version: (c.payload as { version: number }).version }], error: null };
      return { error: null };
    });
    const started = startSync(user);
    await flushPromises();
    await started;

    store.set({ lots: 2 });
    store.set({ lots: 3 });
    await flushPromises();
    expect(fake.calls.filter((c) => c.op === "update")).toHaveLength(0);

    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS);
    await flushPromises();
    const updates = fake.calls.filter((c) => c.op === "update");
    expect(updates).toHaveLength(1);
    expect(updates[0].payload).toMatchObject({ data: { lots: 3 }, version: 3 });
    expect(updates[0].filters).toContainEqual(["version", 2]);

    // a próxima gravação parte da versão nova
    store.set({ lots: 4 });
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS);
    await flushPromises();
    const second = fake.calls.filter((c) => c.op === "update")[1];
    expect(second.payload).toMatchObject({ version: 4 });
    expect(second.filters).toContainEqual(["version", 3]);
  });

  it("se o servidor já avançou, não sobrescreve: puxa a versão dele", async () => {
    vi.useFakeTimers();
    const store = createStore("t-calendar", () => [{ id: "e1" }]);
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-4", farms: { name: "F" } }, error: null };
      if (c.table === "farm_state" && c.op === "select" && !c.single) return { data: [{ key: "t-calendar", data: [{ id: "e1" }], version: 1 }], error: null };
      // a gravação condicional não acha a versão 1: alguém gravou a 2
      if (c.table === "farm_state" && c.op === "update") return { data: [], error: null };
      if (c.table === "farm_state" && c.op === "select" && c.single) {
        const wantsVersionOnly = c.filters.some(([k]) => k === "key");
        return wantsVersionOnly ? { data: { key: "t-calendar", data: [{ id: "e1" }, { id: "e2-do-outro" }], version: 2 }, error: null } : { data: null, error: null };
      }
      return { error: null };
    });
    const started = startSync(user);
    await flushPromises();
    await started;

    store.set([{ id: "e1" }, { id: "e2-meu" }]);
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS);
    await flushPromises();
    await flushPromises();

    expect(store.get()).toEqual([{ id: "e1" }, { id: "e2-do-outro" }]);
  });

  it("abre um canal realtime da fazenda e fecha ao sair", async () => {
    fake.setHandler((c) => (c.table === "farm_members" ? { data: { farm_id: "farm-5", farms: { name: "F" } }, error: null } : { data: c.single ? null : [], error: null }));
    await startSync(user);
    expect(fake.channels).toHaveLength(1);
    expect(fake.channels[0].name).toBe("fazenda:farm-5");
    expect(fake.channels[0].handlers.map((h) => h.table).sort()).toEqual(["farm_state", "gateways"]);
    stopSync();
    expect(fake.channels[0].removed).toBe(true);
  });

  it("documento de outra pessoa pelo realtime entra se for mais novo; versão velha ou igual é ignorada", async () => {
    const store = createStore("t-journal", () => [{ id: "j1" }]);
    fake.setHandler((c) => {
      if (c.table === "farm_members") return { data: { farm_id: "farm-6", farms: { name: "F" } }, error: null };
      if (c.table === "farm_state" && c.op === "select") return { data: [{ key: "t-journal", data: [{ id: "j1" }], version: 3 }], error: null };
      return { error: null };
    });
    await startSync(user);

    fake.emit("farm_state", { key: "t-journal", data: [{ id: "j1" }, { id: "j2" }], version: 4 });
    expect(store.get()).toEqual([{ id: "j1" }, { id: "j2" }]);

    fake.emit("farm_state", { key: "t-journal", data: [{ id: "velho" }], version: 2 });
    fake.emit("farm_state", { key: "t-journal", data: [{ id: "igual" }], version: 4 });
    expect(store.get()).toEqual([{ id: "j1" }, { id: "j2" }]);

    // chave desconhecida ou linha torta não quebram nada
    expect(applyRemoteState({ key: "nao-existe", data: {}, version: 1 })).toBe(false);
    expect(applyRemoteState(null)).toBe(false);
  });

  it("quando a central fala (gateways), relê as leituras uma vez só, com atraso", async () => {
    vi.useFakeTimers();
    fake.setHandler((c) => (c.table === "farm_members" ? { data: { farm_id: "farm-7", farms: { name: "F" } }, error: null } : { data: c.single ? null : [], error: null }));
    const started = startSync(user);
    await flushPromises();
    await started;
    readingsMock.refreshReadings.mockClear();

    fake.emit("gateways", { id: "g1" });
    fake.emit("gateways", { id: "g1" });
    expect(readingsMock.refreshReadings).not.toHaveBeenCalled();
    vi.advanceTimersByTime(READINGS_REFRESH_DEBOUNCE_MS);
    expect(readingsMock.refreshReadings).toHaveBeenCalledTimes(1);
  });
});

/* ---------- a fazenda que o admin da plataforma vê ---------- */

describe("admin da plataforma", () => {
  const admin = { id: "adm", email: "dono@agromonitor.com.br" };
  const noMembership = (c: Call) => (c.table === "farm_members" ? { data: null, error: null } : { data: c.single ? null : [], error: null });

  beforeEach(() => {
    fake.reset();
    localStorage.clear();
    setStoresLive(true);
  });
  afterEach(() => {
    stopSync();
    setStoresLive(undefined);
  });

  it("com a fazenda escolhida neste navegador, abre ela pelo admin_farm (sem criar nada)", async () => {
    localStorage.setItem(ADMIN_FARM_KEY, "farm-cliente");
    fake.setRpc((name) => (name === "admin_farm" ? { data: { farm: { id: "farm-cliente", name: "Fazenda do Cliente" }, members: [] }, error: null } : { data: null, error: null }));
    fake.setHandler(noMembership);

    const farm = await startSync(admin, { admin: true });

    expect(farm).toEqual({ id: "farm-cliente", name: "Fazenda do Cliente" });
    expect(fake.rpcs).toEqual([{ name: "admin_farm", args: { p_farm: "farm-cliente" } }]);
    expect(fake.calls.filter((c) => c.table === "farm_members")).toHaveLength(0);
    expect(currentFarmPhase()).toBe("pronta");
    expect(isViewingAsAdmin()).toBe(true);
    expect(backendStatus().farmName).toBe("Fazenda do Cliente");
  });

  it("admin sem fazenda escolhida e sem ser membro: não cria 'Minha fazenda', fica 'sem-fazenda'", async () => {
    fake.setHandler(noMembership);
    const farm = await startSync(admin, { admin: true });
    expect(farm).toBeUndefined();
    expect(fake.rpcs.map((r) => r.name)).toEqual(["claim_invites"]);
    expect(currentFarmPhase()).toBe("sem-fazenda");
    expect(isViewingAsAdmin()).toBe(false);
    expect(backendStatus().farmName).toBeUndefined();
  });

  it("admin que também é membro de uma fazenda abre a dele, sem a faixa de admin", async () => {
    fake.setHandler((c) => (c.table === "farm_members" ? { data: { farm_id: "farm-minha", farms: { name: "Minha Própria" } }, error: null } : { data: c.single ? null : [], error: null }));
    const farm = await startSync(admin, { admin: true });
    expect(farm).toEqual({ id: "farm-minha", name: "Minha Própria" });
    expect(isViewingAsAdmin()).toBe(false);
    expect(fake.rpcs.map((r) => r.name)).not.toContain("create_farm");
    // o admin lê a equipe de todas as fazendas: a busca tem de ser só pelas linhas dele
    const members = fake.calls.find((c) => c.table === "farm_members");
    expect(members?.filters).toContainEqual(["user_id", "adm"]);
  });

  it("fazenda escolhida que o banco não conhece mais: esquece a escolha e segue sem ela", async () => {
    localStorage.setItem(ADMIN_FARM_KEY, "farm-apagada");
    fake.setRpc((name) => (name === "admin_farm" ? { data: null, error: { message: "Fazenda não encontrada." } } : { data: null, error: null }));
    fake.setHandler(noMembership);
    const farm = await startSync(admin, { admin: true });
    expect(farm).toBeUndefined();
    expect(adminFarmId()).toBeUndefined();
    expect(currentFarmPhase()).toBe("sem-fazenda");
  });

  it("viewFarmAsAdmin grava a escolha e religa; com undefined limpa e volta ao normal", async () => {
    fake.setHandler(noMembership);
    await startSync(admin, { admin: true });
    expect(currentFarmPhase()).toBe("sem-fazenda");

    fake.setRpc((name) => (name === "admin_farm" ? { data: { farm: { id: "farm-x", name: "Fazenda X" } }, error: null } : { data: null, error: null }));
    const farm = await viewFarmAsAdmin("farm-x");
    expect(farm).toEqual({ id: "farm-x", name: "Fazenda X" });
    expect(adminFarmId()).toBe("farm-x");
    expect(isViewingAsAdmin()).toBe(true);
    expect(fake.channels.at(-1)?.name).toBe("fazenda:farm-x");

    const back = await viewFarmAsAdmin(undefined);
    expect(back).toBeUndefined();
    expect(adminFarmId()).toBeUndefined();
    expect(isViewingAsAdmin()).toBe(false);
    expect(currentFarmPhase()).toBe("sem-fazenda");
    // o canal da fazenda X foi fechado ao sair dela
    expect(fake.channels.find((c) => c.name === "fazenda:farm-x")?.removed).toBe(true);
  });

  it("usuário comum continua igual: sem a opção admin, cria 'Minha fazenda' e a fase fica pronta", async () => {
    fake.setRpc((name) => (name === "create_farm" ? { data: "farm-nova", error: null } : { data: null, error: null }));
    fake.setHandler(noMembership);
    const farm = await startSync({ id: "u2", email: "x@y.z" });
    expect(farm).toEqual({ id: "farm-nova", name: "Minha fazenda" });
    expect(currentFarmPhase()).toBe("pronta");
    expect(isViewingAsAdmin()).toBe(false);
  });
});
