/**
 * As três medidas de um ponto do cabo (temperatura, umidade do grão, CO₂): nome, unidade,
 * escala de cor própria de um matiz só, limites e de onde vem o valor.
 */
import { Cloud, Droplets, Thermometer, type LucideIcon } from "lucide-react";
import { safeMoisture } from "@/data/grains";
import { measureOf, NEVER_AT, pointReading, type Measure, type Silo } from "@/data/siloData";
import { gasLimitsOf } from "@/lib/settingsStore";
import { co2Level, moistureInRange, moistureLevel, MOISTURE_CRITICAL_OVER, type EvaluatedPoint, type Level } from "@/lib/siloRules";
import { limitsFor } from "@/lib/siloStore";
import { HEAT_GRADIENT, HEAT_RANGE, heatColor } from "./ui";

export type { Measure };

type Ramp = [number, [number, number, number]][];

/** azul: mais escuro = mais úmido */
const WET_RAMP: Ramp = [
  [11, [228, 240, 252]],
  [12.5, [170, 208, 242]],
  [13.5, [96, 158, 224]],
  [14.5, [40, 104, 184]],
  [16, [14, 50, 110]],
];

/** roxo-acinzentado: mais escuro = mais CO₂ */
const CO2_RAMP: Ramp = [
  [400, [238, 235, 246]],
  [900, [196, 186, 226]],
  [1500, [142, 122, 194]],
  [2200, [92, 66, 152]],
  [3000, [44, 26, 86]],
];

function rampColor(ramp: Ramp, value: number, darkFrom: number) {
  const lo = ramp[0][0];
  const hi = ramp[ramp.length - 1][0];
  const v = Math.min(hi, Math.max(lo, value));
  const i = Math.max(1, ramp.findIndex(([limit]) => v <= limit));
  const [v0, c0] = ramp[i - 1];
  const [v1, c1] = ramp[i];
  const k = (v - v0) / (v1 - v0);
  const rgb = c0.map((c, n) => Math.round(c + (c1[n] - c) * k));
  return { fill: `rgb(${rgb.join(" ")})`, ink: v < darkFrom ? "#101828" : "#ffffff" };
}

const gradientOf = (ramp: Ramp) => {
  const lo = ramp[0][0];
  const hi = ramp[ramp.length - 1][0];
  return `linear-gradient(90deg, ${ramp.map(([v, c]) => `rgb(${c.join(" ")}) ${((v - lo) / (hi - lo)) * 100}%`).join(", ")})`;
};

export interface MeasureDef {
  label: string;
  /** título do painel do mapa */
  title: string;
  /** nome da lista "mais …" */
  topList: string;
  unit: string;
  digits: number;
  icon: LucideIcon;
  range: readonly [number, number];
  gradient: string;
  color: (value: number) => { fill: string; ink: string };
  /** texto de uma célula sem valor para essa medida */
  missing: string;
}

export const MEASURES: Record<Measure, MeasureDef> = {
  temp: { label: "Temperatura", title: "Temperatura do grão", topList: "Mais quentes", unit: "°C", digits: 1, icon: Thermometer, range: HEAT_RANGE, gradient: HEAT_GRADIENT, color: heatColor, missing: "–" },
  moisture: { label: "Umidade", title: "Umidade do grão", topList: "Mais úmidos", unit: "%", digits: 1, icon: Droplets, range: [WET_RAMP[0][0], WET_RAMP[WET_RAMP.length - 1][0]], gradient: gradientOf(WET_RAMP), color: (v) => rampColor(WET_RAMP, v, 13.8), missing: "–" },
  co2: { label: "CO₂", title: "CO₂ no grão", topList: "Mais CO₂", unit: "ppm", digits: 0, icon: Cloud, range: [CO2_RAMP[0][0], CO2_RAMP[CO2_RAMP.length - 1][0]], gradient: gradientOf(CO2_RAMP), color: (v) => rampColor(CO2_RAMP, v, 1700), missing: "–" },
};

export const MEASURE_LIST = Object.keys(MEASURES) as Measure[];

/** o valor da medida num ponto, agora ou `hoursAgo` horas antes */
export function measureValue(measure: Measure, now: number, silo: Silo, point: Pick<EvaluatedPoint, "cable" | "index" | "value">, hoursAgo = 0): number | undefined {
  const reading = pointReading(now, silo, point.cable, point.index, hoursAgo);
  if (reading.at === NEVER_AT) return undefined;
  return measure === "temp" && hoursAgo === 0 ? point.value : measureOf(reading, measure);
}

/** leitura estranha para a medida: umidade fora de 5–30 % */
export const measureBroken = (measure: Measure, value: number | undefined) => measure === "moisture" && value !== undefined && !moistureInRange(value);

/** a situação do ponto nessa medida; a de temperatura já vem da avaliação do silo */
export function measureLevel(measure: Measure, value: number | undefined, point: Pick<EvaluatedPoint, "level" | "kind">, grain: string): Level {
  if (point.kind !== "ok" || value === undefined) return "normal";
  if (measure === "temp") return point.level;
  if (measure === "moisture") return moistureLevel(value, grain);
  return co2Level(value, gasLimitsOf());
}

/** linhas de limite para os gráficos da medida */
export function measureLimits(measure: Measure, grain: string): { value: number; label: string }[] {
  if (measure === "temp") {
    const l = limitsFor(grain);
    return [
      { value: l.attention, label: `atenção ${l.attention}°` },
      { value: l.critical, label: `crítico ${l.critical}°` },
    ];
  }
  if (measure === "moisture") {
    const safe = safeMoisture(grain);
    return [
      { value: safe, label: `seguro até ${safe} %` },
      { value: safe + MOISTURE_CRITICAL_OVER, label: `crítico ${safe + MOISTURE_CRITICAL_OVER} %` },
    ];
  }
  const g = gasLimitsOf();
  return [
    { value: g.co2Attention, label: `atenção ${g.co2Attention.toLocaleString("pt-BR")} ppm` },
    { value: g.co2Critical, label: `crítico ${g.co2Critical.toLocaleString("pt-BR")} ppm` },
  ];
}

export const fmtMeasure = (measure: Measure, value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: MEASURES[measure].digits, maximumFractionDigits: MEASURES[measure].digits });
