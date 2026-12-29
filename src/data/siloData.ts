/**
 * Dados de EXEMPLO no formato silo → cabo → ponto (plano/11-telas.md).
 * Quando o banco for ligado, só este arquivo muda: a tela lê estes tipos.
 */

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

export interface Reading {
  /** epoch em ms */
  at: number;
  value: number;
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
  aeratedDaysAgo?: number;
}

const RECIPES: Record<string, Recipe> = {
  "silo-a": { name: "Silo A", grain: "Feijão", capacityT: 500, height: 12, diameter: 8, level: 11, cables: 3, peak: 24.5, hot: [1, 3], rise: 0.3, riseDays: 7, co2: 470, co2Rise: 0, aeratedDaysAgo: 3 },
  "silo-b": { name: "Silo B", grain: "Trigo", capacityT: 1000, height: 16, diameter: 10, level: 13, cables: 5, peak: 22.8, hot: [2, 5], rise: 0.2, riseDays: 7, co2: 450, co2Rise: 0, aeratedDaysAgo: 6 },
  "silo-c": { name: "Silo C", grain: "Milho", capacityT: 800, height: 14, diameter: 10, level: 10.5, cables: 5, peak: 26.3, hot: [3, 3], rise: 0.9, riseDays: 8, co2: 540, co2Rise: 90, mute: [0, 1], aeratedDaysAgo: 15 },
  "silo-d": { name: "Silo D", grain: "Café", capacityT: 300, height: 10, diameter: 7, level: 6, cables: 3, peak: 32.1, hot: [1, 1], rise: 6.8, riseDays: 6, co2: 520, co2Rise: 430 },
  "silo-e": { name: "Silo E", grain: "Soja", capacityT: 1200, height: 18, diameter: 12, level: 14.5, cables: 5, peak: 23.1, hot: [2, 4], rise: 0.2, riseDays: 7, co2: 460, co2Rise: 0, aeratedDaysAgo: 9 },
  "silo-f": { name: "Silo F", grain: "Arroz", capacityT: 400, height: 12, diameter: 8, level: 10, cables: 3, peak: 25.0, hot: [0, 4], rise: 0.4, riseDays: 7, co2: 500, co2Rise: 0, aeratedDaysAgo: 11 },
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

/** temperatura de um ponto `hoursAgo` horas antes da última leitura */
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

/** minutos desde a última leitura da central */
export const LAST_AGE_MIN = 12;

export function lastReadingAt(now: number, silo: Silo, cable: number, point: number) {
  const mute = recipeFor(silo).mute;
  const isMute = mute && mute[0] === cable && mute[1] === point;
  return now - LAST_AGE_MIN * 60_000 - (isMute ? 26 * HOUR : 0);
}

export function pointReading(now: number, silo: Silo, cable: number, point: number, hoursAgo = 0): Reading {
  const last = lastReadingAt(now, silo, cable, point);
  return { at: last - hoursAgo * HOUR, value: temperatureAt(silo, cable, point, hoursAgo) };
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
  return {
    at,
    co2: Math.round(r.co2 + r.co2Rise * ramp + Math.sin(hoursAgo / 7) * 12),
    tempOut: round1(tempOut),
    tempIn: round1(25 + day * 2.5 + weather),
    humOut: Math.round(66 - day * 16 - weather * 6),
    humIn: Math.round(60 - day * 5 + (r.co2Rise > 200 ? 8 * ramp : 0)),
  };
}

/** corridas de aeração dos últimos 60 dias, da mais nova para a mais velha (começam à noite, de 4 a 10 h) */
export function aerations(now: number, silo: Silo): Aeration[] {
  const r = recipeFor(silo);
  if (r.aeratedDaysAgo === undefined) return [];
  const seed = silo.id.charCodeAt(silo.id.length - 1);
  const runs: Aeration[] = [];
  let daysAgo = r.aeratedDaysAgo;
  for (let i = 0; daysAgo < 60 && i < 8; i++) {
    const start = new Date(now - daysAgo * 24 * HOUR);
    start.setHours(20 + ((seed + i) % 3), 0, 0, 0);
    const hours = 4 + ((seed * 7 + i * 3) % 7);
    runs.push({ from: start.getTime(), to: start.getTime() + hours * HOUR });
    daysAgo += 5 + ((seed + i * 5) % 6);
  }
  return runs;
}
