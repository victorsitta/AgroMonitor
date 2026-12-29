/**
 * Regras de alerta de temperatura (plano/12-regras-de-alerta.md).
 * Os valores são PROPOSTA: precisam ser validados por um agrônomo antes de ir a um cliente.
 */
import { DEFAULT_GAS_LIMITS, type GasLimits } from "@/data/farm";
import { safeMoisture, type GrainLimits } from "@/data/grains";
import type { Silo, SiloState } from "@/data/siloData";

export type Level = "normal" | "atencao" | "critico";

export const LEVEL_LABEL: Record<Level, string> = { normal: "Normal", atencao: "Atenção", critico: "Crítico" };

/** limites padrão; os de temperatura podem mudar por grão em Configurações */
export const LIMITS = {
  attention: 25,
  critical: 35,
  /** subida em 24 h ou em 7 dias que pede atenção */
  rise: 2,
  /** subida em 7 dias que caracteriza foco de calor */
  hotspotRise: 5,
  /** quanto acima da mediana dos vizinhos caracteriza foco de calor */
  hotspotGap: 5,
  outOfRange: [-10, 80] as const,
  /** sem leitura por mais que isso (3 ciclos de 1 h) = sensor mudo */
  muteAfterMin: 180,
};

/* ---------- umidade do grão e CO₂ (só exibição por enquanto: não entram na situação do silo) ---------- */

/** faixa em que um sensor de umidade do grão faz sentido; fora dela é leitura estranha */
export const MOISTURE_RANGE = [5, 30] as const;

/** quanto acima da umidade segura do grão vira crítico (pontos percentuais) */
export const MOISTURE_CRITICAL_OVER = 2;

export const moistureInRange = (pct: number) => pct >= MOISTURE_RANGE[0] && pct <= MOISTURE_RANGE[1];

/** umidade do grão contra o seguro de cada grão: acima = atenção; 2 pontos acima = crítico */
export function moistureLevel(pct: number, grain: string): Level {
  const safe = safeMoisture(grain);
  if (!moistureInRange(pct)) return "normal";
  if (pct > safe + MOISTURE_CRITICAL_OVER) return "critico";
  if (pct > safe) return "atencao";
  return "normal";
}

/** CO₂ no grão: acima de 1 500 ppm atenção, acima de 3 000 ppm crítico (padrão; muda em Configurações) */
export function co2Level(ppm: number, limits: GasLimits = DEFAULT_GAS_LIMITS): Level {
  if (ppm >= limits.co2Critical) return "critico";
  if (ppm >= limits.co2Attention) return "atencao";
  return "normal";
}

/** frase curta para a legenda e para o painel do ponto */
export function gasNote(measure: "moisture" | "co2", level: Level, grain: string, limits: GasLimits = DEFAULT_GAS_LIMITS): string {
  if (measure === "moisture") {
    const safe = safeMoisture(grain);
    if (level === "critico") return `Mais de ${safe + MOISTURE_CRITICAL_OVER} %: grão molhado, risco de mofo. Confira por amostra.`;
    if (level === "atencao") return `Acima dos ${safe} % seguros para ${grain.toLowerCase()}: acompanhe e aere com ar seco.`;
    return `Dentro do seguro para ${grain.toLowerCase()} (até ${safe} %).`;
  }
  if (level === "critico") return `Acima de ${limits.co2Critical.toLocaleString("pt-BR")} ppm: deterioração em andamento. Avise o responsável técnico.`;
  if (level === "atencao") return `Acima de ${limits.co2Attention.toLocaleString("pt-BR")} ppm: o grão está respirando mais. Confira o ponto nas próximas 24 h.`;
  return `Abaixo de ${limits.co2Attention.toLocaleString("pt-BR")} ppm: grão quieto.`;
}

export interface PointInput {
  value: number;
  value24h: number;
  value7d: number;
  ageMin: number;
  height: number;
  /** pontos logo acima, abaixo e na mesma altura nos cabos ao lado */
  neighbors: number[];
}

export type PointKind = "ok" | "acima-do-grao" | "mudo" | "defeito";

export type Cause = "foco" | "temperatura" | "subindo";

export interface PointResult {
  kind: PointKind;
  level: Level;
  cause?: Cause;
}

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function evaluatePoint(p: PointInput, level: number, state: SiloState, limits: GrainLimits = LIMITS): PointResult {
  if (state === "vazio" || p.height > level) return { kind: "acima-do-grao", level: "normal" };

  const [min, max] = LIMITS.outOfRange;
  const impossible = p.value < min || p.value > max || p.value === 85;
  if (impossible) {
    // temperatura alta nunca é descartada em silêncio
    return p.value > max
      ? { kind: "defeito", level: "critico", cause: "temperatura" }
      : { kind: "defeito", level: state === "manutencao" ? "normal" : "atencao" };
  }
  if (p.ageMin > LIMITS.muteAfterMin) {
    return { kind: "mudo", level: state === "manutencao" ? "normal" : "atencao" };
  }

  // enquanto o grão está sendo movimentado, a subida rápida não diz nada
  const watchRise = state !== "movimentando";
  const day = p.value - p.value24h;
  const week = p.value - p.value7d;
  const gap = p.neighbors.length ? p.value - median(p.neighbors) : 0;

  if (watchRise && (week >= LIMITS.hotspotRise || (gap >= LIMITS.hotspotGap && day >= 1))) {
    return { kind: "ok", level: "critico", cause: "foco" };
  }
  if (p.value > limits.critical) return { kind: "ok", level: "critico", cause: "temperatura" };
  if (p.value > limits.attention) return { kind: "ok", level: "atencao", cause: "temperatura" };
  if (watchRise && (day > LIMITS.rise || week > LIMITS.rise)) return { kind: "ok", level: "atencao", cause: "subindo" };
  return { kind: "ok", level: "normal" };
}

export interface EvaluatedPoint extends PointInput, PointResult {
  id: string;
  cable: number;
  index: number;
  cableLabel: string;
}

export interface Evaluation {
  level: Level;
  /** falso quando nenhum ponto dentro do grão tem leitura válida: aí "Normal" não vale */
  measuring: boolean;
  /** pontos na ordem cabo → altura */
  points: EvaluatedPoint[];
  /** ponto mais quente dentro do grão, com leitura válida */
  hottest?: EvaluatedPoint;
  /** ponto que mais pesa na situação do silo */
  worst?: EvaluatedPoint;
  muted: EvaluatedPoint[];
  average?: number;
}

export type ReadAt = (cable: number, point: number) => Pick<PointInput, "value" | "value24h" | "value7d" | "ageMin">;

const RANK: Record<Level, number> = { normal: 0, atencao: 1, critico: 2 };

export function evaluateSilo(silo: Silo, level: number, state: SiloState, read: ReadAt, limits: GrainLimits = LIMITS): Evaluation {
  const grid = silo.cables.map((cable, c) => cable.points.map((_, p) => read(c, p)));
  const inGrain = (c: number, p: number) => silo.cables[c]?.points[p] !== undefined && silo.cables[c].points[p].height <= level;

  const points = silo.cables.flatMap((cable, c) =>
    cable.points.map((point, p): EvaluatedPoint => {
      const neighbors = [[c, p - 1], [c, p + 1], [c - 1, p], [c + 1, p]]
        .filter(([nc, np]) => inGrain(nc, np) && grid[nc][np].ageMin <= LIMITS.muteAfterMin)
        .map(([nc, np]) => grid[nc][np].value);
      const input: PointInput = { ...grid[c][p], height: point.height, neighbors };
      return { ...input, ...evaluatePoint(input, level, state, limits), id: point.id, cable: c, index: p, cableLabel: cable.label };
    }),
  );

  const valid = points.filter((p) => p.kind === "ok");
  const worst = [...points]
    .filter((p) => p.level !== "normal")
    .sort((a, b) => RANK[b.level] - RANK[a.level] || Number(b.cause === "foco") - Number(a.cause === "foco") || b.value - a.value)[0];

  return {
    level: worst?.level ?? "normal",
    measuring: valid.length > 0,
    points,
    hottest: [...valid].sort((a, b) => b.value - a.value)[0],
    worst,
    muted: points.filter((p) => p.kind === "mudo"),
    average: valid.length ? valid.reduce((sum, p) => sum + p.value, 0) / valid.length : undefined,
  };
}

const fmt = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export interface Advice {
  title: string;
  detail: string;
  steps: string[];
}

function describeMuted(e: Evaluation): Advice {
  const [first] = e.muted;
  const many = e.muted.length > 1;
  if (first.ageMin > NEVER_AGE_MIN) {
    return {
      title: e.measuring ? "Sensor ainda sem leitura" : "Silo ainda sem leitura",
      detail: e.measuring ? `O cabo ${first.cableLabel}, a ${first.height} m, ainda não mandou nenhuma leitura${many ? ", e outros pontos também" : ""}.` : "A central ainda não mandou nenhuma leitura deste silo.",
      steps: e.measuring ? ["Chame o suporte: os outros sensores estão enviando"] : ["Veja se a central está ligada", "Confira a chave do silo em Configurações, na aba Conexão"],
    };
  }
  return {
    title: many ? `${e.muted.length} sensores pararam de enviar` : "Um sensor parou de enviar",
    detail: `Sem leitura no cabo ${first.cableLabel}, a ${first.height} m, há ${Math.round(first.ageMin / 60)} h${many ? ", e em outros pontos" : ""}.`,
    steps: [
      // se os outros pontos chegam, a central está funcionando
      e.measuring ? "Chame o suporte: os outros sensores estão enviando" : "Veja se a central está ligada",
      "Enquanto isso, este ponto não gera aviso de temperatura",
    ],
  };
}

/** sem leitura há mais que isso (10 anos) é ponto que nunca mandou nada */
export const NEVER_AGE_MIN = 10 * 365 * 1440;

/** o motivo da situação e o que fazer, em linguagem de produtor */
export function describe(e: Evaluation, state: SiloState): Advice {
  const w = e.worst;
  if (state === "vazio") return { title: "Silo vazio", detail: "Os avisos do grão estão desligados.", steps: [] };
  if (!w && !e.measuring) {
    return {
      title: "Sem medição do grão",
      detail: "Nenhum sensor está dentro do grão neste nível, então o sistema não consegue avisar.",
      steps: ["Confira o nível informado", "Vistorie o grão por fora, sem entrar no silo"],
    };
  }
  if (!w) {
    return {
      title: "Nenhum aviso nos cabos",
      detail: "Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina.",
      steps: [],
    };
  }
  if (w.kind === "mudo") return describeMuted(e);
  const where = `cabo ${w.cableLabel}, a ${w.height} m`;
  if (w.kind === "defeito") {
    return {
      title: "Leitura estranha em um ponto",
      detail: `O ${where} marcou ${fmt(w.value)} °C.`,
      steps: ["Confira o grão nesse ponto por outro meio", "Chame o suporte"],
    };
  }
  const title = w.cause === "foco" ? "Foco de calor" : w.cause === "subindo" ? "Grão esquentando" : "Temperatura alta";
  const week = w.value - w.value7d;
  const detail =
    `${fmt(w.value)} °C no ${where}` + (Math.abs(week) >= 0.5 ? `, ${week > 0 ? "+" : ""}${fmt(week)} °C em 7 dias.` : ".");
  // aerar durante o expurgo espalha o gás e estraga o tratamento
  if (state === "expurgo") {
    return {
      title,
      detail,
      steps: ["Avise o responsável pelo expurgo agora", "Não ligue a aeração até ele liberar", "Não entre no silo"],
    };
  }
  const steps =
    w.level === "critico"
      ? ["Avise o responsável técnico agora", "Ligue a aeração se o ar de fora estiver mais frio que o grão", "Não entre no silo"]
      : ["Acompanhe este ponto nas próximas 24 h", "Ligue a aeração se o ar de fora estiver mais frio que o grão"];
  return { title, detail, steps };
}

/** o que mostrar no selo do silo: nem todo silo sem alerta está "Normal" */
export type Situation = Level | "vazio" | "sem-medicao";

export const situationOf = (e: Evaluation, state: SiloState): Situation =>
  state === "vazio" ? "vazio" : e.worst ? e.level : e.measuring ? "normal" : "sem-medicao";

export const SITUATION_RANK: Record<Situation, number> = { critico: 0, atencao: 1, "sem-medicao": 2, normal: 3, vazio: 4 };

export interface Action extends Advice {
  level: "atencao" | "critico";
  pointId?: string;
}

/** o que precisa de alguém neste silo: um item por problema, não um por sensor */
export function actionsFor(e: Evaluation, state: SiloState): Action[] {
  const situation = situationOf(e, state);
  if (situation === "vazio" || situation === "normal") return [];
  const main: Action = { ...describe(e, state), level: situation === "critico" ? "critico" : "atencao", pointId: e.worst?.id };
  const muted = e.muted.find((p) => p.level !== "normal");
  return muted && e.worst?.kind !== "mudo" ? [main, { ...describeMuted(e), level: "atencao", pointId: muted.id }] : [main];
}

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}` : names[0]);

/** a frase que abre o Início */
export function headline(items: { name: string; situation: Situation }[]): string {
  const named = (s: Situation) => items.filter((i) => i.situation === s).map((i) => i.name);
  const critical = named("critico");
  if (critical.length) return `${critical.length > 1 ? "" : "O "}${list(critical)} ${critical.length > 1 ? "precisam" : "precisa"} de você agora.`;
  const attention = [...named("atencao"), ...named("sem-medicao")];
  if (attention.length) return `${attention.length > 1 ? "" : "O "}${list(attention)} ${attention.length > 1 ? "pedem" : "pede"} atenção.`;
  return "Nenhum aviso nos cabos.";
}
