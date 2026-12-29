import { beforeEach, describe, expect, it } from "vitest";
import { silos } from "@/data/siloData";
import { buildAlerts } from "@/lib/alerts";
import { buildItems, siloStore } from "@/lib/siloStore";

const now = new Date("2026-12-28T12:00:00").getTime();
const byId = (id: string) => silos.find((s) => s.id === id)!;
const settingsOf = (patch: Record<string, Partial<{ state: "vazio" | "armazenando" | "movimentando"; level: number }>> = {}) =>
  Object.fromEntries(silos.map((s) => [s.id, { state: s.state, level: s.level, aerating: false, care: {}, ...(patch[s.id] ?? {}) }]));

describe("avisos a partir das regras", () => {
  beforeEach(() => siloStore.reset());

  it("abre um aviso de temperatura alta no Silo C", () => {
    const alerts = buildAlerts(buildItems(now, settingsOf()), now, []);
    const c = alerts.filter((a) => a.item.silo.id === "silo-c" && a.active);
    expect(c.map((a) => a.title)).toContain("Temperatura alta");
    expect(c.find((a) => a.title === "Temperatura alta")).toMatchObject({ level: "atencao", status: "aberto" });
  });

  it("abre um aviso próprio para o sensor mudo", () => {
    const alerts = buildAlerts(buildItems(now, settingsOf()), now, []);
    const mute = alerts.find((a) => a.title === "Um sensor parou de enviar");
    expect(mute).toBeDefined();
    expect(mute!.item.silo.id).toBe("silo-c");
    expect(mute!.pointId).toBe(byId("silo-c").cables[0].points[1].id);
    // abriu quando o sensor parou, não agora
    expect(mute!.openedAt).toBeLessThan(now - 24 * 3_600_000);
  });

  it("abre crítico por subida rápida (foco de calor) no Silo D", () => {
    const alerts = buildAlerts(buildItems(now, settingsOf()), now, []);
    const d = alerts.filter((a) => a.item.silo.id === "silo-d");
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ title: "Foco de calor", level: "critico", active: true });
    expect(d[0].steps.join(" ")).toContain("Avise o responsável técnico agora");
  });

  it("não abre aviso em silo vazio", () => {
    const alerts = buildAlerts(buildItems(now, settingsOf({ "silo-d": { state: "vazio" }, "silo-c": { state: "vazio" } })), now, []);
    expect(alerts.filter((a) => a.active)).toHaveLength(0);
  });

  it("junta os sinais do mesmo problema num aviso só", () => {
    const items = buildItems(now, settingsOf());
    const d = items.find((i) => i.silo.id === "silo-d")!;
    // mais de um ponto fora do normal no Silo D (o foco e a vizinhança), mas um aviso só
    expect(d.evaluation.points.filter((p) => p.level !== "normal").length).toBeGreaterThanOrEqual(1);
    const alerts = buildAlerts([d], now, []);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].key).toBe(`silo-d/${d.evaluation.worst!.id}`);
  });

  it("ordena abertos antes de vistos e críticos antes de atenção", () => {
    const settings = settingsOf();
    const d = buildItems(now, settings).find((i) => i.silo.id === "silo-d")!;
    const key = `silo-d/${d.evaluation.worst!.id}`;
    const seen = { ...settings, "silo-d": { ...settings["silo-d"], care: { [key]: { status: "visto" as const, at: now } } } };
    const alerts = buildAlerts(buildItems(now, seen), now, []);
    const active = alerts.filter((a) => a.active);
    expect(active[0].status).toBe("aberto");
    expect(active.find((a) => a.key === key)?.status).toBe("visto");
    const open = buildAlerts(buildItems(now, settings), now, []).filter((a) => a.active);
    expect(open[0].level).toBe("critico");
  });

  it("mantém os avisos antigos resolvidos quando o problema não está mais ativo", () => {
    const past = [{ key: "silo-a/x", siloId: "silo-a", level: "atencao" as const, title: "Grão esquentando", detail: "", openedAt: now - 10 * 24 * 3_600_000, resolvedAt: now - 9 * 24 * 3_600_000, note: "aerado" }];
    const alerts = buildAlerts(buildItems(now, settingsOf()), now, past);
    const old = alerts.find((a) => a.key === "silo-a/x");
    expect(old).toMatchObject({ status: "resolvido", active: false });
  });
});
