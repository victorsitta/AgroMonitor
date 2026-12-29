/**
 * Diagrama técnico do caminho da leitura: sensor → módulo → central → nuvem → celular.
 * Caixas com uma bolinha de estado; em linha no computador, em coluna no celular.
 */
import { LEVEL_COLOR } from "@/components/silo/ui";
import { cn } from "@/lib/utils";

export interface ChainStep {
  title: string;
  sub?: string;
  /** verde = em contato; amarelo = algo falta */
  ok: boolean;
}

const W = 132;
const H = 44;
const GAP = 24;

function Chain({ steps, vertical, className }: { steps: ChainStep[]; vertical?: boolean; className?: string }) {
  const n = steps.length;
  const boxW = vertical ? 220 : W;
  const total = n * (vertical ? H : boxW) + (n - 1) * GAP;
  const viewW = vertical ? boxW : total;
  const viewH = vertical ? total : H;
  return (
    <svg viewBox={`0 0 ${viewW} ${viewH}`} className={cn("block w-full text-foreground", className)} role="img" aria-label={`Caminho da leitura: ${steps.map((s) => s.title).join(", ")}`}>
      <defs>
        <marker id="chain-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0.5 L7,4 L0,7.5 Z" fill="hsl(var(--primary) / 0.6)" />
        </marker>
      </defs>
      {steps.map((s, i) => {
        const x = vertical ? 0 : i * (boxW + GAP);
        const y = vertical ? i * (H + GAP) : 0;
        const color = s.ok ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao;
        return (
          <g key={s.title}>
            {i < n - 1 &&
              (vertical ? (
                <line x1={boxW / 2} y1={y + H + 1} x2={boxW / 2} y2={y + H + GAP - 1} stroke="hsl(var(--primary) / 0.6)" strokeWidth="1.5" markerEnd="url(#chain-arrow)" />
              ) : (
                <line x1={x + boxW + 1} y1={H / 2} x2={x + boxW + GAP - 1} y2={H / 2} stroke="hsl(var(--primary) / 0.6)" strokeWidth="1.5" markerEnd="url(#chain-arrow)" />
              ))}
            <rect x={x + 0.5} y={y + 0.5} width={boxW - 1} height={H - 1} rx="5" fill="hsl(var(--card))" stroke="hsl(var(--primary) / 0.6)" />
            <circle cx={x + 13} cy={y + H / 2} r="4" fill={color} />
            <text x={x + 24} y={y + (s.sub ? 19 : H / 2 + 4)} fontSize="10.5" fontWeight="600" fill="currentColor">
              {s.title}
            </text>
            {s.sub && (
              <text x={x + 24} y={y + 33} fontSize="9.5" fill="hsl(var(--muted-foreground))">
                {s.sub}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** mesmo diagrama em duas posições: coluna até 640 px, linha acima disso */
const ChainDiagram = ({ steps, className }: { steps: ChainStep[]; className?: string }) => (
  <div className={className}>
    <Chain steps={steps} vertical className="mx-auto max-w-[260px] sm:hidden" />
    <Chain steps={steps} className="max-sm:hidden" />
  </div>
);

export default ChainDiagram;
