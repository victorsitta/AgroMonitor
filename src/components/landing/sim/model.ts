/** Modelo simplificado, só para ilustrar como um foco de calor cresce. Não é previsão. */
export const LIMIT = 28;
export const DAYS = 30;
export const RADIUS = 1.6;
export const HEIGHT = 2.9;

export type Point = [number, number, number];

export interface Scenario {
  id: string;
  name: string;
  text: string;
  center: Point;
  /** quantos graus o foco está acima do restante, no dia */
  rise: (day: number) => number;
  /** tamanho do foco, no dia */
  spread: (day: number) => number;
}

const curve = (day: number, middle: number, slope: number) => 1 / (1 + Math.exp(-(day - middle) / slope));

export const SCENARIOS: Scenario[] = [
  {
    id: "umido",
    name: "Bolsão de umidade",
    text: "Um volume de grão mais úmido fica preso no meio e começa a esquentar.",
    center: [0.04, 1.25, 0.68],
    rise: (d) => 15 * curve(d, 15, 4),
    spread: (d) => 0.4 + d * 0.019,
  },
  {
    id: "quente",
    name: "Grão que entrou quente",
    text: "A última carga entrou mais quente e ficou no alto do silo.",
    center: [0, 2.5, 0.45],
    rise: (d) => 3 + 6.5 * curve(d, 11, 4),
    spread: (d) => 0.6 + d * 0.01,
  },
  {
    id: "normal",
    name: "Tudo normal",
    text: "Grão seco e ventilado: a temperatura oscila pouco.",
    center: [0.3, 1.5, 0.3],
    rise: (d) => 0.8 + Math.sin(d / 4) * 0.4,
    spread: () => 0.9,
  },
];

export const temperature = (s: Scenario, day: number, [x, y, z]: Point) => {
  const d2 = (x - s.center[0]) ** 2 + (y - s.center[1]) ** 2 + (z - s.center[2]) ** 2;
  return 22.6 + day * 0.025 + s.rise(day) * Math.exp(-d2 / s.spread(day) ** 2);
};

const CABLE_SPOTS: [number, number][] = [[0, 0], [0.04, 0.85], [-0.9, 0.55], [0.55, -0.85], [-0.55, -0.85]];
export const SENSORS: Point[] = CABLE_SPOTS.flatMap(([x, z]) => Array.from({ length: 6 }, (_, i): Point => [x, 0.25 + i * 0.46, z]));
export const CABLES = CABLE_SPOTS;

/** o maior valor que os sensores marcam no dia */
export const hottest = (s: Scenario, day: number) => Math.max(...SENSORS.map((p) => temperature(s, day, p)));

/** primeiro dia em que algum sensor passa do limite */
export const alertDay = (s: Scenario) => Array.from({ length: DAYS + 1 }, (_, d) => d).find((d) => hottest(s, d) >= LIMIT);

/** pontos que preenchem o silo, para estimar quanto do grão está quente */
export const VOLUME: Point[] = (() => {
  const list: Point[] = [];
  const step = 0.125;
  for (let y = step / 2; y < HEIGHT; y += step) {
    for (let x = -RADIUS; x <= RADIUS; x += step) {
      for (let z = -RADIUS; z <= RADIUS; z += step) {
        if (Math.hypot(x, z) < RADIUS - 0.05) list.push([x, y, z]);
      }
    }
  }
  return list;
})();

export const hotShare = (s: Scenario, day: number) => (VOLUME.filter((p) => temperature(s, day, p) >= LIMIT).length / VOLUME.length) * 100;
