import { afterEach, describe, expect, it } from "vitest";
import { createStore, emptyFor, resetDemo, setStoresLive, storesLive } from "./store";

describe("o vazio de um store ao vivo", () => {
  it("lista vira lista vazia", () => {
    expect(emptyFor("calendar", [{ id: "ev1" }])).toEqual([]);
  });

  it("objeto: cada lista de primeiro nível esvazia; padrões e mapas ficam", () => {
    const seed = { farm: { name: "Santa Luzia" }, contacts: [{ id: "c1" }], limits: { Milho: { attention: 25, critical: 35 } }, connection: { intervalMin: 60 } };
    expect(emptyFor("settings", seed)).toEqual({ farm: { name: "Santa Luzia" }, contacts: [], limits: { Milho: { attention: 25, critical: 35 } }, connection: { intervalMin: 60 } });
  });

  it("mapas por id (silos, silo-specs, equipment) ficam sem os itens do exemplo", () => {
    expect(emptyFor("silos", { "silo-a": { level: 11 } })).toEqual({});
    expect(emptyFor("silo-specs", { "silo-x": { name: "X" } })).toEqual({});
    expect(emptyFor("equipment", { co2: { "N-021": { offset: 3 } } })).toEqual({ co2: {} });
  });

  it("não muda o seed original", () => {
    const seed = { contacts: [{ id: "c1" }] };
    emptyFor("settings", seed);
    expect(seed.contacts).toHaveLength(1);
  });
});

describe("modo dos stores", () => {
  afterEach(() => {
    setStoresLive(undefined);
    localStorage.clear();
  });

  it("nos testes o padrão é exemplo: o store nasce com o seed", () => {
    expect(storesLive()).toBe(false);
    const store = createStore("t-modo-exemplo", () => ({ lista: [1, 2] }));
    expect(store.get()).toEqual({ lista: [1, 2] });
    expect(store.empty()).toEqual({ lista: [1, 2] });
  });

  it("ao vivo o store sincronizado nasce vazio e o local continua com o seed", () => {
    setStoresLive(true);
    const synced = createStore("t-modo-vivo", () => ({ lista: [1, 2], padrao: 7 }));
    const local = createStore("t-modo-local", () => ({ lista: [1, 2] }), { local: true });
    expect(synced.get()).toEqual({ lista: [], padrao: 7 });
    expect(local.get()).toEqual({ lista: [1, 2] });
  });

  it("ao vivo o cache do navegador é separado do exemplo", () => {
    localStorage.setItem("agromonitor_demo_t-cache-sep", JSON.stringify({ v: 4, data: { lista: ["exemplo"] } }));
    setStoresLive(true);
    const store = createStore("t-cache-sep", () => ({ lista: ["seed"] }));
    expect(store.get()).toEqual({ lista: [] });
    store.replace({ lista: ["do-banco"] });
    expect(JSON.parse(localStorage.getItem("agromonitor_live_t-cache-sep") ?? "{}")).toMatchObject({ data: { lista: ["do-banco"] } });
  });

  it("resetar ao vivo esvazia sem gravar; no exemplo volta ao seed", () => {
    setStoresLive(true);
    const live = createStore("t-reset-vivo", () => ({ lista: ["seed"] }));
    live.replace({ lista: ["do-banco"] });
    live.reset();
    expect(live.get()).toEqual({ lista: [] });

    setStoresLive(false);
    const demo = createStore("t-reset-demo", () => ({ lista: ["seed"] }));
    demo.set({ lista: ["mudei"] });
    resetDemo();
    expect(demo.get()).toEqual({ lista: ["seed"] });
  });
});
