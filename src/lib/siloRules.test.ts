import { describe, expect, it } from "vitest";
import { co2At, moistureAt, pointReading, silos, type Silo, type SiloState } from "@/data/siloData";
import { actionsFor, co2Level, describe as advise, evaluatePoint, gasNote, headline, moistureInRange, moistureLevel, situationOf, type PointInput } from "@/lib/siloRules";
import { evaluateNow } from "@/lib/siloStore";

const base: PointInput = { value: 22, value24h: 22, value7d: 22, ageMin: 10, height: 3, neighbors: [22, 22] };
const at = (patch: Partial<PointInput>, level = 8, state = "armazenando" as const) =>
  evaluatePoint({ ...base, ...patch }, level, state);

describe("regras de um ponto", () => {
  it("ignora o ponto acima do grão, mesmo quente", () => {
    expect(at({ value: 40, height: 9 })).toEqual({ kind: "acima-do-grao", level: "normal" });
  });

  it("separa atenção de crítico pelo limite", () => {
    expect(at({ value: 25, value24h: 25, value7d: 25 }).level).toBe("normal");
    expect(at({ value: 25.1, value24h: 25, value7d: 25 }).level).toBe("atencao");
    expect(at({ value: 35.5, value24h: 35.5, value7d: 35.5, neighbors: [35] }).level).toBe("critico");
  });

  it("aponta subida e foco de calor antes do limite", () => {
    expect(at({ value: 24.5, value24h: 22 })).toMatchObject({ level: "atencao", cause: "subindo" });
    expect(at({ value: 24.5, value7d: 19 })).toMatchObject({ level: "critico", cause: "foco" });
  });

  it("não usa a subida enquanto o grão está sendo movimentado", () => {
    expect(evaluatePoint({ ...base, value: 24.5, value7d: 19 }, 8, "movimentando").level).toBe("normal");
  });

  it("trata sensor mudo e leitura impossível", () => {
    expect(at({ ageMin: 200 })).toMatchObject({ kind: "mudo", level: "atencao" });
    expect(at({ value: -127 })).toMatchObject({ kind: "defeito", level: "atencao" });
    expect(at({ value: 85 })).toMatchObject({ kind: "defeito", level: "critico" });
  });
});

describe("silos de exemplo", () => {
  const now = new Date("2026-12-28T12:00:00").getTime();
  const evaluate = (silo: Silo, level = silo.level, state: SiloState = silo.state) =>
    evaluateNow(silo, { level, state }, now);

  it("têm a situação esperada", () => {
    const levels = Object.fromEntries(silos.map((s) => [s.id, evaluate(s).level]));
    expect(levels).toEqual({
      "silo-a": "normal",
      "silo-b": "normal",
      "silo-c": "atencao",
      "silo-d": "critico",
      "silo-e": "normal",
      "silo-f": "normal",
    });
  });

  it("mostram o foco do Silo D e o sensor mudo do Silo C", () => {
    const d = evaluate(silos[3]);
    expect(d.worst).toMatchObject({ cause: "foco", value: 32.1 });
    expect(evaluate(silos[2]).muted).toHaveLength(1);
  });

  it("nunca mandam ligar a aeração durante o expurgo", () => {
    const steps = advise(evaluate(silos[3], silos[3].level, "expurgo"), "expurgo").steps.join(" ");
    expect(steps).toContain("Não ligue a aeração");
    expect(steps).not.toContain("Ligue a aeração");
  });

  it("não dizem que está tudo bem quando nenhum sensor está no grão", () => {
    const e = evaluate(silos[0], 0.5);
    expect(e.measuring).toBe(false);
    expect(advise(e, "armazenando").title).toBe("Sem medição do grão");
  });

  it("viram um item por problema no Início", () => {
    expect(actionsFor(evaluate(silos[0]), "armazenando")).toEqual([]);
    expect(actionsFor(evaluate(silos[3]), "armazenando").map((a) => a.title)).toEqual(["Foco de calor"]);
    expect(actionsFor(evaluate(silos[2]), "armazenando").map((a) => a.title)).toEqual(["Temperatura alta", "Um sensor parou de enviar"]);
    expect(actionsFor(evaluate(silos[3], silos[3].level, "vazio"), "vazio")).toEqual([]);
  });

  it("sem sensor no grão pedem atenção em vez de sumir", () => {
    const e = evaluate(silos[0], 0.5);
    expect(situationOf(e, "armazenando")).toBe("sem-medicao");
    expect(actionsFor(e, "armazenando")).toHaveLength(1);
  });
});

describe("frase do Início", () => {
  it("fala primeiro do que é crítico", () => {
    const d = { name: "Silo D", situation: "critico" as const };
    const c = { name: "Silo C", situation: "atencao" as const };
    const a = { name: "Silo A", situation: "normal" as const };
    expect(headline([a, c, d])).toBe("O Silo D precisa de você agora.");
    expect(headline([d, { ...d, name: "Silo B" }])).toBe("Silo D e Silo B precisam de você agora.");
    expect(headline([a, c])).toBe("O Silo C pede atenção.");
    expect(headline([a])).toBe("Nenhum aviso nos cabos.");
  });
});

describe("umidade do grão e CO₂ (só exibição)", () => {
  it("compara a umidade com o seguro de cada grão", () => {
    expect(moistureLevel(13.5, "Soja")).toBe("normal");
    expect(moistureLevel(14.5, "Soja")).toBe("atencao");
    expect(moistureLevel(16.5, "Soja")).toBe("critico");
    expect(moistureLevel(12.5, "Café")).toBe("atencao");
    // fora da faixa do sensor não é grão molhado: é leitura estranha
    expect(moistureInRange(0)).toBe(false);
    expect(moistureLevel(0, "Soja")).toBe("normal");
  });

  it("separa atenção e crítico de CO₂ pelos limites padrão e pelos configurados", () => {
    expect(co2Level(900)).toBe("normal");
    expect(co2Level(1500)).toBe("atencao");
    expect(co2Level(3000)).toBe("critico");
    expect(co2Level(1200, { co2Attention: 1000, co2Critical: 2000 })).toBe("atencao");
    expect(gasNote("co2", "atencao", "Milho")).toContain("1.500 ppm");
    expect(gasNote("moisture", "normal", "Trigo")).toContain("13 %");
  });

  it("gera umidade e CO₂ coerentes com a receita de cada silo", () => {
    silos.forEach((silo) =>
      silo.cables.forEach((_, c) =>
        silo.cables[c].points.forEach((_, p) => {
          const m = moistureAt(silo, c, p);
          const g = co2At(silo, c, p);
          expect(m === 0 || (m >= 11 && m <= 15)).toBe(true);
          expect(g).toBeGreaterThanOrEqual(380);
          expect(g).toBeLessThanOrEqual(3000);
        }),
      ),
    );
    // o foco do Silo D (café) está mais úmido que o resto e com CO₂ em atenção
    const d = silos[3];
    const focus = co2At(d, 1, 1);
    expect(focus).toBeGreaterThan(1500);
    expect(co2At(d, 0, 0)).toBeLessThan(focus);
    expect(moistureAt(d, 1, 1)).toBeGreaterThan(moistureAt(d, 2, 0));
    // o Silo B tem um sensor de umidade com leitura estranha
    expect(moistureAt(silos[1], 4, 2)).toBe(0);
    // a leitura do ponto traz as três medidas
    const now = new Date("2026-12-28T12:00:00").getTime();
    const r = pointReading(now, d, 1, 1);
    expect(r.temp).toBe(r.value);
    expect(r.moisture).toBeDefined();
    expect(r.co2).toBe(focus);
  });
});
