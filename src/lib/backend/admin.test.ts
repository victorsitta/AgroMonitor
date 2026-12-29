import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* ---------- um banco de mentira, só o que a central usa ---------- */

const fake = vi.hoisted(() => {
  const rpcs: { name: string; args?: unknown }[] = [];
  let rpcHandler: (name: string, args?: unknown) => { data?: unknown; error?: { message: string; code?: string } | null } = () => ({ data: null, error: null });
  let live = true;
  let token: string | undefined = "token-123";
  const supabase = {
    rpc: (name: string, args?: unknown) => {
      rpcs.push({ name, args });
      return Promise.resolve(rpcHandler(name, args));
    },
    auth: {
      getSession: () => Promise.resolve({ data: { session: token ? { access_token: token } : null } }),
    },
  };
  return {
    rpcs,
    get supabase() {
      return live ? supabase : null;
    },
    isLive: () => live,
    setLive: (on: boolean) => (live = on),
    setToken: (t: string | undefined) => (token = t),
    setRpc: (h: typeof rpcHandler) => (rpcHandler = h),
    reset: () => {
      rpcs.length = 0;
      live = true;
      token = "token-123";
      rpcHandler = () => ({ data: null, error: null });
    },
  };
});

vi.mock("./supabase", () => ({
  get supabase() {
    return fake.supabase;
  },
  isLive: () => fake.isLive(),
  SUPABASE_URL: "http://banco.test",
  SUPABASE_KEY: ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim(),
  friendlyError: (_e: unknown, fallback = "erro amigável") => fallback,
}));

import { ADMIN_OFFLINE, adminAdd, adminCall, adminEmails, adminErrorText, adminFarm, adminFarms, adminOverview, adminSetMember, checkIsAdmin } from "./admin";

describe("central de admin: RPCs", () => {
  beforeEach(() => fake.reset());

  it("sem banco, toda chamada rejeita com a mensagem da central", async () => {
    fake.setLive(false);
    await expect(adminOverview()).rejects.toThrow(ADMIN_OFFLINE);
    await expect(adminFarms()).rejects.toThrow(ADMIN_OFFLINE);
    await expect(adminCall("invite_link", { email: "a@b.c" })).rejects.toThrow(ADMIN_OFFLINE);
    expect(await checkIsAdmin()).toBe(false);
    expect(fake.rpcs).toHaveLength(0);
  });

  it("monta a RPC certa com os parâmetros com o nome do banco", async () => {
    fake.setRpc((name) => (name === "admin_farm" ? { data: { farm: { id: "f1", name: "Boa Vista" }, members: [] }, error: null } : { data: null, error: null }));
    const detail = await adminFarm("f1");
    expect(detail.farm.name).toBe("Boa Vista");
    await adminSetMember("f1", "  Joao@Fazenda.com.br ", "tecnico");
    await adminAdd("Dono@AgroMonitor.com.br");
    await adminEmails(50);
    expect(fake.rpcs).toEqual([
      { name: "admin_farm", args: { p_farm: "f1" } },
      { name: "admin_set_member", args: { p_farm: "f1", p_email: "joao@fazenda.com.br", p_role: "tecnico", p_status: "ativo" } },
      { name: "admin_add", args: { p_email: "dono@agromonitor.com.br" } },
      { name: "admin_emails", args: { p_limit: 50 } },
    ]);
  });

  it("listas vazias ou nulas viram []", async () => {
    fake.setRpc(() => ({ data: null, error: null }));
    expect(await adminFarms()).toEqual([]);
  });

  it("o erro da RPC chega com o texto do banco; erro técnico vira frase de produtor", async () => {
    fake.setRpc(() => ({ data: null, error: { message: "só admin" } }));
    await expect(adminOverview()).rejects.toThrow("só admin");
    expect(adminErrorText(new Error("relation admins does not exist"))).toBe("erro amigável");
    expect(adminErrorText(new Error("Fazenda não encontrada."))).toBe("Fazenda não encontrada.");
  });

  it("is_admin: true só quando o banco diz true", async () => {
    fake.setRpc(() => ({ data: true, error: null }));
    expect(await checkIsAdmin()).toBe(true);
    fake.setRpc(() => ({ data: false, error: null }));
    expect(await checkIsAdmin()).toBe(false);
    fake.setRpc(() => ({ data: null, error: { message: "boom" } }));
    expect(await checkIsAdmin()).toBe(false);
  });
});

describe("central de admin: Edge Function", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fake.reset();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const reply = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });

  it("faz POST na função admin com o token da sessão e a ação no corpo", async () => {
    fetchMock.mockResolvedValue(reply(200, { user_id: "u9", farm_id: "f9", invite_url: "http://x/convite" }));
    const out = await adminCall("create_client", { email: "novo@fazenda.com.br", farm_name: "Fazenda Nova", demo: true });
    expect(out).toEqual({ user_id: "u9", farm_id: "f9", invite_url: "http://x/convite" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://banco.test/functions/v1/admin");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
    expect(JSON.parse(String(init.body))).toEqual({ action: "create_client", email: "novo@fazenda.com.br", farm_name: "Fazenda Nova", demo: true });
  });

  it("o { error } da função vira a mensagem do erro", async () => {
    fetchMock.mockResolvedValue(reply(400, { error: "Esse e-mail já tem conta." }));
    await expect(adminCall("invite_link", { email: "a@b.c" })).rejects.toThrow("Esse e-mail já tem conta.");
  });

  it("resposta sem JSON e com status de erro vira frase com o status", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error("não é json")) });
    await expect(adminCall("delete_user", { user_id: "u1" })).rejects.toThrow("500");
  });

  it("sem sessão não chama a função", async () => {
    fake.setToken(undefined);
    await expect(adminCall("delete_user", { user_id: "u1" })).rejects.toThrow("Sua sessão venceu");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
