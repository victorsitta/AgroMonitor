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
  /** duas letras para o selo do grão (quando não há ícone) */
  short: string;
  /** cor do grão no selo: funciona em fundo claro e escuro */
  color: string;
  /**
   * ícone de traço fino, numa caixa 24×24 (mesma gramática dos ícones lucide):
   * cada item é o `d` de um `<path>`, desenhado só com contorno, sem preenchimento.
   */
  icon?: string[];
}

/** círculo pequeno em forma de path, para as sementes dos ícones */
const dot = (cx: number, cy: number, r = 1.3) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

/** par de espiguetas do trigo, com a ponta na altura `y` */
const spikelet = (y: number) => [`M12 ${y}c-3.2 0-5-2-5-5 3.2 0 5 2 5 5Z`, `M12 ${y}c3.2 0 5-2 5-5-3.2 0-5 2-5 5Z`];

export const GRAINS: Record<string, GrainSpec> = {
  Soja: {
    safeMoisture: 14,
    short: "So",
    color: "#6f9a2f",
    // vagem na diagonal com três grãos
    icon: ["M4 19C4 11.5 9.5 5 19 4c.6 0 1 .4 1 1C19 14.5 12.5 20 5 20c-.6 0-1-.4-1-1Z", dot(8.3, 15.7), dot(12, 12), dot(15.7, 8.3)],
  },
  Milho: {
    safeMoisture: 14,
    short: "Mi",
    color: "#d6a21e",
    // espiga com as fileiras de grãos e uma palha
    icon: ["M12 3c3 0 5 4.2 5 9.5S15 21 12 21s-5-3.2-5-8.5S9 3 12 3Z", "M12 3v18", "M7.6 9h8.8", "M7 13.5h10", "M7.6 17.5h8.8", "M7.3 11.5C4.5 12.5 3.3 15 3 19c2.8-.3 4.6-1.6 5.6-3.3"],
  },
  Trigo: {
    safeMoisture: 13,
    short: "Tr",
    color: "#c48a2c",
    // espiga: três pares de espiguetas e o talo
    icon: ["M12 21v-4", "M12 3v4", ...spikelet(10), ...spikelet(13.5), ...spikelet(17)],
  },
  Feijão: {
    safeMoisture: 14,
    short: "Fe",
    color: "#b0603a",
    // grão em forma de rim, com o olho
    icon: ["M8 5.5c4.5-1.5 9 .8 9.5 5 .6 5-2.5 9.5-7.5 9.5-3 0-5.5-2-5.5-5 0-2.2 1.5-3.2 1.5-5S5 6.5 8 5.5Z", "M10.5 10.5c.7 1 .7 2.2 0 3.2"],
  },
  Arroz: {
    safeMoisture: 13,
    short: "Ar",
    color: "#8a96a8",
    // grão alongado com o sulco central
    icon: ["M12 3c4 3.5 5.5 8 4 13-.8 2.7-2.3 5-4 5s-3.2-2.3-4-5c-1.5-5 0-9.5 4-13Z", "M12 7v10"],
  },
  Café: {
    safeMoisture: 12,
    short: "Ca",
    color: "#9c6b43",
    // grão de café com a fenda em S
    icon: ["M12 3c4 0 6 4 6 9s-2 9-6 9-6-4-6-9 2-9 6-9Z", "M11.2 4.2c-1.8 2.8 2.6 5 .8 7.8s-3.6 5-1.6 7.8"],
  },
};

export const GRAIN_NAMES = Object.keys(GRAINS);

export const grainShort = (grain: string) => GRAINS[grain]?.short ?? grain.slice(0, 2);

export const grainColor = (grain: string) => GRAINS[grain]?.color;

export const grainIcon = (grain: string) => GRAINS[grain]?.icon;

export const safeMoisture = (grain: string) => GRAINS[grain]?.safeMoisture ?? 14;
