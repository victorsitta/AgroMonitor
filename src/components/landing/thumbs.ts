import type { PartId } from "./scene/shared";

/** miniaturas das peças do kit, fotografadas do 3D na primeira visita e guardadas no aparelho */
export type Thumbs = Partial<Record<PartId, string>>;

/** mudou o desenho de alguma peça? Aumente o número, para as miniaturas serem refeitas */
const KEY = "agromonitor_miniaturas_1";

export const storedThumbs = (): Thumbs => {
  try {
    const shots = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Thumbs | null;
    return typeof shots?.co2 === "string" && shots.co2.startsWith("data:image/") ? shots : {};
  } catch {
    return {};
  }
};

export const keepThumbs = (shots: Thumbs) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(shots));
  } catch {
    // sem espaço: na próxima visita elas são refeitas
  }
};
