/** contas sobre os sensores que o store não faz: quem envia, quem tem problema */
import type { Tone } from "@/components/app/Chip";
import { ago } from "@/components/silo/ui";
import { LIMITS, type EvaluatedPoint } from "@/lib/siloRules";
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

export interface ProblemPoint {
  item: SiloItem;
  point: EvaluatedPoint;
  /** o que está errado, em uma palavra ou duas */
  what: string;
  /** o que o produtor faz agora */
  advice: string;
}

/** sensores mudos ou com leitura estranha, do mais urgente para o menos */
export function problemPoints(items: SiloItem[]): ProblemPoint[] {
  return items.flatMap((item) =>
    item.evaluation.points
      .filter((p) => p.kind === "mudo" || p.kind === "defeito")
      .map((point): ProblemPoint => {
        if (point.kind === "defeito") {
          return { item, point, what: "Leitura estranha", advice: "Confira o grão nesse ponto por outro meio e chame o suporte" };
        }
        // se os outros pontos chegam, a central está funcionando
        return { item, point, what: "Sem sinal", advice: item.evaluation.measuring ? "Os outros sensores enviam: chame o suporte" : "Veja se a central está ligada" };
      }),
  );
}

/** "−71 dBm", com o sinal de menos certo */
export const fmtDbm = (dbm: number) => `−${Math.abs(dbm)} dBm`;

export const batteryTone = (pct: number): Tone => (pct < 20 ? "red" : pct < 50 ? "amber" : "green");

/** linha de um sensor para a planilha */
export function sensorRow(item: SiloItem, nodeId: string, p: EvaluatedPoint): (string | number)[] {
  const status = !isSending(p) ? "sem sinal" : p.kind === "defeito" ? "leitura estranha" : p.kind === "acima-do-grao" ? "enviando (acima do grão)" : "enviando";
  return [item.silo.name, nodeId, p.cableLabel, p.height, status, ago(p.ageMin)];
}
