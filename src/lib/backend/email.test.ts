import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  configured: false,
  farmId: "11111111-1111-4111-8111-111111111111" as string | undefined,
  invoke: vi.fn(),
}));

vi.mock("./status", () => ({ isBackendConfigured: () => mocks.configured }));
vi.mock("./sync", () => ({ currentFarmId: () => mocks.farmId }));
vi.mock("./supabase", () => ({
  supabase: { functions: { invoke: mocks.invoke } },
  friendlyError: (_e: unknown, fallback: string) => fallback,
}));

import { journalStore } from "@/lib/journal";
import { emailStore } from "@/lib/emailStore";
import { sendEmail } from "./email";

const common = { farmName: "Fazenda Santa Luzia", appUrl: "https://agromonitor.com.br" };

describe("sendEmail", () => {
  beforeEach(() => {
    mocks.configured = false;
    mocks.farmId = "11111111-1111-4111-8111-111111111111";
    mocks.invoke.mockReset();
    emailStore.set([]);
    journalStore.set([]);
  });

  it("em modo exemplo grava no store (um por destinatário) e anota no diário", async () => {
    const r = await sendEmail({ to: ["Ana@Fazenda.com.br ", "ana@fazenda.com.br", "carlos@fazenda.com.br"], template: "teste", data: { ...common, mode: "exemplo" } });
    expect(r.ok).toBe(true);
    expect(r.status).toBe("simulado");
    expect(r.subject).toBe("E-mail de teste · Fazenda Santa Luzia");

    const list = emailStore.get();
    expect(list).toHaveLength(2);
    expect(list.map((m) => m.to).sort()).toEqual(["ana@fazenda.com.br", "carlos@fazenda.com.br"]);
    expect(list.every((m) => m.status === "simulado" && m.template === "teste")).toBe(true);

    const [note] = journalStore.get();
    expect(note.kind).toBe("nota");
    expect(note.text).toBe("E-mail de exemplo: E-mail de teste · Fazenda Santa Luzia para ana@fazenda.com.br, carlos@fazenda.com.br");
    expect(mocks.invoke).not.toHaveBeenCalled();
  });

  it("sem e-mail válido não grava nada", async () => {
    const r = await sendEmail({ to: ["errado"], template: "teste", data: { ...common, mode: "exemplo" } });
    expect(r.ok).toBe(false);
    expect(r.status).toBe("erro");
    expect(emailStore.get()).toHaveLength(0);
    expect(journalStore.get()).toHaveLength(0);
  });

  it("ao vivo chama a função send-email com a fazenda e os destinatários", async () => {
    mocks.configured = true;
    mocks.invoke.mockResolvedValue({ data: { ok: true, status: "enviado", subject: "Bem-vindo ao AgroMonitor · Fazenda Santa Luzia" }, error: null });
    const r = await sendEmail({ to: ["ana@fazenda.com.br"], template: "bem-vindo", data: { ...common, name: "Ana" } });
    expect(r).toEqual({ ok: true, status: "enviado", subject: "Bem-vindo ao AgroMonitor · Fazenda Santa Luzia", error: undefined });
    expect(mocks.invoke).toHaveBeenCalledWith("send-email", {
      body: { farmId: mocks.farmId, to: ["ana@fazenda.com.br"], template: "bem-vindo", data: { ...common, name: "Ana" } },
    });
    // ao vivo o registro fica no email_log do banco, não no store local
    expect(emailStore.get()).toHaveLength(0);
    expect(journalStore.get()[0].text).toMatch(/^E-mail enviado: /);
  });

  it("ao vivo sem a chave do Resend volta simulado; erro da função vira mensagem em português", async () => {
    mocks.configured = true;
    mocks.invoke.mockResolvedValueOnce({ data: { ok: true, status: "simulado", subject: "x" }, error: null });
    expect((await sendEmail({ to: ["a@b.co"], template: "teste", data: { ...common, mode: "ao-vivo" } })).status).toBe("simulado");

    mocks.invoke.mockResolvedValueOnce({ data: null, error: new Error("boom") });
    const r = await sendEmail({ to: ["a@b.co"], template: "teste", data: { ...common, mode: "ao-vivo" } });
    expect(r.ok).toBe(false);
    expect(r.error).toBe("O servidor de e-mail não respondeu.");

    mocks.farmId = undefined;
    const r2 = await sendEmail({ to: ["a@b.co"], template: "teste", data: { ...common, mode: "ao-vivo" } });
    expect(r2.error).toMatch(/fazenda ainda não carregou/);
  });
});
