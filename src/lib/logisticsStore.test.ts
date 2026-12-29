import { beforeEach, describe, expect, it } from "vitest";
import { seedLogistics, type Driver, type Load } from "@/data/farm";
import { addDays, todayKey } from "@/lib/dates";
import { journalStore } from "@/lib/journal";
import { contractProgress, loadWarning, logisticsStore, setLoadStatus, suggestDrivers } from "@/lib/logisticsStore";
import { siloStore, tonsAt } from "@/lib/siloStore";
import { silos } from "@/data/siloData";
import { stockStore } from "@/lib/stockStore";

const T = todayKey();

describe("expedição", () => {
  beforeEach(() => {
    logisticsStore.reset();
    stockStore.reset();
    siloStore.reset();
    journalStore.reset();
  });

  it("conta o andamento do contrato: entregue, marcado e o que falta", () => {
    const { contracts, loads } = seedLogistics();
    const k1 = contracts.find((c) => c.id === "k1")!;
    const p = contractProgress(k1, loads, T);
    const delivered = loads.filter((l) => l.contractId === "k1" && l.status === "entregue").length;
    expect(delivered).toBeGreaterThan(0);
    expect(p.deliveredT).toBeGreaterThan(0);
    expect(p.remainingT).toBeCloseTo(k1.totalT - p.deliveredT, 5);
    expect(p.scheduledT).toBe(loads.filter((l) => l.contractId === "k1" && l.status !== "entregue" && l.status !== "cancelada").reduce((s, l) => s + l.plannedT, 0));
    expect(p.unscheduledT).toBe(Math.max(0, p.remainingT - p.scheduledT));
    expect(p.daysLeft).toBe(12);
    expect(p.pct).toBeCloseTo((p.deliveredT / k1.totalT) * 100, 5);
  });

  it("sugere primeiro quem está livre e leva mais; CNH vencida e viagem longa ficam de fora", () => {
    const { drivers, loads } = seedLogistics();
    const day = addDays(T, 3);
    const ranked = suggestDrivers(day, loads, drivers, T);
    expect(ranked[0].available).toBe(true);
    // Rodotrem de 48 t: cabe 1 viagem de 11 h num dia de 12 h
    expect(ranked[0].driver.id).toBe("d3");
    expect(ranked[0].tonsPossible).toBe(48);
    const expired: Driver = { ...drivers[0], id: "dx", cnhUntil: addDays(T, -1) };
    const away: Driver = { ...drivers[1], id: "dy", unavailableUntil: addDays(T, 10), note: "Na oficina" };
    const withBad = suggestDrivers(day, loads, [...drivers, expired, away], T);
    expect(withBad.find((s) => s.driver.id === "dx")).toMatchObject({ available: false, reason: "CNH vencida", tonsPossible: 0 });
    expect(withBad.find((s) => s.driver.id === "dy")).toMatchObject({ available: false, reason: "Na oficina" });
    // os indisponíveis vêm depois de todos os disponíveis
    const lastAvailable = withBad.map((s) => s.available).lastIndexOf(true);
    const firstBlocked = withBad.map((s) => s.available).indexOf(false);
    expect(firstBlocked).toBeGreaterThan(lastAvailable);
  });

  it("avisa quando a carga passa da capacidade, sem motorista ou com silo em expurgo", () => {
    const { drivers, loads } = seedLogistics();
    const base = loads.find((l) => l.id === "C-1051")!;
    expect(loadWarning(base, drivers)).toBe("Sem motorista definido");
    const heavy: Load = { ...base, driverId: "d4", plannedT: 30 };
    expect(loadWarning(heavy, drivers)).toContain("passam da capacidade do Truck");
    const fine: Load = { ...base, driverId: "d1", plannedT: 30 };
    expect(loadWarning(fine, drivers)).toBeUndefined();
    // o Silo B entra em expurgo daqui a 5 dias, com carência até o dia 10
    const blocked: Load = { ...fine, siloId: "silo-b", day: addDays(T, 7) };
    expect(loadWarning(blocked, drivers)).toContain("carência de expurgo");
  });

  it("carga entregue baixa o estoque e registra no diário", () => {
    const load = logisticsStore.get().loads.find((l) => l.id === "C-1046")!;
    const silo = silos.find((s) => s.id === load.siloId)!;
    const before = tonsAt(silo, siloStore.get()[silo.id]);
    const movementsBefore = stockStore.get().movements.length;
    setLoadStatus(load.id, "entregue", { number: "99001", grossKg: 52_000, tareKg: 15_000, moisture: 13.1, impurity: 1.0 });
    const after = tonsAt(silo, siloStore.get()[silo.id]);
    // o nível é guardado em décimos de metro: a diferença fica dentro de meio décimo (≈3 t neste silo)
    expect(after).toBeCloseTo(before - 37, -1);
    expect(stockStore.get().movements.length).toBe(movementsBefore + 1);
    expect(stockStore.get().movements[0]).toMatchObject({ type: "saida", siloId: load.siloId, tons: 37, loadId: "C-1046" });
    expect(logisticsStore.get().loads.find((l) => l.id === load.id)).toMatchObject({ status: "entregue", ticket: { number: "99001" } });
    const texts = journalStore.get().map((j) => j.text);
    expect(texts.some((t) => t.includes("Carga C-1046 entregue"))).toBe(true);
    expect(texts.some((t) => t.startsWith("Saída de 37"))).toBe(true);
  });

  it("não faz nada ao repetir a mesma situação", () => {
    const n = stockStore.get().movements.length;
    setLoadStatus("C-1041", "entregue");
    expect(stockStore.get().movements.length).toBe(n);
  });
});
