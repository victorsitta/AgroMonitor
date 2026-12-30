/** IN 29/2011: no mínimo um ponto de medição a cada 150 m³ de grão */
const VOLUME_PER_POINT = 150;
/** toneladas de soja que cabem em um metro cúbico (500 t dão perto de 650 m³) */
const SOY = 0.77;

export const soyVolume = (tons: number) => Math.round(tons / SOY / 10) * 10;
export const minPoints = (tons: number) => Math.ceil(tons / SOY / VOLUME_PER_POINT);

/** quantos pontos vão em cada cabo do desenho, do modo mais parelho possível */
export const spreadPoints = (points: number) => {
  const cables = Math.max(1, Math.ceil(Math.sqrt(points / 1.6)));
  return Array.from({ length: cables }, (_, i) => Math.floor(points / cables) + (i < points % cables ? 1 : 0));
};
