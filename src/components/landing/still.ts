import type { PartId } from "./scene/shared";

/** Fotos prontas tiradas do próprio 3D: aparecem na hora, e o 3D entra por cima quando termina de montar.
    Mudou o silo ou uma peça? Tire a foto de novo e aumente o número do nome. */
export const SILO = { small: "/midia/silo-celular-1.webp", large: "/midia/silo-1.webp" };

export const THUMBS: Record<PartId, string> = {
  cabo: "/midia/peca-cabo-1.webp",
  central: "/midia/peca-central-1.webp",
  ar: "/midia/peca-ar-1.webp",
  co2: "/midia/peca-co2-1.webp",
};
