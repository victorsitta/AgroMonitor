/** contas sobre os sensores que o store não faz: quem envia, quem tem problema */
import type { Tone } from "@/components/app/Chip";
import { ago } from "@/components/silo/ui";
import { pointReading } from "@/data/siloData";
import { LIMITS, moistureInRange, type EvaluatedPoint } from "@/lib/siloRules";
import type { SiloItem } from "@/lib/siloStore";

export const isSending = (p: EvaluatedPoint) => p.ageMin <= LIMITS.muteAfterMin;

export function sendingCount(item: SiloItem) {
  const total = item.evaluation.points.length;
  return { sending: item.evaluation.points.filter(isSending).length, total };
}

export function sendingAll(items: SiloItem[]) {
  return items.reduce(
    (acc, i) => {
      const c = sendingCount(i);
      return { sending: acc.sending + c.sending, total: acc.total + c.total };
    },
    { sending: 0, total: 0 },
  );
}

export type SensorKind = "temperatura" | "umidade";

export interface ProblemPoint {
  item: SiloItem;
  point: EvaluatedPoint;
  /** qual sensor do ponto: o de temperatura ou o de umidade do grão */
  sensor: SensorKind;
  /** o que está errado, em uma palavra ou duas */
  what: string;
  /** o que o produtor faz agora */
  advice: string;
  /** leitura estranha: o valor que o sensor marcou */
  reading?: string;
}

/** o sensor de umidade do ponto: `undefined` sem sinal, `false` fora da faixa (5–30 %), `true` ok */
function moistureState(item: SiloItem, point: EvaluatedPoint, now: number): boolean | undefined {
  if (!isSending(point)) return undefined;
  const m = pointReading(now, item.silo, point.cable, point.index).moisture;
  if (m === undefined) return undefined;
  return moistureInRange(m);
}

/** sensores mudos ou com leitura estranha (temperatura e umidade), do mais urgente para o menos */
export function problemPoints(items: SiloItem[], now = Date.now()): ProblemPoint[] {
  return items.flatMap((item) => {
    const temp = item.evaluation.points
      .filter((p) => p.kind === "mudo" || p.kind === "defeito")
      .map((point): ProblemPoint => {
        if (point.kind === "defeito") {
          return { item, point, sensor: "temperatura", what: "Leitura estranha", advice: "Confira o grão nesse ponto por outro meio e chame o suporte", reading: `${point.value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} °C` };
        }
        // se os outros pontos chegam, a central está funcionando
        return { item, point, sensor: "temperatura", what: "Sem sinal", advice: item.evaluation.measuring ? "Os outros sensores enviam: chame o suporte" : "Veja se a central está ligada" };
      });
    const wet = item.evaluation.points
      .filter((p) => p.kind === "ok" || p.kind === "acima-do-grao")
      .flatMap((point): ProblemPoint[] => {
        const state = moistureState(item, point, now);
        if (state === true) return [];
        if (state === undefined) return [{ item, point, sensor: "umidade", what: "Umidade sem sinal", advice: "O de temperatura envia: o sensor de umidade pode estar solto. Chame o suporte" }];
        const m = pointReading(now, item.silo, point.cable, point.index).moisture ?? 0;
        return [{ item, point, sensor: "umidade", what: "Umidade estranha", advice: "Fora da faixa de 5 a 30 %: não confie nesse ponto para a umidade. Chame o suporte", reading: `${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} %` }];
      });
    return [...temp, ...wet];
  });
}

/** sensores de umidade (um por cabo) que estão enviando dentro da faixa */
export function moistureSendingAll(items: SiloItem[], now = Date.now()) {
  let sending = 0;
  let total = 0;
  items.forEach((item) =>
    item.silo.cables.forEach((_, c) => {
      const own = item.evaluation.points.filter((p) => p.cable === c);
      total += 1;
      if (own.every((p) => moistureState(item, p, now) === true)) sending += 1;
    }),
  );
  return { sending, total };
}

/** "−71 dBm", com o sinal de menos certo */
export const fmtDbm = (dbm: number) => `−${Math.abs(dbm)} dBm`;

export const batteryTone = (pct: number): Tone => (pct < 20 ? "red" : pct < 50 ? "amber" : "green");

/** linha de um sensor para a planilha */
export function sensorRow(item: SiloItem, nodeId: string, p: EvaluatedPoint, now = Date.now()): (string | number)[] {
  const status = !isSending(p) ? "sem sinal" : p.kind === "defeito" ? "leitura estranha" : p.kind === "acima-do-grao" ? "enviando (acima do grão)" : "enviando";
  const wet = moistureState(item, p, now);
  const wetStatus = wet === true ? "enviando" : wet === false ? "leitura estranha" : "sem sinal";
  return [item.silo.name, nodeId, p.cableLabel, p.height, status, wetStatus, ago(p.ageMin)];
}
