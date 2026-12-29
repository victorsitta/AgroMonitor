import * as THREE from "three";

/** Estado que a rolagem e o arraste escrevem e a cena lê a cada quadro, sem re-renderizar o React. */
export interface SceneState {
  /** 0 abertura · 1 problema · 2 kit · 3 instalação · 4 alerta */
  progress: number;
  /** giro pedido pelo visitante, em radianos */
  drag: number;
  /** quanto o caminhão já andou, de 0 a 1; fora disso, ele não aparece */
  truck: number;
  /** o foco de calor da simulação de 30 dias, mostrado no passo do problema */
  sim: SimHeat;
}

export interface SimHeat {
  center: [number, number, number];
  /** graus acima do restante do grão */
  rise: number;
  spread: number;
  /** muda quando o dia ou a situação mudam, para a cena recolorir */
  key: number;
}

export type PartId = "cabo" | "central" | "ar" | "co2";

export const RADIUS = 1.6;
export const BASE = 0.25;
export const WALL = 3.4;
export const EAVE = BASE + WALL;
/** abertura do corte, voltada para a câmera */
export const GAP = (Math.PI * 2) / 3;

export const HOT = new THREE.Vector3(Math.sin(GAP / 2) * 0.95, 1.35, Math.cos(GAP / 2) * 0.95);

export const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
/** 1 quando a rolagem está no passo `i`, caindo a 0 nos vizinhos */
export const at = (p: number, i: number) => smooth(0.15, 0.75, 1 - Math.abs(p - i));

/** quanto a simulação manda no calor da cena: só no passo do problema */
export const simOnAt = (p: number) => smooth(0.25, 0.95, p) * (1 - smooth(1.4, 1.9, p));
/** o ponto quente fixo do aviso, no fim da história */
const lateHeatAt = (p: number) => smooth(3.3, 3.95, p);
/** quanto calor a cena mostra agora, de 0 a 1 */
export const heatLevel = (s: SceneState) => Math.max(simOnAt(s.progress) * Math.min(1, s.sim.rise / 9), lateHeatAt(s.progress));
/** peso de calor num ponto do grão, de 0 a 1 */
export const heatField = (s: SceneState, v: THREE.Vector3) => {
  const late = lateHeatAt(s.progress) * heatWeight(v);
  const on = simOnAt(s.progress);
  if (on <= 0) return late;
  const { center, rise, spread } = s.sim;
  const d2 = (v.x - center[0]) ** 2 + (v.y - center[1]) ** 2 + (v.z - center[2]) ** 2;
  return Math.max(late, on * Math.min(1, (rise * Math.exp(-d2 / (spread * spread))) / 9));
};
/** onde o halo fica: no foco da simulação durante o problema, no ponto do aviso no fim */
export const hotPoint = (s: SceneState, out: THREE.Vector3) => {
  const on = simOnAt(s.progress);
  return out.set(s.sim.center[0], s.sim.center[1], s.sim.center[2]).lerp(HOT, 1 - on);
};
/** quanto o kit está desmontado */
export const explodeAt = (p: number) => smooth(1.25, 1.95, p) * (1 - smooth(2.35, 3.0, p));

/** peso de calor de um ponto do grão, pela distância ao foco */
export const heatWeight = (v: THREE.Vector3) => Math.exp(-v.distanceToSquared(HOT) / 0.34);

export const polar = (theta: number, r: number, y = 0): [number, number, number] => [Math.sin(theta) * r, y, Math.cos(theta) * r];
