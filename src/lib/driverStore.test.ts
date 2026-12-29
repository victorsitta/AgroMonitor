import { beforeEach, describe, expect, it } from "vitest";
import type { Load } from "@/data/farm";
import { seedLogistics } from "@/data/farm";
import { addEvent, addPosition, currentStage, distanceLeftKm, driverStore, etaFor, eventsFor, haversineKm, lastPosition, liveCount, MAX_POSITIONS, newToken, nextStage, positionsFor, removeEvent, STAGE_STATUS, stageFromStatus, STAGES, undoEvent, type LoadPosition } from "@/lib/driverStore";
import { journalStore } from "@/lib/journal";
import { logisticsStore } from "@/lib/logisticsStore";
import { siloStore } from "@/lib/siloStore";
import { stockStore } from "@/lib/stockStore";

const MIN = 60_000;

const load = (id: string) => logisticsStore.get().loads.find((l) => l.id === id)!;

describe("etapas do motorista", () => {
  beforeEach(() => {
    logisticsStore.reset();
    stockStore.reset();
    siloStore.reset();
    journalStore.reset();
    driverStore.reset();
  });

  it("cada etapa vira uma situação da Expedição, sempre para a frente", () => {
    expect(STAGES.map((s) => STAGE_STATUS[s])).toEqual(["aguardando", "carregando", "saiu", "saiu", "saiu", "entregue"]);
    expect(stageFromStatus("planejada")).toBeUndefined();
    expect(stageFromStatus("carregando")).toBe("carregando");
    expect(nextStage(undefined)).toBe("a_caminho");
    expect(nextStage("chegando")).toBe("entregue");
    expect(nextStage("entregue")).toBeUndefined();
    // a fazenda já marcou "saiu" e o motorista só marcou "a caminho": vale o mais adiantado
    expect(currentStage("saiu", [{ id: "x", loadId: "C-1", stage: "a_caminho", at: 1 }])).toBe("saiu");
    expect(currentStage("planejada", [{ id: "x", loadId: "C-1", stage: "carregando", at: 1 }])).toBe("carregando");
  });

  it("o seed tem a viagem do Marcos com trajeto e o Jair carregando", () => {
    const data = driverStore.get();
    expect(eventsFor(data, "C-1046").map((e) => e.stage)).toEqual(["a_caminho", "carregando", "saiu", "na_estrada"]);
    expect(positionsFor(data, "C-1046").length).toBe(12);
    expect(eventsFor(data, "C-1047").map((e) => e.stage)).toEqual(["a_caminho", "carregando"]);
    const last = lastPosition("C-1046", data)!;
    expect(last.at).toBeLessThanOrEqual(Date.now());
    expect(liveCount(logisticsStore.get().loads, data, 30)).toBe(1);
  });

  it("marcar uma etapa anda a situação da carga e escreve no diário", () => {
    const planned = load("C-1049");
    expect(planned.status).toBe("planejada");
    const e = addEvent({ loadId: planned.id, stage: "a_caminho", lat: -21, lon: -47 })!;
    expect(e.prevStatus).toBe("planejada");
    expect(load(planned.id).status).toBe("aguardando");
    addEvent({ loadId: planned.id, stage: "carregando" });
    expect(load(planned.id).status).toBe("carregando");
    addEvent({ loadId: planned.id, stage: "saiu" });
    addEvent({ loadId: planned.id, stage: "na_estrada" });
    expect(load(planned.id).status).toBe("saiu");
    const journal = journalStore.get().filter((j) => j.text.includes(planned.id) && j.text.includes("motorista"));
    expect(journal.length).toBe(4);
    expect(journal[0].by).toContain("Edson Pereira");
  });

  it("'Entreguei' com ticket e peso líquido baixa o estoque uma vez só", () => {
    const trip = load("C-1046");
    const before = stockStore.get().movements.filter((m) => m.loadId === trip.id).length;
    expect(before).toBe(0);
    addEvent({ loadId: trip.id, stage: "chegando" });
    addEvent({ loadId: trip.id, stage: "entregue", ticketNo: "48299", netT: 36.8, note: "fila na balança" });
    const after = load(trip.id);
    expect(after.status).toBe("entregue");
    expect(after.ticket).toMatchObject({ number: "48299", grossKg: 36800, tareKg: 0 });
    const outs = stockStore.get().movements.filter((m) => m.loadId === trip.id && m.type === "saida");
    expect(outs).toHaveLength(1);
    expect(outs[0].tons).toBeCloseTo(36.8, 2);
    // a entrega não se desfaz pelo motorista
    expect(undoEvent(trip.id)).toBeUndefined();
    expect(load(trip.id).status).toBe("entregue");
  });

  it("desfazer tira a última etapa e devolve a situação de antes", () => {
    const l = load("C-1049");
    addEvent({ loadId: l.id, stage: "a_caminho" });
    addEvent({ loadId: l.id, stage: "carregando" });
    expect(load(l.id).status).toBe("carregando");
    const undone = undoEvent(l.id)!;
    expect(undone.stage).toBe("carregando");
    expect(load(l.id).status).toBe("aguardando");
    expect(eventsFor(driverStore.get(), l.id).map((e) => e.stage)).toEqual(["a_caminho"]);
    undoEvent(l.id);
    expect(load(l.id).status).toBe("planejada");
    expect(undoEvent(l.id)).toBeUndefined();
  });

  it("uma etapa apagada no banco (outro aparelho) também volta a situação", () => {
    const l = load("C-1049");
    addEvent({ loadId: l.id, stage: "a_caminho" });
    const second = addEvent({ loadId: l.id, stage: "carregando" })!;
    removeEvent(second.id);
    expect(load(l.id).status).toBe("aguardando");
    expect(eventsFor(driverStore.get(), l.id)).toHaveLength(1);
  });

  it("guarda no máximo 500 posições por carga", () => {
    const now = Date.now();
    for (let i = 0; i < MAX_POSITIONS + 20; i++) addPosition({ loadId: "C-1048", at: now + i * 1000, lat: -21 + i * 0.001, lon: -47 });
    const own = positionsFor(driverStore.get(), "C-1048");
    expect(own).toHaveLength(MAX_POSITIONS);
    expect(own[own.length - 1].at).toBe(now + (MAX_POSITIONS + 19) * 1000);
    // as outras cargas não perdem nada
    expect(positionsFor(driverStore.get(), "C-1046")).toHaveLength(12);
  });

  it("código do link: 10 caracteres, sem 0/O/1/I", () => {
    for (let i = 0; i < 50; i++) {
      const t = newToken();
      expect(t).toHaveLength(10);
      expect(t).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    }
    expect(logisticsStore.get().loads.every((l) => /^[A-Z0-9]{10}$/.test(l.token))).toBe(true);
  });
});

describe("distância e chegada prevista", () => {
  const contract = { id: "k", buyer: "X", city: "Uberaba", grain: "Soja", totalT: 1, deadline: "2026-01-01", lat: -19.7472, lon: -47.9381 };
  const trip: Load = { id: "C-9", day: "2026-01-01", period: "manha", siloId: "silo-e", contractId: "k", plannedT: 37, status: "saiu", token: "ABCDEFGHJK", updatedAt: 0 };

  it("haversine: Ribeirão Preto → Uberaba dá uns 160 km", () => {
    const km = haversineKm(-21.17, -47.81, -19.7472, -47.9381);
    expect(km).toBeGreaterThan(150);
    expect(km).toBeLessThan(170);
    expect(distanceLeftKm({ lat: -21.17, lon: -47.81 }, contract)).toBeCloseTo(km, 5);
    expect(distanceLeftKm(undefined, contract)).toBeUndefined();
    expect(distanceLeftKm({ lat: 0, lon: 0 }, { ...contract, lat: undefined, lon: undefined })).toBeUndefined();
  });

  it("sem velocidade medida usa 60 km/h", () => {
    const now = 1_700_000_000_000;
    const positions: LoadPosition[] = [{ loadId: "C-9", at: now - MIN, lat: -20.75, lon: -47.9 }];
    const eta = etaFor(trip, contract, positions, now)!;
    expect(eta.measured).toBe(false);
    expect(eta.speedKmh).toBe(60);
    expect(eta.at - now).toBeCloseTo((eta.kmLeft / 60) * 3_600_000, -3);
    expect(etaFor(trip, contract, [], now)).toBeUndefined();
  });

  it("com posições nos últimos 10 min usa a velocidade média real", () => {
    const now = 1_700_000_000_000;
    // 10 km em 8 min = 75 km/h
    const positions: LoadPosition[] = [
      { loadId: "C-9", at: now - 8 * MIN, lat: -20.84, lon: -47.9 },
      { loadId: "C-9", at: now - 4 * MIN, lat: -20.795, lon: -47.9 },
      { loadId: "C-9", at: now, lat: -20.75, lon: -47.9 },
      // posição de outra carga não entra
      { loadId: "C-8", at: now, lat: 0, lon: 0 },
    ];
    const eta = etaFor(trip, contract, positions, now)!;
    expect(eta.measured).toBe(true);
    expect(eta.speedKmh).toBeGreaterThan(70);
    expect(eta.speedKmh).toBeLessThan(80);
    expect(eta.kmLeft).toBeCloseTo(haversineKm(-20.75, -47.9, contract.lat, contract.lon), 5);
  });

  it("caminhão parado nos últimos 10 min volta para 60 km/h", () => {
    const now = 1_700_000_000_000;
    const positions: LoadPosition[] = [
      { loadId: "C-9", at: now - 9 * MIN, lat: -20.75, lon: -47.9 },
      { loadId: "C-9", at: now, lat: -20.7501, lon: -47.9 },
    ];
    expect(etaFor(trip, contract, positions, now)!.measured).toBe(false);
  });
});
