/**
 * Leituras de verdade, vindas do banco. Enquanto o banco não está ligado, tudo aqui devolve
 * `undefined` e as telas seguem com os dados de exemplo gerados em `src/data/siloData.ts`.
 *
 * Contrato combinado entre as frentes: quem lê (siloData) só chama estas funções;
 * quem busca no banco (backend/sync) só chama `setLive`.
 */

export interface LiveSample {
  at: number;
  temp: number;
  moisture?: number;
  co2?: number;
}

export interface LivePoint {
  /** última leitura */
  at: number;
  temp: number;
  co2?: number;
  moisture?: number;
  /** histórico recente (até 30 dias), do mais antigo ao mais novo */
  history: LiveSample[];
}

export interface LiveAir {
  at: number;
  co2: number;
  tempIn: number;
  humidityIn: number;
  tempOut: number;
}

export interface LiveData {
  /** chave: `${siloId}/${cableIndex}/${pointIndex}` */
  points: Record<string, LivePoint>;
  /** chave: siloId */
  air: Record<string, LiveAir>;
  /** o ar dos últimos dias, do mais antigo ao mais novo; chave: siloId (chega logo depois da primeira leitura) */
  airHistory?: Record<string, LiveAir[]>;
  /** quando o banco foi lido pela última vez */
  fetchedAt: number;
}

let data: LiveData | undefined;
const listeners = new Set<() => void>();

export const pointKey = (siloId: string, cableIndex: number, pointIndex: number) => `${siloId}/${cableIndex}/${pointIndex}`;

/** leitura real do ponto, ou `undefined` para usar o exemplo */
export function livePoint(siloId: string, cableIndex: number, pointIndex: number): LivePoint | undefined {
  return data?.points[pointKey(siloId, cableIndex, pointIndex)];
}

/** ar real do silo, ou `undefined` para usar o exemplo */
export function liveAir(siloId: string): LiveAir | undefined {
  return data?.air[siloId];
}

/** o ar medido nos últimos dias */
export const liveAirHistory = (siloId: string): LiveAir[] => data?.airHistory?.[siloId] ?? [];

/** há leituras reais carregadas? */
export const hasLive = () => data !== undefined;

/** quem busca no banco entrega tudo aqui; `undefined` volta ao exemplo */
export function setLive(next: LiveData | undefined) {
  data = next;
  listeners.forEach((l) => l());
}

export function subscribeLive(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
