import { useId, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed, OctagonAlert } from "lucide-react";
import { grainColor, grainIcon, grainShort } from "@/data/grains";
import { LEVEL_LABEL, NEVER_AGE_MIN, type Level, type Situation } from "@/lib/siloRules";
import { cn } from "@/lib/utils";

export const LEVEL_ICON = { normal: CheckCircle2, atencao: AlertTriangle, critico: OctagonAlert };

/** cores de situação: sempre acompanhadas de ícone e palavra */
export const LEVEL_COLOR: Record<Level, string> = { normal: "#0aac23", atencao: "#fbb315", critico: "#dc3c3d" };

export const LEVEL_TINT: Record<Level, string> = { normal: "bg-[#0aac23]/10", atencao: "bg-[#fbb315]/20", critico: "bg-[#dc3c3d]/10" };

/** selo do grão: o ícone de traço fino na cor do grão; duas letras quando o grão não tem desenho */
export function GrainChip({ grain, className }: { grain: string; className?: string }) {
  const paths = grainIcon(grain);
  const color = grainColor(grain);
  if (!paths || !color) {
    return (
      <span aria-hidden className={cn("grid h-6 w-6 shrink-0 place-items-center rounded bg-secondary text-[10px] font-bold tracking-tight text-secondary-foreground", className)}>
        {grainShort(grain)}
      </span>
    );
  }
  return (
    <span aria-hidden title={grain} className={cn("grid h-6 w-6 shrink-0 place-items-center rounded text-[10px]", className)} style={{ backgroundColor: `${color}24`, color }}>
      <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}

/** marca de situação no canto do ponto: forma diferente para cada nível, com ou sem texto ao lado */
export function Mark({ level, className }: { level: "atencao" | "critico"; className?: string }) {
  const ink = level === "critico" ? "#ffffff" : "#0b0b0b";
  return (
    <svg viewBox="0 0 12 12" className={cn("block h-3 w-3 shrink-0", className)} aria-hidden>
      {level === "critico" ? (
        <polygon points="3.5,0 8.5,0 12,3.5 12,8.5 8.5,12 3.5,12 0,8.5 0,3.5" fill={LEVEL_COLOR.critico} />
      ) : (
        <polygon points="6,0.5 12,11.5 0,11.5" fill={LEVEL_COLOR.atencao} />
      )}
      <rect x="5.2" y={level === "critico" ? 2.4 : 4} width="1.6" height="4" fill={ink} />
      <rect x="5.2" y={level === "critico" ? 7.8 : 9} width="1.6" height="1.6" fill={ink} />
    </svg>
  );
}

export const fmt = (n: number, digits = 1) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function ago(minutes: number) {
  // ponto que nunca mandou leitura
  if (minutes > NEVER_AGE_MIN) return "desde a instalação";
  if (minutes < 60) return `há ${Math.max(1, Math.round(minutes))} min`;
  if (minutes < 48 * 60) return `há ${Math.round(minutes / 60)} h`;
  return `há ${Math.round(minutes / 1440)} dias`;
}

export function LevelBadge({ level, className }: { level: Level; className?: string }) {
  const Icon = LEVEL_ICON[level];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", LEVEL_TINT[level], className)}>
      <Icon className="h-3.5 w-3.5" style={{ color: LEVEL_COLOR[level] }} aria-hidden />
      {LEVEL_LABEL[level]}
    </span>
  );
}

/** selo do silo, com os casos em que não dá para dizer "Normal" */
export function SituationBadge({ situation, className }: { situation: Situation; className?: string }) {
  if (situation !== "vazio" && situation !== "sem-medicao") return <LevelBadge level={situation} className={className} />;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground", className)}>
      <CircleDashed className="h-3.5 w-3.5" aria-hidden />
      {situation === "vazio" ? "Vazio" : "Sem medição"}
    </span>
  );
}

/** realce suave ao passar o mouse, no lugar do verde-limão padrão */
export const SOFT_HOVER = "hover:bg-primary/10 hover:text-foreground";
export const SOFT_ITEMS = "[&_[role=menuitem]:focus]:bg-primary/10 [&_[role=menuitem]:focus]:text-foreground [&_[role=option]:focus]:bg-primary/10 [&_[role=option]:focus]:text-foreground";

/** todos os filtros de uma tela ficam aqui, numa linha só */
export const FilterBar = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("surface flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 border-b-primary bg-card p-1.5 [border-bottom-width:2px] print:hidden", className)}>{children}</div>
);

export const BarDivider = () => <span aria-hidden className="h-6 w-0.5 shrink-0 rounded bg-primary/30 max-sm:hidden" />;

/** empurra o que vem depois para a ponta direita da barra */
export const BarSpacer = () => <span className="ml-auto" />;

/** escolha única dentro da barra de filtros */
export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-md [scrollbar-width:none] bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            o.value === value && "bg-card text-foreground shadow-sm ring-1 ring-primary/25",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const HOT_LINE = "#f47230";

/** desenho pequeno da tendência: mesma escala em todos, para um silo parado parecer parado */
export function Spark({ values, low, high, limit, color = HOT_LINE, className }: {
  values: number[];
  low: number;
  high: number;
  limit?: number;
  color?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const [W, H] = [120, 36];
  const y = (v: number) => 3 + (1 - (Math.min(high, Math.max(low, v)) - low) / (high - low)) * (H - 6);
  const line = values.map((v, i) => `${3 + (i / (values.length - 1)) * (W - 8)},${y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      <linearGradient id={id} x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity="0.35" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </linearGradient>
      <polygon points={`3,${H} ${line} ${W - 5},${H}`} fill={`url(#${id})`} />
      {limit !== undefined && <line x1="3" x2={W - 5} y1={y(limit)} y2={y(limit)} stroke="#666" strokeWidth="1" strokeDasharray="4 3" />}
      <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={W - 5} cy={y(values[values.length - 1])} r="3" fill={color} stroke="hsl(var(--card))" strokeWidth="1.5" />
    </svg>
  );
}

/** escala de um só matiz: mais escuro = mais quente */
const RAMP: [number, [number, number, number]][] = [
  [18, [253, 235, 216]],
  [22, [250, 210, 172]],
  [25, [242, 165, 104]],
  [29, [214, 111, 50]],
  [35, [115, 48, 12]],
];

export const HEAT_RANGE = [RAMP[0][0], RAMP[RAMP.length - 1][0]] as const;
export const HEAT_GRADIENT = `linear-gradient(90deg, ${RAMP.map(
  ([v, c]) => `rgb(${c.join(" ")}) ${((v - HEAT_RANGE[0]) / (HEAT_RANGE[1] - HEAT_RANGE[0])) * 100}%`,
).join(", ")})`;

export function heatColor(value: number) {
  const v = Math.min(HEAT_RANGE[1], Math.max(HEAT_RANGE[0], value));
  const i = Math.max(1, RAMP.findIndex(([limit]) => v <= limit));
  const [v0, c0] = RAMP[i - 1];
  const [v1, c1] = RAMP[i];
  const k = (v - v0) / (v1 - v0);
  const rgb = c0.map((c, n) => Math.round(c + (c1[n] - c) * k));
  return { fill: `rgb(${rgb.join(" ")})`, ink: v < 29.5 ? "#2b1405" : "#ffffff" };
}

/** eixo com números redondos que cobre todos os valores */
export function niceAxis(values: number[], parts = 4) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const raw = Math.max(max - min, 1) / parts;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * pow >= raw)! * pow);
  const from = Math.floor(min / step) * step;
  const to = Math.max(from + step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  return { ticks, domain: [from, to] as [number, number] };
}

interface TipProps {
  active?: boolean;
  label?: number;
  payload?: { name?: string; value?: number; color?: string }[];
  unit: string;
  digits?: number;
}

/** o valor vem primeiro; a cor fica no traço, não no texto */
export function ChartTip({ active, label, payload, unit, digits = 1 }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="mb-1 text-muted-foreground">
        {new Date(Number(label)).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
      </p>
      {payload.map((s) => (
        <p key={s.name} className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-3 rounded" style={{ backgroundColor: s.color }} />
          <b>
            {fmt(Number(s.value), digits)} {unit}
          </b>
          <span className="text-muted-foreground">{s.name}</span>
        </p>
      ))}
    </div>
  );
}
