/**
 * Dados de EXEMPLO no formato silo → cabo → ponto (plano/11-telas.md).
 * Quando o banco for ligado, só este arquivo muda: a tela lê estes tipos.
 */

import { hasLive, liveAir, liveAirHistory, livePoint, subscribeLive } from "@/lib/backend/live";
import { safeMoisture } from "./grains";

export type SiloState = "vazio" | "movimentando" | "armazenando" | "expurgo" | "manutencao";

export const STATE_LABEL: Record<SiloState, string> = {
  vazio: "Vazio",
  movimentando: "Enchendo ou esvaziando",
  armazenando: "Armazenando",
  expurgo: "Em expurgo",
  manutencao: "Em manutenção",
};

export interface Point {
  id: string;
  /** altura desde a base, em metros */
  height: number;
}

export interface Cable {
  id: string;
  label: string;
  /** posição vista de cima, de -1 a 1 (centro = 0,0) */
  x: number;
  y: number;
  points: Point[];
}

export interface Silo {
  id: string;
  name: string;
  grain: string;
  capacityT: number;
  height: number;
  diameter: number;
  /** altura do grão informada, em metros */
  level: number;
  state: SiloState;
  cables: Cable[];
  /** criado pelo produtor na tela de Configurações (os de exemplo não têm) */
  custom?: boolean;
}

/** o que um sensor do cabo mede: temperatura sempre; umidade do grão e CO₂ quando o sensor tem */
export type Measure = "temp" | "moisture" | "co2";

export interface Reading {
  /** epoch em ms */
  at: number;
  /** temperatura (°C); `value` fica por compatibilidade, é o mesmo número */
  value: number;
  temp: number;
  /** umidade do grão (%) */
  moisture?: number;
  /** CO₂ no grão (ppm) */
  co2?: number;
}

export interface AirSample {
  at: number;
  co2: number;
  tempIn: number;
  tempOut: number;
  humIn: number;
  humOut: number;
}

export interface Aeration {
  from: number;
  to: number;
}

export const HOUR = 3_600_000;
export const HISTORY_HOURS = 90 * 24;

interface Recipe {
  name: string;
  grain: string;
  capacityT: number;
  height: number;
  diameter: number;
  level: number;
  cables: number;
  /** temperatura do ponto mais quente agora */
  peak: number;
  /** ponto mais quente: índice do cabo e da altura */
  hot: [number, number];
  /** quanto o ponto quente subiu (°C) e em quantos dias */
  rise: number;
  riseDays: number;
  co2: number;
  co2Rise: number;
  /** ponto que parou de enviar */
  mute?: [number, number];
  /** sensor de umidade com leitura fora da faixa (marca 0 %) */
  wetFault?: [number, number];
}

const RECIPES: Record<string, Recipe> = {
  "silo-a": { name: "Silo A", grain: "Feijão", capacityT: 500, height: 12, diameter: 8, level: 11, cables: 3, peak: 24.5, hot: [1, 3], rise: 0.3, riseDays: 7, co2: 470, co2Rise: 0 },
  "silo-b": { name: "Silo B", grain: "Trigo", capacityT: 1000, height: 16, diameter: 10, level: 13, cables: 5, peak: 22.8, hot: [2, 5], rise: 0.2, riseDays: 7, co2: 450, co2Rise: 0, wetFault: [4, 2] },
  "silo-c": { name: "Silo C", grain: "Milho", capacityT: 800, height: 14, diameter: 10, level: 10.5, cables: 5, peak: 26.3, hot: [3, 3], rise: 0.9, riseDays: 8, co2: 540, co2Rise: 90, mute: [0, 1] },
  "silo-d": { name: "Silo D", grain: "Café", capacityT: 300, height: 10, diameter: 7, level: 6, cables: 3, peak: 32.1, hot: [1, 1], rise: 6.8, riseDays: 6, co2: 520, co2Rise: 430 },
  "silo-e": { name: "Silo E", grain: "Soja", capacityT: 1200, height: 18, diameter: 12, level: 14.5, cables: 5, peak: 23.1, hot: [2, 4], rise: 0.2, riseDays: 7, co2: 460, co2Rise: 0 },
  "silo-f": { name: "Silo F", grain: "Arroz", capacityT: 400, height: 12, diameter: 8, level: 10, cables: 3, peak: 25.0, hot: [0, 4], rise: 0.4, riseDays: 7, co2: 500, co2Rise: 0 },
};

/** nome e posição dos cabos, na ordem em que aparecem no corte do silo */
const LAYOUTS: Record<number, [string, number, number][]> = {
  1: [["Centro", 0, 0]],
  3: [["Oeste", -0.6, 0], ["Centro", 0, 0], ["Leste", 0.6, 0]],
  5: [["Oeste", -0.65, 0], ["Norte", 0, -0.65], ["Centro", 0, 0], ["Sul", 0, 0.65], ["Leste", 0.65, 0]],
};

export interface SiloSpec {
  name: string;
  grain: string;
  capacityT: number;
  height: number;
  diameter: number;
  level: number;
  /** 1, 3 ou 5 cabos; os sensores ficam a cada 2 m desde 1 m */
  cables: number;
  state?: SiloState;
  custom?: boolean;
}

/** monta um silo (cabos e pontos) a partir das medidas: vale para os de exemplo e para os criados pelo produtor */
export function buildSilo(id: string, r: SiloSpec): Silo {
  const heights: number[] = [];
  for (let h = 1; h < r.height; h += 2) heights.push(h);
  const layout = LAYOUTS[r.cables] ?? LAYOUTS[3];
  return {
    id,
    name: r.name,
    grain: r.grain,
    capacityT: r.capacityT,
    height: r.height,
    diameter: r.diameter,
    level: r.level,
    state: r.state ?? "armazenando",
    custom: r.custom,
    cables: layout.map(([label, x, y], c) => ({
      id: `${id}-c${c + 1}`,
      label,
      x,
      y,
      points: heights.map((height, p) => ({ id: `${id}-c${c + 1}-p${p + 1}`, height })),
    })),
  };
}

export const SEED_SILO_IDS = Object.keys(RECIPES);

/** a lista viva de silos: os de exemplo e os que o produtor criar (ver lib/siloStore) */
export const silos: Silo[] = Object.entries(RECIPES).map(([id, r]) => buildSilo(id, r));

const siloListeners = new Set<() => void>();
let siloVersion = 0;

/** troca a lista inteira no lugar, para quem já importou `silos` ver a mudança */
export function setSilos(list: Silo[]) {
  silos.splice(0, silos.length, ...list);
  siloVersion++;
  siloListeners.forEach((fn) => fn());
}

export function subscribeSilos(fn: () => void) {
  siloListeners.add(fn);
  return () => {
    siloListeners.delete(fn);
  };
}

export const silosVersion = () => siloVersion;

// leitura real chegou: quem acompanha a lista de silos recalcula
subscribeLive(() => {
  siloVersion++;
  siloListeners.forEach((fn) => fn());
});

export const findSilo = (id: string) => silos.find((s) => s.id === id);

/** silo criado pelo produtor: leituras calmas, sem foco nem sensor mudo */
function recipeFor(silo: Silo): Recipe {
  const known = RECIPES[silo.id];
  if (known) return known;
  const n = noise(silo.id);
  return {
    name: silo.name,
    grain: silo.grain,
    capacityT: silo.capacityT,
    height: silo.height,
    diameter: silo.diameter,
    level: silo.level,
    cables: silo.cables.length,
    peak: round1(21.5 + n * 2),
    hot: [Math.floor(silo.cables.length / 2), Math.min(1, Math.max(0, (silo.cables[0]?.points.length ?? 1) - 1))],
    rise: 0.2,
    riseDays: 7,
    co2: 440 + Math.round(n * 40),
    co2Rise: 0,
  };
}

export const siloName = (id: string) => findSilo(id)?.name ?? id;

/** número estável entre 0 e 1 a partir de um texto */
const noise = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** temperatura de exemplo de um ponto `hoursAgo` horas antes da última leitura */
function temperatureAt(silo: Silo, cable: number, point: number, hoursAgo: number) {
  const r = recipeFor(silo);
  const [hc, hp] = r.hot;
  const distance = Math.abs(cable - hc) + Math.abs(point - hp);
  const isHot = distance === 0;
  const ramp = Math.max(0, 1 - hoursAgo / (r.riseDays * 24));
  const before = r.peak - r.rise;
  const spread = noise(silo.cables[cable].points[point].id);
  const base = Math.min(r.peak, before) - 0.4 - spread * 1.3;
  // oscilação lenta, igual para o silo todo, para o histórico longo não ser uma reta
  const season = Math.sin((hoursAgo / 24 / 45) * Math.PI) * 1.4;
  const value = isHot ? before + r.rise * ramp : base + (distance === 1 ? r.rise * 0.25 * ramp : 0);
  return round1(value - season);
}

/** quanto o foco pesa num ponto: 1 no foco, 0,45 ao lado, 0,15 a dois passos, 0 longe */
function focusWeight(silo: Silo, cable: number, point: number, hoursAgo: number) {
  const r = recipeFor(silo);
  const [hc, hp] = r.hot;
  const distance = Math.abs(cable - hc) + Math.abs(point - hp);
  const ramp = Math.max(0, 1 - hoursAgo / (r.riseDays * 24));
  const near = distance === 0 ? 1 : distance === 1 ? 0.45 : distance === 2 ? 0.15 : 0;
  return near * ramp;
}

/** umidade do grão (%) de exemplo: perto do seguro do grão, subindo um pouco onde esquenta */
export function moistureAt(silo: Silo, cable: number, point: number, hoursAgo = 0) {
  const r = recipeFor(silo);
  const fault = r.wetFault;
  if (fault && fault[0] === cable && fault[1] === point) return 0;
  const spread = noise(`${silo.cables[cable].points[point].id}-u`);
  // o grão entra um pouco abaixo do seguro; o fundo fica mais úmido que o topo
  const base = safeMoisture(silo.grain) - 1.1 + spread * 0.8 + (1 - point / Math.max(1, silo.cables[cable].points.length)) * 0.4;
  // onde esquenta, a respiração do grão molha: até +1,8 % no foco de um silo com subida forte
  const heat = focusWeight(silo, cable, point, hoursAgo) * Math.min(1.8, r.rise * 0.27);
  return round1(Math.min(15, Math.max(11, base + heat)));
}

/** ajuste de calibração do sensor de CO₂ de cada silo (ppm), gravado em Equipamentos */
const co2Offsets: Record<string, number> = {};
export function setCo2Offset(siloId: string, offset: number) {
  co2Offsets[siloId] = offset;
}

/** CO₂ no grão (ppm) de exemplo: perto do ar fora de foco, alto perto do foco */
export function co2At(silo: Silo, cable: number, point: number, hoursAgo = 0) {
  const r = recipeFor(silo);
  const spread = noise(`${silo.cables[cable].points[point].id}-c`);
  const base = r.co2 - 40 + spread * 70;
  // o foco produz CO₂: um silo com subida de 430 ppm no ar chega a ~2 000 ppm dentro do grão
  const focus = focusWeight(silo, cable, point, hoursAgo) * r.co2Rise * 4;
  const offset = co2Offsets[silo.id] ?? 0;
  return Math.round(Math.min(3000, Math.max(380, base + focus + Math.sin(hoursAgo / 9) * 8 + offset)));
}

/** minutos desde a última leitura da central */
export const LAST_AGE_MIN = 12;

/** o "quando" de um ponto que ainda não mandou nenhuma leitura */
export const NEVER_AT = 0;

/** leitura real do ponto, se o banco já entregou; `undefined` manda usar o exemplo */
function liveReading(silo: Silo, cable: number, point: number, hoursAgo: number): Reading | undefined {
  if (!hasLive()) return undefined;
  const lp = livePoint(silo.id, cable, point);
  // com o banco ligado, ponto sem leitura é ponto sem leitura: nunca cai no exemplo
  if (!lp) return { at: NEVER_AT, value: 0, temp: 0 };
  if (hoursAgo <= 0) return { at: lp.at, value: lp.temp, temp: lp.temp, moisture: lp.moisture, co2: lp.co2 };
  const target = lp.at - hoursAgo * HOUR;
  // a amostra do histórico mais perto do instante pedido
  let best = lp.history[0];
  for (const sample of lp.history) if (Math.abs(sample.at - target) < Math.abs((best?.at ?? Infinity) - target)) best = sample;
  if (!best) return { at: target, value: lp.temp, temp: lp.temp };
  return { at: best.at, value: best.temp, temp: best.temp, moisture: best.moisture, co2: best.co2 };
}

export function lastReadingAt(now: number, silo: Silo, cable: number, point: number) {
  const live = liveReading(silo, cable, point, 0);
  if (live) return live.at;
  const mute = recipeFor(silo).mute;
  const isMute = mute && mute[0] === cable && mute[1] === point;
  return now - LAST_AGE_MIN * 60_000 - (isMute ? 26 * HOUR : 0);
}

/** a leitura do ponto: real quando o banco entregou, senão o exemplo */
export function pointReading(now: number, silo: Silo, cable: number, point: number, hoursAgo = 0): Reading {
  const live = liveReading(silo, cable, point, hoursAgo);
  if (live) return live;
  const last = lastReadingAt(now, silo, cable, point);
  const temp = temperatureAt(silo, cable, point, hoursAgo);
  return { at: last - hoursAgo * HOUR, value: temp, temp, moisture: moistureAt(silo, cable, point, hoursAgo), co2: co2At(silo, cable, point, hoursAgo) };
}

/** a leitura do ponto naquela hora, ou `undefined` se ninguém mediu perto dela (para gráficos e relatórios) */
export function measuredReading(now: number, silo: Silo, cable: number, point: number, hoursAgo = 0): Reading | undefined {
  const reading = pointReading(now, silo, cable, point, hoursAgo);
  if (reading.at === NEVER_AT) return undefined;
  const wanted = lastReadingAt(now, silo, cable, point) - hoursAgo * HOUR;
  return Math.abs(reading.at - wanted) > 12 * HOUR ? undefined : reading;
}

/** o valor de uma medida numa leitura */
export const measureOf = (reading: Reading, measure: Measure): number | undefined => (measure === "temp" ? reading.temp : measure === "moisture" ? reading.moisture : reading.co2);

export type MeasuredAir = Omit<AirSample, "humOut"> & { humOut?: number };

/** o ar que a central mediu naquela hora: com o banco ligado só o que está nele; sem banco, o exemplo */
export function measuredAir(now: number, silo: Silo, hoursAgo: number): MeasuredAir | undefined {
  if (!hasLive()) return airSample(now, silo, hoursAgo);
  const target = now - hoursAgo * HOUR;
  const last = liveAir(silo.id);
  let best = last;
  for (const s of liveAirHistory(silo.id)) if (Math.abs(s.at - target) < Math.abs((best?.at ?? Infinity) - target)) best = s;
  if (!best || (hoursAgo > 0 && Math.abs(best.at - target) > 6 * HOUR)) return undefined;
  return { at: best.at, co2: best.co2, tempIn: best.tempIn, tempOut: best.tempOut, humIn: best.humidityIn };
}

/** ar medido no silo; `hoursAgo` negativo é estimativa para as próximas horas */
export function airSample(now: number, silo: Silo, hoursAgo: number): AirSample {
  const r = recipeFor(silo);
  const at = now - LAST_AGE_MIN * 60_000 - hoursAgo * HOUR;
  const hour = new Date(at).getHours() + new Date(at).getMinutes() / 60;
  const day = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
  const weather = Math.sin((hoursAgo / 24 / 6) * Math.PI);
  const ramp = Math.max(0, 1 - Math.max(0, hoursAgo) / (r.riseDays * 24));
  const tempOut = 23 + day * 5.5 + weather * 2;
  const example: AirSample = {
    at,
    co2: Math.round(r.co2 + r.co2Rise * ramp + Math.sin(hoursAgo / 7) * 12),
    tempOut: round1(tempOut),
    tempIn: round1(25 + day * 2.5 + weather),
    humOut: Math.round(66 - day * 16 - weather * 6),
    humIn: Math.round(60 - day * 5 + (r.co2Rise > 200 ? 8 * ramp : 0)),
  };
  // o ar de agora vem do banco quando ele já entregou; o passado e a estimativa seguem o exemplo
  const live = hoursAgo === 0 && hasLive() ? liveAir(silo.id) : undefined;
  if (!live) return example;
  return { at: live.at, co2: live.co2, tempIn: live.tempIn, tempOut: live.tempOut, humIn: live.humidityIn, humOut: example.humOut };
}
