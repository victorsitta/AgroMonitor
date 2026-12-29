/** o que cada grão tem de particular. Os limites de alerta ficam em Configurações (settingsStore). */

export interface GrainLimits {
  /** acima disso, Atenção (°C) */
  attention: number;
  /** acima disso, Crítico (°C) */
  critical: number;
}

export interface GrainSpec {
  /** umidade segura para armazenar (%), valor de referência */
  safeMoisture: number;
  /** duas letras para o selo do grão */
  short: string;
}

export const GRAINS: Record<string, GrainSpec> = {
  Soja: { safeMoisture: 14, short: "So" },
  Milho: { safeMoisture: 14, short: "Mi" },
  Trigo: { safeMoisture: 13, short: "Tr" },
  Feijão: { safeMoisture: 14, short: "Fe" },
  Arroz: { safeMoisture: 13, short: "Ar" },
  Café: { safeMoisture: 12, short: "Ca" },
};

export const GRAIN_NAMES = Object.keys(GRAINS);

export const grainShort = (grain: string) => GRAINS[grain]?.short ?? grain.slice(0, 2);

export const safeMoisture = (grain: string) => GRAINS[grain]?.safeMoisture ?? 14;
