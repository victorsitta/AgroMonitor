import { beforeEach, describe, expect, it } from "vitest";
import { silos } from "@/data/siloData";
import { journalStore } from "@/lib/journal";
import { buildItems, siloStore, tonsAt } from "@/lib/siloStore";
import { addMovement, stockBySilo, stockByGrain, stockStore } from "@/lib/stockStore";

const now = new Date("2026-12-28T12:00:00").getTime();

describe("estoque", () => {
  beforeEach(() => {
    stockStore.reset();
    siloStore.reset();
    journalStore.reset();
  });

  it("soma entradas, saídas e ajustes por silo e estima a quebra", () => {
    const items = buildItems(now);
    const rows = stockBySilo(items, stockStore.get().movements);
    expect(rows).toHaveLength(items.length);
    const e = rows.find((r) => r.item.silo.id === "silo-e")!;
    expect(e.inT).toBeGreaterThan(0);
    expect(e.outT).toBeGreaterThan(0);
    expect(e.expectedT).toBeCloseTo(e.inT - e.outT + e.adjustT, 5);
    expect(e.tons).toBe(tonsAt(e.item.silo, e.item.settings));
    expect(e.shrinkT).toBeCloseTo(Math.round((e.expectedT - e.tons) * 10) / 10, 5);
    // a quebra de exemplo fica pequena e positiva
    expect(e.shrinkPct).toBeGreaterThan(0);
    expect(e.shrinkPct).toBeLessThan(2);
    expect(e.lastMovementAt).toBeDefined();
  });

  it("silo sem movimento aparece zerado", () => {
    const items = buildItems(now);
    const rows = stockBySilo(items, []);
    rows.forEach((r) => {
      expect(r.inT).toBe(0);
      expect(r.expectedT).toBe(0);
      expect(r.shrinkPct).toBe(0);
      expect(r.lastMovementAt).toBeUndefined();
    });
  });

  it("agrupa por grão, do maior para o menor, somando capacidade e silos", () => {
    const items = buildItems(now);
    const grains = stockByGrain(items);
    const names = [...new Set(silos.map((s) => s.grain))];
    expect(grains.map((g) => g.grain).sort()).toEqual(names.sort());
    for (let i = 1; i < grains.length; i++) expect(grains[i - 1].tons).toBeGreaterThanOrEqual(grains[i].tons);
    const soja = grains.find((g) => g.grain === "Soja")!;
    expect(soja.silos).toEqual(["Silo E"]);
    expect(soja.capacityT).toBe(1200);
    expect(soja.tons).toBe(tonsAt(silos.find((s) => s.id === "silo-e")!, siloStore.get()["silo-e"]));
  });

  it("entrada e saída mexem no nível do silo e ficam no diário", () => {
    const silo = silos.find((s) => s.id === "silo-a")!;
    const before = tonsAt(silo, siloStore.get()["silo-a"]);
    addMovement({ type: "saida", siloId: "silo-a", tons: 50, note: "teste" }, "Carlos");
    // o nível é guardado em décimos de metro: a diferença fica dentro de meio décimo (≈2 t neste silo)
    expect(tonsAt(silo, siloStore.get()["silo-a"])).toBeCloseTo(before - 50, -1);
    addMovement({ type: "entrada", siloId: "silo-a", tons: 20 });
    expect(tonsAt(silo, siloStore.get()["silo-a"])).toBeCloseTo(before - 30, -1);
    const [latest, previous] = journalStore.get();
    expect(latest).toMatchObject({ kind: "estoque", siloId: "silo-a" });
    expect(latest.text).toMatch(/^Entrada de 20 t/);
    expect(previous).toMatchObject({ kind: "estoque", by: "Carlos" });
    expect(previous.text).toBe("Saída de 50 t: teste");
  });
});
