import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cloud, Droplets, Table2, Thermometer, ThermometerSun, type LucideIcon } from "lucide-react";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { safeMoisture } from "@/data/grains";
import { HOUR, measuredAir, measuredReading, silosVersion, subscribeSilos, type Silo } from "@/data/siloData";
import { aerationRuns, useJournal } from "@/lib/journal";
import { gasLimitsOf } from "@/lib/settingsStore";
import { MOISTURE_CRITICAL_OVER, moistureInRange } from "@/lib/siloRules";
import { limitsFor } from "@/lib/siloStore";
import Panel from "./Panel";
import { ChartTip, fmt, niceAxis } from "./ui";

export const PERIODS = [
  { label: "24 h", hours: 24, step: 1 },
  { label: "7 dias", hours: 7 * 24, step: 3 },
  { label: "30 dias", hours: 30 * 24, step: 12 },
  { label: "90 dias", hours: 90 * 24, step: 24 },
];

export type Period = (typeof PERIODS)[number];

const BLUE = "#257de0";
const ORANGE = "#f47230";
const PURPLE = "#5c4298";

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** o ar é a média de cada intervalo, para os períodos longos não mostrarem só uma hora do dia; o grão muda devagar */
function buildSeries(now: number, silo: Silo, level: number, hours: number, step: number) {
  const inGrain = silo.cables.flatMap((c, ci) => c.points.map((p, pi) => ({ ci, pi, height: p.height }))).filter((p) => p.height <= level);
  const count = Math.round(hours / step) + 1;
  return Array.from({ length: count }, (_, i) => {
    const end = (count - 1 - i) * step;
    const offsets = Array.from({ length: Math.min(step, 6) }, (_, k) => end + (k * step) / Math.min(step, 6));
    const air = offsets.flatMap((h) => measuredAir(now, silo, h) ?? []);
    const readings = inGrain.flatMap((p) => measuredReading(now, silo, p.ci, p.pi, end) ?? []);
    // a central não mede a umidade de fora; ela só existe no exemplo
    const humOut = air.map((a) => a.humOut).filter((h): h is number => h !== undefined);
    const temps = readings.map((r) => r.value);
    // umidade fora da faixa é sensor estragado, não grão molhado
    const moist = readings.map((r) => r.moisture).filter((m): m is number => m !== undefined && moistureInRange(m));
    const co2s = readings.map((r) => r.co2).filter((c): c is number => c !== undefined);
    return {
      at: now - end * HOUR,
      max: temps.length ? round1(Math.max(...temps)) : undefined,
      avg: temps.length ? round1(mean(temps)) : undefined,
      moistAvg: moist.length ? round1(mean(moist)) : undefined,
      moistMax: moist.length ? round1(Math.max(...moist)) : undefined,
      co2Grain: co2s.length ? Math.round(Math.max(...co2s)) : undefined,
      co2: air.length ? Math.round(mean(air.map((a) => a.co2))) : undefined,
      tempIn: air.length ? round1(mean(air.map((a) => a.tempIn))) : undefined,
      tempOut: air.length ? round1(mean(air.map((a) => a.tempOut))) : undefined,
      humIn: air.length ? Math.round(mean(air.map((a) => a.humIn))) : undefined,
      humOut: humOut.length ? Math.round(mean(humOut)) : undefined,
    };
  });
}

type Sample = ReturnType<typeof buildSeries>[number];

interface SeriesDef {
  key: keyof Sample;
  name: string;
  color: string;
}

interface ChartProps {
  icon: LucideIcon;
  title: string;
  unit: string;
  data: Sample[];
  series: SeriesDef[];
  tick: (at: number) => string;
  aerated: { from: number; to: number }[];
  limits?: { value: number; label: string }[];
  note?: ReactNode;
  className?: string;
}

function Chart({ icon, title, unit, data, series, tick, aerated, limits = [], note, className }: ChartProps) {
  const start = data[0].at;
  const end = data[data.length - 1].at;
  const values = data.flatMap((d) => series.map((s) => d[s.key])).filter((v): v is number => v !== undefined);
  const axis = values.length ? niceAxis(values) : undefined;
  const band = aerated.some((a) => a.to >= start && a.from <= end);
  const digits = unit === "°C" ? 1 : 0;
  return (
    <Panel
      icon={icon}
      title={`${title} (${unit})`}
      side={
        series.length > 1 && (
          <ul className="flex gap-3 text-xs text-muted-foreground">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-4 rounded" style={{ backgroundColor: s.color }} />
                {s.name}
              </li>
            ))}
          </ul>
        )
      }
      bodyClassName="flex flex-col p-3"
      className={className}
    >
      {!axis ? (
        <p className="flex min-h-[172px] items-center justify-center text-center text-sm text-muted-foreground">Sem medição neste período.</p>
      ) : (
        <div className="relative min-h-[172px] flex-1">
          <ResponsiveContainer className="!absolute inset-0">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="at" type="number" domain={["dataMin", "dataMax"]} tickFormatter={tick} tick={{ fontSize: 11 }} tickLine={false} minTickGap={24} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} {...axis} />
              <Tooltip content={<ChartTip unit={unit} digits={digits} />} />
              {aerated
                .filter((a) => a.to >= start && a.from <= end)
                .map((a) => (
                  <ReferenceArea key={a.from} x1={Math.max(a.from, start)} x2={Math.min(a.to, end)} fill="#00b894" fillOpacity={0.18} />
                ))}
              {limits
                .filter((l) => l.value >= axis.domain[0] && l.value <= axis.domain[1])
                .map((l) => (
                  <ReferenceLine
                    key={l.value}
                    y={l.value}
                    stroke="#666"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    ifOverflow="hidden"
                    label={{ value: l.label, position: "insideTopRight", fontSize: 10, fill: "#666" }}
                  />
                ))}
              {series.map((s) => (
                <Area key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={series.length > 1 ? 0.06 : 0.12} isAnimationActive={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      {band && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-hidden className="h-3 w-3 rounded-sm bg-[#00b894]/25" /> aeração ligada
        </p>
      )}
    </Panel>
  );
}

interface HistoryProps {
  silo: Silo;
  level: number;
  now: number;
  period: Period;
  table: boolean;
}

const SiloHistory = ({ silo, level, now, period, table }: HistoryProps) => {
  // leituras chegando do banco mudam a versão: o gráfico se refaz
  const version = useSyncExternalStore(subscribeSilos, silosVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => buildSeries(now, silo, level, period.hours, period.step), [now, silo, level, period, version]);
  const aerated = aerationRuns(now, silo.id, useJournal());
  const tick = (at: number) =>
    new Date(at).toLocaleString("pt-BR", period.hours === 24 ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit" });
  const shared = { data, tick, aerated };
  const LIMITS = limitsFor(silo.grain);
  const safe = safeMoisture(silo.grain);
  const gas = gasLimitsOf();

  return (
    <>
      {table ? (
        <Panel icon={Table2} title="Leituras do período" side={<span className="text-xs text-muted-foreground tabular-nums">{data.length} linhas · {period.label}</span>} bodyClassName="max-h-[32rem] overflow-auto">
          <DataTable dense>
            <THead>
              <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:bg-card">
                <Th>Quando</Th>
                {["Máx. °C", "Média °C", "Umid. grão %", "CO₂ grão ppm", "CO₂ topo ppm", "Ar dentro °C", "Ar fora °C", "Umid. dentro %", "Umid. fora %"].map((h) => (
                  <Th key={h} right>
                    {h}
                  </Th>
                ))}
              </tr>
            </THead>
            <tbody>
              {[...data].reverse().map((d) => (
                <Tr key={d.at}>
                  <Td className="whitespace-nowrap tabular-nums">{new Date(d.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</Td>
                  {[d.max, d.avg, d.moistAvg].map((v, i) => (
                    <Td key={i} num>
                      {v === undefined ? "–" : fmt(v)}
                    </Td>
                  ))}
                  <Td num>{d.co2Grain ?? "–"}</Td>
                  <Td num>{d.co2 ?? "–"}</Td>
                  <Td num>{d.tempIn === undefined ? "–" : fmt(d.tempIn)}</Td>
                  <Td num>{d.tempOut === undefined ? "–" : fmt(d.tempOut)}</Td>
                  <Td num>{d.humIn ?? "–"}</Td>
                  <Td num>{d.humOut ?? "–"}</Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {/* a temperatura do grão é o que mais importa: ocupa a linha inteira; os outros quatro ficam 2 × 2 */}
          <Chart
            {...shared}
            className="md:col-span-2"
            icon={Thermometer}
            title="Temperatura do grão"
            unit="°C"
            series={[
              { key: "max", name: "Ponto mais quente", color: ORANGE },
              { key: "avg", name: "Média", color: BLUE },
            ]}
            limits={[
              { value: LIMITS.attention, label: `atenção ${LIMITS.attention}°` },
              { value: LIMITS.critical, label: `crítico ${LIMITS.critical}°` },
            ]}
          />
          <Chart
            {...shared}
            icon={Droplets}
            title="Umidade do grão"
            unit="%"
            series={[
              { key: "moistMax", name: "Mais úmido", color: PURPLE },
              { key: "moistAvg", name: "Média", color: BLUE },
            ]}
            limits={[
              { value: safe, label: `seguro até ${safe} %` },
              { value: safe + MOISTURE_CRITICAL_OVER, label: `crítico ${safe + MOISTURE_CRITICAL_OVER} %` },
            ]}
            note={`Acima de ${safe} % o ${silo.grain.toLowerCase()} pode mofar. Ainda não gera aviso: confira por amostra.`}
          />
          <Chart
            {...shared}
            icon={Cloud}
            title="CO₂"
            unit="ppm"
            series={[
              { key: "co2Grain", name: "No grão (máximo)", color: PURPLE },
              { key: "co2", name: "No topo do silo", color: BLUE },
            ]}
            limits={[{ value: gas.co2Attention, label: `atenção ${gas.co2Attention.toLocaleString("pt-BR")} ppm` }]}
            note={`Acima de ${gas.co2Attention.toLocaleString("pt-BR")} ppm no grão é respiração forte: começo de deterioração. Ainda não gera aviso.`}
          />
          <Chart
            {...shared}
            icon={ThermometerSun}
            title="Temperatura do ar"
            unit="°C"
            series={[
              { key: "tempIn", name: "Dentro", color: BLUE },
              { key: "tempOut", name: "Fora", color: ORANGE },
            ]}
          />
          <Chart
            {...shared}
            icon={Droplets}
            title="Umidade do ar"
            unit="%"
            series={[
              { key: "humIn", name: "Dentro", color: BLUE },
              ...(data.some((d) => d.humOut !== undefined) ? [{ key: "humOut" as const, name: "Fora", color: ORANGE }] : []),
            ]}
          />
        </div>
      )}
    </>
  );
};

export default SiloHistory;
