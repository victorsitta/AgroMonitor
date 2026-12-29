/**
 * O silo como diagrama técnico: corte com cada cabo e altura, uma célula por sensor
 * colorida pela temperatura, o nível do grão e os limites. Traço de desenho de engenharia,
 * sem nada decorativo.
 */
import { useId, type KeyboardEvent } from "react";
import type { Measure, Silo } from "@/data/siloData";
import { LEVEL_LABEL, type EvaluatedPoint, type Evaluation, type Level } from "@/lib/siloRules";
import type { SiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import { fmtMeasure, measureBroken, measureLevel, MEASURES, measureValue } from "./measures";
import { ago, fmt, heatColor, LEVEL_COLOR } from "./ui";
import "./diagram.css";

const CELL_W = 56;
const CELL_H = 40;
const GAP = 4;
const PAD_L = 44;
const PAD_R = 50;
const HEAD = 6;
const ROOF = 22;
const BASE = 26;

/** traços do desenho: chapa forte, escalas finas */
const INK = "hsl(var(--foreground) / 0.65)";
const INK_SOFT = "hsl(var(--foreground) / 0.3)";
const INK_TEXT = "hsl(var(--muted-foreground))";

export function geometry(silo: Silo) {
  const rows = silo.cables[0].points.length;
  const cols = silo.cables.length;
  const bodyW = cols * CELL_W + 16;
  const bodyH = rows * CELL_H;
  const x0 = PAD_L;
  const x1 = PAD_L + bodyW;
  const top = HEAD + ROOF;
  const floor = top + bodyH;
  return {
    rows,
    cols,
    bodyW,
    bodyH,
    x0,
    x1,
    top,
    floor,
    mid: (x0 + x1) / 2,
    vw: x1 + PAD_R,
    vh: floor + BASE,
    x: (cable: number) => x0 + 8 + cable * CELL_W + CELL_W / 2,
    y: (height: number) => floor - (height / silo.height) * bodyH,
  };
}

export const describePoint = (p: EvaluatedPoint, measure: Measure = "temp", value: number | undefined = p.value, level: Level = p.level) => {
  const where = `Cabo ${p.cableLabel}, ${p.height} m`;
  if (p.kind === "acima-do-grao") return `${where}: acima do grão, fora dos avisos`;
  if (p.kind === "mudo") return `${where}: sem sinal ${ago(p.ageMin)}`;
  if (value === undefined) return `${where}: sem ${MEASURES[measure].label.toLowerCase()}`;
  if (measureBroken(measure, value)) return `${where}: leitura estranha de umidade (${fmtMeasure(measure, value)} %)`;
  const unit = measure === "temp" ? "graus" : MEASURES[measure].unit;
  return `${where}: ${fmtMeasure(measure, value)} ${unit}, ${LEVEL_LABEL[level]}`;
};

type Settings = Pick<SiloSettings, "level" | "state" | "aerating">;

interface Props {
  silo: Silo;
  settings: Settings;
  evaluation: Evaluation;
  selected?: string;
  onSelect?: (id: string) => void;
  /** qual medida colore as células; umidade e CO₂ precisam de `now` */
  measure?: Measure;
  now?: number;
  className?: string;
}

/** marca de atenção ou crítico no canto da célula, em SVG */
function CellMark({ level, cx, cy }: { level: "atencao" | "critico"; cx: number; cy: number }) {
  const ink = level === "critico" ? "#ffffff" : "#0b0b0b";
  const r = 6.5;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r + 2} fill="hsl(var(--card))" />
      {level === "critico" ? (
        <polygon points={`${-r * 0.42},${-r} ${r * 0.42},${-r} ${r},${-r * 0.42} ${r},${r * 0.42} ${r * 0.42},${r} ${-r * 0.42},${r} ${-r},${r * 0.42} ${-r},${-r * 0.42}`} fill={LEVEL_COLOR.critico} />
      ) : (
        <polygon points={`0,${-r} ${r},${r * 0.9} ${-r},${r * 0.9}`} fill={LEVEL_COLOR.atencao} />
      )}
      <rect x="-0.9" y={level === "critico" ? -3.6 : -1.6} width="1.8" height="4.2" fill={ink} />
      <rect x="-0.9" y={level === "critico" ? 1.6 : 3.6} width="1.8" height="1.8" fill={ink} />
    </g>
  );
}

interface CellProps {
  point: EvaluatedPoint;
  x: number;
  y: number;
  selected: boolean;
  onSelect?: () => void;
  measure: Measure;
  value: number | undefined;
  level: Level;
}

function Cell({ point, x, y, selected, onSelect, measure, value, level }: CellProps) {
  const w = CELL_W - GAP;
  const h = CELL_H - GAP;
  const empty = point.kind === "acima-do-grao";
  const mute = point.kind === "mudo";
  const broken = measureBroken(measure, value);
  const heat = !empty && !mute && !broken && value !== undefined ? MEASURES[measure].color(value) : undefined;
  const label = describePoint(point, measure, value, level);
  const onKey = (e: KeyboardEvent) => {
    if (onSelect && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onSelect();
    }
  };
  return (
    <g
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={label}
      aria-pressed={onSelect ? selected : undefined}
      onClick={onSelect}
      onKeyDown={onKey}
      className={cn("outline-none", onSelect && "diagram-cell cursor-pointer")}
    >
      <title>{label}</title>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx="3"
        fill={heat ? heat.fill : empty ? "hsl(var(--card))" : "hsl(var(--muted))"}
        stroke={selected ? "hsl(var(--foreground))" : empty ? "hsl(var(--muted-foreground) / 0.45)" : mute ? "hsl(var(--muted-foreground))" : "hsl(var(--foreground) / 0.14)"}
        strokeWidth={selected ? 2.5 : 1}
        strokeDasharray={empty ? "3 3" : undefined}
        className="diagram-rect"
      />
      <text
        x={x}
        y={y + 4.5}
        textAnchor="middle"
        fontSize="13"
        fontWeight={empty ? 500 : 600}
        fill={heat ? heat.ink : "hsl(var(--muted-foreground))"}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {mute || broken ? "?" : empty || value === undefined ? "–" : fmtMeasure(measure, value)}
      </text>
      {!empty && level !== "normal" && <CellMark level={level} cx={x + w / 2 - 2} cy={y - h / 2 + 2} />}
    </g>
  );
}

const SiloDiagram = ({ silo, settings, evaluation, selected, onSelect, measure = "temp", now = Date.now(), className }: Props) => {
  const id = useId().replace(/:/g, "");
  const g = geometry(silo);
  const Def = MEASURES[measure];
  const level = settings.state === "vazio" ? 0 : Math.min(settings.level, silo.height);
  const levelY = g.y(level);
  const critical = evaluation.worst?.level === "critico" && evaluation.worst.kind === "ok" ? evaluation.worst : undefined;
  const lowest = silo.cables[0].points[0].height;
  const heights = silo.cables[0].points.map((p) => p.height);
  const fan = { cx: g.x1 + 26, cy: g.floor - 12 };
  const scaleX = g.x0 - 9;

  return (
    <svg viewBox={`0 0 ${g.vw} ${g.vh}`} className={cn("block", className)} role="img" aria-label={`Corte do ${silo.name} com a ${Def.label.toLowerCase()} de cada sensor`}>
      <defs>
        <pattern id={`${id}hazard`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#fbc02d" />
          <rect width="4" height="8" fill="#1c1c1c" />
        </pattern>
      </defs>

      {/* corpo: espaço vazio em cima, grão embaixo */}
      <path d={`M${g.x0} ${g.top}L${g.mid - 16} ${HEAD + 2}H${g.mid + 16}L${g.x1} ${g.top}Z`} fill="hsl(var(--muted))" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x={g.x0} y={g.top} width={g.bodyW} height={g.bodyH} fill="hsl(var(--card))" />
      {level > 0 && <rect x={g.x0} y={levelY} width={g.bodyW} height={g.floor - levelY} className="diagram-grain" />}

      {/* cabos: pendurados do teto até o sensor de baixo */}
      {silo.cables.map((cable, c) => (
        <g key={cable.id}>
          <line x1={g.x(c)} x2={g.x(c)} y1={g.top} y2={g.y(lowest) + CELL_H / 2 - 2} stroke={INK_SOFT} strokeWidth="1.2" />
          <circle cx={g.x(c)} cy={g.top} r="2" fill={INK} />
        </g>
      ))}

      {/* nível do grão */}
      {level > 0 && (
        <>
          <line x1={g.x0} x2={g.x1} y1={levelY} y2={levelY} stroke="hsl(var(--foreground) / 0.7)" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1={g.x1} x2={g.x1 + 5} y1={levelY} y2={levelY} stroke={INK} strokeWidth="1" />
          <text x={g.x1 + 7} y={levelY + 3.5} fontSize="10.5" fontWeight="600" fill="hsl(var(--foreground) / 0.85)" style={{ fontVariantNumeric: "tabular-nums" }}>
            {fmt(level)} m
          </text>
        </>
      )}

      {/* células dos sensores */}
      {evaluation.points.map((p) => {
        const value = p.kind === "ok" || p.kind === "defeito" ? measureValue(measure, now, silo, p) : undefined;
        const level = measureLevel(measure, value, p, silo.grain);
        return <Cell key={p.id} point={p} x={g.x(p.cable)} y={g.y(p.height)} selected={p.id === selected} onSelect={onSelect && (() => onSelect(p.id))} measure={measure} value={value} level={level} />;
      })}
      {critical && (
        <circle
          className="diagram-pulse"
          cx={g.x(critical.cable)}
          cy={g.y(critical.height)}
          r={CELL_H * 0.55}
          fill="none"
          stroke={LEVEL_COLOR.critico}
          strokeWidth="2"
          style={{ transformOrigin: `${g.x(critical.cable)}px ${g.y(critical.height)}px` }}
        />
      )}

      {/* chapa e base */}
      <path d={`M${g.x0} ${g.top}V${g.floor}H${g.x1}V${g.top}`} fill="none" stroke={INK} strokeWidth="1.5" />
      <rect x={g.x0 - 6} y={g.floor} width={g.bodyW + 12} height="4" rx="1" fill="hsl(var(--foreground) / 0.3)" />
      <line x1={g.x0 - 14} x2={g.x1 + 14} y1={g.floor + 6.5} y2={g.floor + 6.5} stroke={INK_SOFT} strokeWidth="1" />
      {settings.state === "expurgo" && <rect x={g.x0} y={g.top + 3} width={g.bodyW} height="6" fill={`url(#${id}hazard)`} />}

      {/* ventilador da aeração */}
      <rect x={g.x1} y={fan.cy - 4} width="14" height="8" fill="hsl(var(--foreground) / 0.3)" />
      <circle cx={fan.cx} cy={fan.cy} r="9" fill="hsl(var(--card))" stroke="hsl(var(--foreground) / 0.5)" strokeWidth="1.2" />
      <g className={settings.aerating ? "diagram-fan" : undefined} style={{ transformOrigin: `${fan.cx}px ${fan.cy}px` }}>
        {[0, 120, 240].map((turn) => (
          <path key={turn} d={`M${fan.cx} ${fan.cy}q-3.4 -2.6 -0.8 -6.2q3.4 1.4 0.8 6.2z`} transform={`rotate(${turn} ${fan.cx} ${fan.cy})`} fill={settings.aerating ? "hsl(var(--primary))" : "hsl(var(--foreground) / 0.4)"} />
        ))}
      </g>

      {/* escala de altura: linha de cota com um traço por sensor */}
      <line x1={scaleX} x2={scaleX} y1={g.y(heights[heights.length - 1])} y2={g.floor} stroke={INK_SOFT} strokeWidth="1" />
      {heights.map((h) => (
        <g key={h}>
          <line x1={scaleX - 3} x2={scaleX} y1={g.y(h)} y2={g.y(h)} stroke={INK_SOFT} strokeWidth="1" />
          <text x={scaleX - 6} y={g.y(h) + 3.5} textAnchor="end" fontSize="10" fill={INK_TEXT} style={{ fontVariantNumeric: "tabular-nums" }}>
            {h} m
          </text>
        </g>
      ))}
      <line x1={scaleX - 3} x2={scaleX} y1={g.floor} y2={g.floor} stroke={INK_SOFT} strokeWidth="1" />
      <text x={scaleX - 6} y={g.floor + 3.5} textAnchor="end" fontSize="10" fill={INK_TEXT} style={{ fontVariantNumeric: "tabular-nums" }}>
        0
      </text>

      {/* nome de cada cabo, embaixo */}
      {silo.cables.map((cable, c) => (
        <text key={cable.id} x={g.x(c)} y={g.floor + 19} textAnchor="middle" fontSize="11" fontWeight="600" fill="hsl(var(--foreground) / 0.85)">
          {cable.label}
        </text>
      ))}
    </svg>
  );
};

export default SiloDiagram;

/** versão pequena, sem texto: a forma do silo e a cor de cada sensor */
export function SiloMini({ silo, settings, evaluation, className }: Omit<Props, "selected" | "onSelect">) {
  const rows = silo.cables[0].points.length;
  const cols = silo.cables.length;
  const cw = 9;
  const ch = 6;
  const w = cols * cw + 6;
  const bodyH = rows * ch + 4;
  const roof = 7;
  const vh = roof + bodyH + 3;
  const level = settings.state === "vazio" ? 0 : Math.min(settings.level, silo.height);
  const y = (h: number) => roof + bodyH - 2 - (h / silo.height) * (bodyH - 4);
  const levelY = roof + bodyH - (level / silo.height) * bodyH;
  const critical = evaluation.worst?.level === "critico" && evaluation.worst.kind === "ok" ? evaluation.worst : undefined;
  return (
    <svg viewBox={`-1.5 0 ${w + 3} ${vh}`} className={cn("block", className)} aria-hidden>
      <path d={`M0 ${roof}L${w / 2 - 4} 1H${w / 2 + 4}L${w} ${roof}Z`} fill="hsl(var(--muted))" stroke="hsl(var(--foreground) / 0.55)" strokeWidth="0.8" strokeLinejoin="round" />
      <rect x="0" y={roof} width={w} height={bodyH} fill="hsl(var(--card))" />
      {level > 0 && <rect x="0" y={levelY} width={w} height={roof + bodyH - levelY} className="diagram-grain" />}
      {level > 0 && <line x1="0" x2={w} y1={levelY} y2={levelY} stroke="hsl(var(--foreground) / 0.5)" strokeWidth="0.5" strokeDasharray="1.5 1" />}
      {evaluation.points.map((p) => {
        const empty = p.kind === "acima-do-grao";
        const mute = p.kind === "mudo";
        return (
          <rect
            key={p.id}
            x={3 + p.cable * cw + 0.75}
            y={y(p.height) - ch / 2 + 0.75}
            width={cw - 1.5}
            height={ch - 1.5}
            rx="0.8"
            fill={empty ? "none" : mute ? "hsl(var(--muted-foreground) / 0.5)" : heatColor(p.value).fill}
            stroke={empty ? "hsl(var(--muted-foreground) / 0.4)" : critical?.id === p.id ? LEVEL_COLOR.critico : "none"}
            strokeWidth={critical?.id === p.id ? 1.2 : 0.6}
            strokeDasharray={empty ? "1 1" : undefined}
          />
        );
      })}
      <path d={`M0 ${roof}V${roof + bodyH}H${w}V${roof}`} fill="none" stroke="hsl(var(--foreground) / 0.55)" strokeWidth="0.8" />
      <rect x="-1.5" y={roof + bodyH} width={w + 3} height="1.6" fill="hsl(var(--foreground) / 0.3)" />
    </svg>
  );
}
