import { useMemo } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GrainLimits } from "@/data/grains";
import { pointReading, type Silo } from "@/data/siloData";
import type { EvaluatedPoint } from "@/lib/siloRules";
import { limitsFor } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import { ChartTip, HOT_LINE, niceAxis } from "./ui";

const day = (at: number) => new Date(at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

interface Props {
  silo: Silo;
  point: EvaluatedPoint;
  now: number;
  days?: number;
  limits?: GrainLimits;
  className?: string;
}

/** os últimos dias de um ponto contra os limites do grão: a mesma curva em todas as telas */
const TrendChart = ({ silo, point, now, days = 14, limits = limitsFor(silo.grain), className }: Props) => {
  const data = useMemo(() => {
    const steps = days * 2;
    return Array.from({ length: steps + 1 }, (_, i) => pointReading(now, silo, point.cable, point.index, (steps - i) * 12));
  }, [silo, point.cable, point.index, now, days]);
  const values = data.map((d) => d.value);
  const axis = niceAxis([...values, limits.attention]);
  const show = (v: number) => v >= axis.domain[0] && v <= axis.domain[1];
  return (
    <div role="img" aria-label={`Temperatura do ponto nos últimos ${days} dias`} className={cn("relative min-h-[132px] w-full min-w-0 overflow-hidden", className)}>
      <ResponsiveContainer className="!absolute inset-0" width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -26 }}>
          <defs>
            <linearGradient id="trend-heat" x2="0" y2="1">
              <stop offset="0" stopColor={HOT_LINE} stopOpacity={0.35} />
              <stop offset="1" stopColor={HOT_LINE} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="at" type="number" domain={["dataMin", "dataMax"]} tickFormatter={day} tick={{ fontSize: 10 }} tickLine={false} tickCount={4} />
          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} {...axis} />
          <Tooltip content={<ChartTip unit="°C" />} />
          {show(limits.critical) && <ReferenceLine y={limits.critical} stroke="#666" strokeDasharray="6 4" label={{ value: `crítico ${limits.critical}°`, position: "insideBottomLeft", fontSize: 10, fill: "#666" }} />}
          {show(limits.attention) && <ReferenceLine y={limits.attention} stroke="#666" strokeDasharray="6 4" label={{ value: `atenção ${limits.attention}°`, position: "insideBottomLeft", fontSize: 10, fill: "#666" }} />}
          <Area dataKey="value" name="Temperatura" stroke={HOT_LINE} strokeWidth={2} fill="url(#trend-heat)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;
