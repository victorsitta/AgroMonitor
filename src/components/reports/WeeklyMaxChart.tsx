import { useMemo } from "react";
import { Thermometer } from "lucide-react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { ChartTip, HOT_LINE, niceAxis } from "@/components/silo/ui";
import { limitsFor, type SiloItem } from "@/lib/siloStore";
import { temp, weeklyMax } from "./reportUtils";

const day = (at: number) => new Date(at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** a temperatura mais alta de cada semana contra os limites do grão: UM gráfico na tela */
const WeeklyMaxChart = ({ item, now, pickedAll }: { item: SiloItem; now: number; pickedAll: boolean }) => {
  const data = useMemo(() => weeklyMax(now, item), [now, item]);
  const limits = limitsFor(item.silo.grain);
  const axis = niceAxis([...data.map((d) => d.value), limits.attention, limits.critical]);
  const show = (v: number) => v >= axis.domain[0] && v <= axis.domain[1];
  const last = data[data.length - 1];
  return (
    <Panel
      icon={Thermometer}
      title={`Temperatura máxima por semana · ${item.silo.name}`}
      side={<span className="text-xs text-muted-foreground">{pickedAll ? "o silo mais quente agora" : item.silo.grain} · 13 semanas</span>}
      bodyClassName=""
    >
      {data.length === 0 ? (
        <Empty icon={Thermometer} title="Sem leitura dentro do grão" text="Este silo está vazio ou os sensores ficaram acima do grão no período." />
      ) : (
        <>
          <div role="img" aria-label={`Temperatura máxima semanal do ${item.silo.name} nos últimos 90 dias`} className="relative m-3 min-h-[180px] print:min-h-[150px]">
            <ResponsiveContainer className="!absolute inset-0">
              <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -26 }}>
                <defs>
                  <linearGradient id="weekly-heat" x2="0" y2="1">
                    <stop offset="0" stopColor={HOT_LINE} stopOpacity={0.35} />
                    <stop offset="1" stopColor={HOT_LINE} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="at" type="number" domain={["dataMin", "dataMax"]} tickFormatter={day} tick={{ fontSize: 10 }} tickLine={false} tickCount={6} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} {...axis} />
                <Tooltip content={<ChartTip unit="°C" />} />
                {show(limits.critical) && <ReferenceLine y={limits.critical} stroke="#666" strokeDasharray="6 4" label={{ value: `crítico ${limits.critical}°`, position: "insideBottomLeft", fontSize: 10, fill: "#666" }} />}
                {show(limits.attention) && <ReferenceLine y={limits.attention} stroke="#666" strokeDasharray="6 4" label={{ value: `atenção ${limits.attention}°`, position: "insideBottomLeft", fontSize: 10, fill: "#666" }} />}
                <Area dataKey="value" name="Máxima da semana" stroke={HOT_LINE} strokeWidth={2} fill="url(#weekly-heat)" isAnimationActive={false} dot={{ r: 2.5, fill: HOT_LINE, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 rounded" style={{ backgroundColor: HOT_LINE }} /> máxima da semana
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-0 w-4 border-t border-dashed border-[#666]" /> limites de {item.silo.grain}: atenção {limits.attention} °C, crítico {limits.critical} °C
            </span>
            {last && (
              <span className="ml-auto tabular-nums">
                última semana: <b className="font-semibold text-foreground">{temp(last.value)} °C</b>
              </span>
            )}
          </div>
        </>
      )}
    </Panel>
  );
};

export default WeeklyMaxChart;
