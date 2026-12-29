import { useMemo, useSyncExternalStore } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GrainLimits } from "@/data/grains";
import { pointReading, silosVersion, subscribeSilos, type Measure, type Silo } from "@/data/siloData";
import type { EvaluatedPoint } from "@/lib/siloRules";
import { limitsFor } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import { measureLimits, MEASURES, measureValue } from "./measures";
import { ChartTip, HOT_LINE, niceAxis } from "./ui";

const day = (at: number) => new Date(at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** cor da linha de cada medida: a mesma do matiz da escala do mapa */
const LINE: Record<Measure, string> = { temp: HOT_LINE, moisture: "#2868b8", co2: "#5c4298" };

interface Props {
  silo: Silo;
  point: EvaluatedPoint;
  now: number;
  days?: number;
  limits?: GrainLimits;
  /** temperatura por padrão; umidade e CO₂ do mesmo ponto quando pedido */
  measure?: Measure;
  className?: string;
}

/** os últimos dias de um ponto contra os limites: a mesma curva em todas as telas */
const TrendChart = ({ silo, point, now, days = 14, limits = limitsFor(silo.grain), measure = "temp", className }: Props) => {
  const def = MEASURES[measure];
  // leituras chegando do banco mudam a versão: o gráfico se refaz
  const version = useSyncExternalStore(subscribeSilos, silosVersion);
  const data = useMemo(() => {
    const steps = days * 2;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const hoursAgo = (steps - i) * 12;
      const reading = pointReading(now, silo, point.cable, point.index, hoursAgo);
      return { at: reading.at, value: measureValue(measure, now, silo, point, hoursAgo) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silo, point, now, days, measure, version]);
  const values = data.map((d) => d.value).filter((v): v is number => v !== undefined);
  const lines =
    measure === "temp"
      ? [
          { value: limits.attention, label: `atenção ${limits.attention}°` },
          { value: limits.critical, label: `crítico ${limits.critical}°` },
        ]
      : measureLimits(measure, silo.grain);
  const axis = niceAxis([...values, lines[0].value]);
  const show = (v: number) => v >= axis.domain[0] && v <= axis.domain[1];
  const color = LINE[measure];
  const gradientId = `trend-${measure}`;
  if (!values.length) return <p className={cn("flex items-center justify-center text-sm text-muted-foreground", className)}>Sem {def.label.toLowerCase()} neste ponto.</p>;
  return (
    <div role="img" aria-label={`${def.label} do ponto nos últimos ${days} dias`} className={cn("relative min-h-[132px] w-full min-w-0 overflow-hidden", className)}>
      <ResponsiveContainer className="!absolute inset-0" width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -26 }}>
          <defs>
            <linearGradient id={gradientId} x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.35} />
              <stop offset="1" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="at" type="number" domain={["dataMin", "dataMax"]} tickFormatter={day} tick={{ fontSize: 10 }} tickLine={false} tickCount={4} />
          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} {...axis} />
          <Tooltip content={<ChartTip unit={def.unit} digits={def.digits} />} />
          {[...lines].reverse().map((l) => show(l.value) && <ReferenceLine key={l.value} y={l.value} stroke="#666" strokeDasharray="6 4" label={{ value: l.label, position: "insideBottomLeft", fontSize: 10, fill: "#666" }} />)}
          <Area dataKey="value" name={def.label} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;
