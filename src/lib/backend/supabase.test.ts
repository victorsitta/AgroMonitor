import { describe, expect, it } from "vitest";
import { friendlyError, isLocalBackend, projectLabel, testConnection } from "./supabase";

describe("endereço do projeto", () => {
  it("reconhece o banco local e mostra só o host, nunca a chave", () => {
    expect(isLocalBackend("http://127.0.0.1:54321")).toBe(true);
    expect(isLocalBackend("http://localhost:54321")).toBe(true);
    expect(isLocalBackend("https://abcd.supabase.co")).toBe(false);
    expect(projectLabel("http://127.0.0.1:54321")).toBe("127.0.0.1:54321 · banco local");
    expect(projectLabel("https://abcd.supabase.co")).toBe("abcd.supabase.co");
    expect(projectLabel("")).toBe("não configurado");
  });
});

describe("erros em palavras de produtor", () => {
  it("tabela que não existe, sem conexão, sem permissão e sessão vencida", () => {
    expect(friendlyError({ code: "42P01", message: 'relation "public.farms" does not exist' })).toMatch(/tabelas ainda não existem/);
    expect(friendlyError(new TypeError("Failed to fetch"))).toMatch(/Sem conexão/);
    expect(friendlyError({ code: "42501", message: "permission denied for table silos" })).toMatch(/permissão/);
    expect(friendlyError({ message: "JWT expired" })).toMatch(/Entre de novo/);
    expect(friendlyError({ message: "algo estranho" }, "fallback")).toBe("fallback");
  });
});

/** cliente de mentira: só o `from(...).select(...).limit(...)` que o teste de conexão usa */
const fakeClient = (result: { error: { message: string; code?: string } | null }) =>
  ({
    from: () => ({ select: () => ({ limit: () => Promise.resolve(result) }) }),
  }) as unknown as Parameters<typeof testConnection>[0];

describe("testar conexão", () => {
  it("sem cliente, explica que está no modo exemplo", async () => {
    const r = await testConnection(null);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/modo exemplo/);
  });

  it("com resposta, diz ok e quanto demorou", async () => {
    const r = await testConnection(fakeClient({ error: null }));
    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/respondeu em \d+ ms/);
  });

  it("com erro do banco, traduz", async () => {
    const r = await testConnection(fakeClient({ error: { code: "42P01", message: "relation does not exist" } }));
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/01_schema\.sql/);
  });
});

describe("endereço da central", () => {
  it("usa a função ingest no banco local e a smooth-task no projeto da nuvem", async () => {
    const { ingestUrl } = await import("./supabase");
    expect(ingestUrl("http://127.0.0.1:54321")).toBe("http://127.0.0.1:54321/functions/v1/ingest");
    expect(ingestUrl("https://abc.supabase.co")).toBe("https://abc.supabase.co/functions/v1/smooth-task");
    expect(ingestUrl("")).toBe("");
  });
});
