import { describe, expect, it } from "vitest";
import { pointKey } from "./live";
import { buildLiveData, dbSiloList, indexPoints, mapSiloId, type AirRow, type DbCable, type DbPoint, type DbSilo, type DbSiloFull, type HistoryRow, type LastReadingRow } from "./readings";

const KNOWN = ["silo-a", "silo-b", "silo-c"];

describe("id do silo a partir do código do banco", () => {
  it("usa o código quando bate com um silo da plataforma", () => {
    expect(mapSiloId("silo-a", KNOWN)).toBe("silo-a");
    expect(mapSiloId(" silo-b ", KNOWN)).toBe("silo-b");
  });

  it("prefixa com silo- quando o código é só a letra ou um nome", () => {
    expect(mapSiloId("g", KNOWN)).toBe("silo-g");
    expect(mapSiloId("armazem-2", KNOWN)).toBe("silo-armazem-2");
  });

  it("não dobra o prefixo", () => {
    expect(mapSiloId("silo-novo", KNOWN)).toBe("silo-novo");
  });
});

const silos: DbSilo[] = [
  { id: "S1", code: "silo-a" },
  { id: "S2", code: "x" },
];
// posições fora de ordem de propósito: o índice vem da ordem da posição, não da ordem das linhas
const cables: DbCable[] = [
  { id: "C2", silo_id: "S1", position: 2 },
  { id: "C0", silo_id: "S1", position: 0 },
  { id: "C1", silo_id: "S1", position: 1 },
  { id: "CX", silo_id: "S2", position: 0 },
];
const points: DbPoint[] = [
  { id: "P-C0-5", silo_id: "S1", cable_id: "C0", height_m: 5 },
  { id: "P-C0-1", silo_id: "S1", cable_id: "C0", height_m: 1 },
  { id: "P-C0-3", silo_id: "S1", cable_id: "C0", height_m: 3 },
  { id: "P-C2-1", silo_id: "S1", cable_id: "C2", height_m: 1 },
  { id: "P-CX-1", silo_id: "S2", cable_id: "CX", height_m: 1 },
];

describe("endereço de cada ponto", () => {
  it("cabo pela ordem da posição, ponto pela ordem da altura", () => {
    const a = indexPoints(silos, cables, points, KNOWN);
    expect(a["P-C0-1"]).toEqual({ siloId: "silo-a", cableIndex: 0, pointIndex: 0 });
    expect(a["P-C0-3"]).toEqual({ siloId: "silo-a", cableIndex: 0, pointIndex: 1 });
    expect(a["P-C0-5"]).toEqual({ siloId: "silo-a", cableIndex: 0, pointIndex: 2 });
    expect(a["P-C2-1"]).toEqual({ siloId: "silo-a", cableIndex: 2, pointIndex: 0 });
    expect(a["P-CX-1"]).toEqual({ siloId: "silo-x", cableIndex: 0, pointIndex: 0 });
  });

  it("ignora ponto de cabo desconhecido", () => {
    const a = indexPoints(silos, cables, [{ id: "orfao", silo_id: "S1", cable_id: "nao-existe", height_m: 1 }], KNOWN);
    expect(a).toEqual({});
  });
});

describe("montagem do LiveData", () => {
  const last: LastReadingRow[] = [
    { point_id: "P-C0-3", at: "2026-12-29T12:00:00Z", temp: 24.5, co2: 480, moisture: null },
    { point_id: "P-CX-1", at: "2026-12-29T11:50:00Z", temp: 21.2, co2: null, moisture: 13.1 },
    { point_id: "fantasma", at: "2026-12-29T11:50:00Z", temp: 99, co2: null, moisture: null },
  ];
  const history: HistoryRow[] = [
    {
      point_id: "P-C0-3",
      // fora de ordem e com string de número, como o Postgres pode mandar
      samples: [
        [Date.UTC(2026, 11, 29, 6), 24.2],
        [Date.UTC(2026, 11, 29, 0), "23.9" as unknown as number],
      ],
    },
    { point_id: "P-CX-1", samples: null },
  ];
  const air: AirRow[] = [
    { silo_code: "silo-a", at: "2026-12-29T12:00:00Z", co2: 470, temp_in: 25.1, humidity_in: 60, temp_out: 23.4 },
    { silo_code: "x", at: "2026-12-29T12:00:00Z", co2: 500, temp_in: null, humidity_in: 58, temp_out: 22 },
  ];

  const data = buildLiveData({ silos, cables, points, last, history, air, knownIds: KNOWN, fetchedAt: 1 });

  it("põe cada leitura na chave silo/cabo/ponto com o histórico em ordem", () => {
    const p = data.points[pointKey("silo-a", 0, 1)];
    expect(p).toBeDefined();
    expect(p.temp).toBe(24.5);
    expect(p.co2).toBe(480);
    expect(p.moisture).toBeUndefined();
    expect(p.at).toBe(Date.parse("2026-12-29T12:00:00Z"));
    expect(p.history).toEqual([
      { at: Date.UTC(2026, 11, 29, 0), temp: 23.9 },
      { at: Date.UTC(2026, 11, 29, 6), temp: 24.2 },
    ]);
  });

  it("ponto sem histórico fica com lista vazia e ponto desconhecido é ignorado", () => {
    expect(data.points[pointKey("silo-x", 0, 0)].history).toEqual([]);
    expect(Object.keys(data.points)).toHaveLength(2);
  });

  it("ar só entra com as quatro medidas; silo sem código conhecido vira silo-<code>", () => {
    expect(data.air["silo-a"]).toEqual({ at: Date.parse("2026-12-29T12:00:00Z"), co2: 470, tempIn: 25.1, humidityIn: 60, tempOut: 23.4 });
    expect(data.air["silo-x"]).toBeUndefined();
    expect(data.fetchedAt).toBe(1);
  });
});

describe("a lista de silos vem do banco", () => {
  const rows: DbSiloFull[] = [
    { id: "S2", code: "x", name: "Armazém", grain: "Milho", capacity_t: "800", height_m: "14", diameter_m: "10" },
    { id: "S1", code: "silo-a", name: "Silo A", grain: "Feijão", capacity_t: 500, height_m: 12, diameter_m: 8 },
  ];

  it("monta cada silo com as medidas, os cabos e os pontos do banco, em ordem de código", () => {
    const list = dbSiloList(rows, cables, KNOWN);
    expect(list.map((s) => s.id)).toEqual(["silo-a", "silo-x"]);
    const a = list[0];
    expect(a).toMatchObject({ name: "Silo A", grain: "Feijão", capacityT: 500, height: 12, diameter: 8, custom: false });
    expect(a.cables).toHaveLength(3);
    expect(a.cables[0].points.map((p) => p.height)).toEqual([1, 3, 5, 7, 9, 11]);
    expect(list[1].cables).toHaveLength(1);
    expect(list[1].capacityT).toBe(800);
  });

  it("sem nível informado conta como cheio e armazenando, para todo sensor valer", () => {
    const [a] = dbSiloList(rows, cables, KNOWN);
    expect(a.level).toBe(12);
    expect(a.state).toBe("armazenando");
  });

  it("sem silos no banco, a lista é vazia (nada de exemplo)", () => {
    expect(dbSiloList([], [], KNOWN)).toEqual([]);
  });
});
