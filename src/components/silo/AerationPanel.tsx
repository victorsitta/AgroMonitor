/**
 * Aba Aeração: compara o ar de fora com o grão e diz se é hora de ligar, com o motivo.
 * A regra é PROPOSTA (plano/12): ar pelo menos 3 °C mais frio que o grão e umidade até 75 %.
 */
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Ban, Clock, Fan, Thermometer, ThermometerSun, Wind } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Stat from "@/components/app/Stat";
import { Button } from "@/components/ui/button";
import { aerations, airSample, HOUR, type Silo } from "@/data/siloData";
import { fmtDateTime } from "@/lib/dates";
import { useJournal } from "@/lib/journal";
import type { Evaluation } from "@/lib/siloRules";
import { updateSilo, type SiloSettings } from "@/lib/siloStore";
import { useWeather, weatherAt, weatherSourceLabel } from "@/lib/weather";
import Panel from "./Panel";
import { ChartTip, fmt, LEVEL_COLOR, niceAxis, SOFT_HOVER } from "./ui";
import { cn } from "@/lib/utils";

export const AERATION_RULE = { coolerBy: 3, maxHumidity: 75 };

const BLUE = "#257de0";

interface Props {
  silo: Silo;
  settings: SiloSettings;
  evaluation: Evaluation;
  now: number;
}

type Verdict = { kind: "ligar" | "esperar" | "nao-precisa" | "bloqueado" | "sem-medicao"; title: string; reason: string };

export function aerationVerdict(settings: SiloSettings, evaluation: Evaluation, air: { tempOut: number; humOut: number }): Verdict {
  if (settings.state === "expurgo") return { kind: "bloqueado", title: "Não ligue a aeração", reason: "O silo está em expurgo: o ar espalha o gás e estraga o tratamento." };
  if (settings.state === "vazio") return { kind: "nao-precisa", title: "Silo vazio", reason: "Não há grão para resfriar." };
  if (evaluation.average === undefined) return { kind: "sem-medicao", title: "Sem medição do grão", reason: "Nenhum sensor dentro do grão: confira o nível informado." };
  const gap = evaluation.average - air.tempOut;
  const cool = gap >= AERATION_RULE.coolerBy;
  const dry = air.humOut <= AERATION_RULE.maxHumidity;
  const where = `grão a ${fmt(evaluation.average)} °C, ar a ${fmt(air.tempOut)} °C e ${air.humOut} % de umidade`;
  if (cool && dry) return { kind: "ligar", title: settings.aerating ? "Bom momento: continue aerando" : "Bom momento para aerar", reason: `O ar está ${fmt(gap)} °C mais frio que o grão e seco o bastante (${where}).` };
  if (!cool) return { kind: "esperar", title: settings.aerating ? "Ar quente: considere desligar" : "Espere o ar esfriar", reason: `O ar precisa estar ${AERATION_RULE.coolerBy} °C mais frio que o grão e está só ${fmt(Math.max(0, gap))} °C (${where}).` };
  return { kind: "esperar", title: settings.aerating ? "Ar úmido: considere desligar" : "Espere o ar secar", reason: `Umidade acima de ${AERATION_RULE.maxHumidity} % molha o grão (${where}).` };
}

const AerationPanel = ({ silo, settings, evaluation, now }: Props) => {
  const weather = useWeather();
  const real = weather.status === "ok" ? weather.forecast : undefined;
  const nowReal = weatherAt(real, now);
  const sample = airSample(now, silo, 0);
  // o ar de fora agora: previsão do tempo quando a fazenda tem lugar; senão o exemplo
  const air = nowReal ? { tempOut: nowReal.temp, humOut: Math.round(nowReal.hum) } : { tempOut: sample.tempOut, humOut: sample.humOut };
  const verdict = aerationVerdict(settings, evaluation, air);
  const avg = evaluation.average;

  // as próximas 24 h: previsão real hora a hora; sem ela, o padrão dos últimos dias (estimativa)
  const forecast = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => {
        const at = now + i * HOUR;
        const w = weatherAt(real, at);
        const s = w ? { at, tempOut: w.temp, humOut: Math.round(w.hum) } : (() => {
          const e = airSample(now, silo, -i);
          return { at: e.at, tempOut: e.tempOut, humOut: e.humOut };
        })();
        const good = avg !== undefined && avg - s.tempOut >= AERATION_RULE.coolerBy && s.humOut <= AERATION_RULE.maxHumidity;
        return { ...s, good };
      }),
    [now, silo, avg, real],
  );
  const usingReal = Boolean(nowReal);
  const windows = forecast.reduce<{ from: number; to: number }[]>((acc, s, i) => {
    if (!s.good) return acc;
    const last = acc[acc.length - 1];
    if (last && i > 0 && forecast[i - 1].good) last.to = s.at;
    else acc.push({ from: s.at, to: s.at });
    return acc;
  }, []);
  const next = windows.find((w) => w.to > now + HOUR);
  // sem janela: diz o que atrapalha (frio mas úmido, ou nunca frio o bastante)
  const coolButHumid = avg !== undefined && forecast.some((s) => avg - s.tempOut >= AERATION_RULE.coolerBy && s.humOut > AERATION_RULE.maxHumidity);
  const noWindowWhy = coolButHumid ? `O ar esfria de noite, mas a umidade passa de ${AERATION_RULE.maxHumidity} %.` : "O ar não fica frio o bastante em nenhuma hora.";
  const axis = niceAxis([...forecast.map((f) => f.tempOut), ...(avg !== undefined ? [avg] : [])]);
  const hour = (at: number) => new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const journal = useJournal().filter((j) => j.siloId === silo.id && j.kind === "aeracao");
  const runs = aerations(now, silo);
  const hours30d = runs.filter((r) => r.to > now - 30 * 24 * HOUR).reduce((s, r) => s + (r.to - r.from) / HOUR, 0);
  const color = verdict.kind === "ligar" ? LEVEL_COLOR.normal : verdict.kind === "bloqueado" ? LEVEL_COLOR.critico : verdict.kind === "esperar" ? LEVEL_COLOR.atencao : undefined;
  const Icon = verdict.kind === "bloqueado" ? Ban : verdict.kind === "ligar" ? Fan : Clock;

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_20rem]">
      <Panel
        icon={Wind}
        title="Aerar agora?"
        side={
          <span className="flex items-center gap-2">
            {settings.aerating && <Chip tone="green" icon={Wind}>Ligada</Chip>}
            {verdict.kind !== "bloqueado" && verdict.kind !== "nao-precisa" && (
              <Button size="sm" className={cn("h-8", settings.aerating && SOFT_HOVER)} variant={settings.aerating ? "outline" : "default"} onClick={() => updateSilo(silo.id, { aerating: !settings.aerating })}>
                <Wind /> {settings.aerating ? "Marcar desligada" : "Marcar ligada"}
              </Button>
            )}
          </span>
        }
        bodyClassName="flex flex-col p-3"
      >
        <div className="flex flex-wrap items-start gap-3 border-b-2 border-primary/35 pb-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md" style={{ backgroundColor: color ? `${color}22` : "hsl(var(--muted))" }}>
            <Icon className="h-5 w-5" style={{ color: color ?? "hsl(var(--muted-foreground))" }} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold leading-tight tracking-tight">{verdict.title}</h3>
            <p className="text-sm text-muted-foreground">{verdict.reason}</p>
            {verdict.kind === "esperar" && (
              <p className="mt-1 text-sm">
                {next ? (
                  <>
                    Provável janela: <b>{hour(next.from)} às {hour(next.to + HOUR)}</b>
                    {next.from > now + 12 * HOUR ? " de amanhã" : ""}.
                  </>
                ) : (
                  `Nenhuma janela boa nas próximas 24 h. ${noWindowWhy}`
                )}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat icon={ThermometerSun} label="Ar de fora" value={fmt(air.tempOut)} unit="°C" hint={`${air.humOut} % de umidade`} />
          <Stat icon={Thermometer} label="Grão (média)" value={avg !== undefined ? fmt(avg) : "–"} unit="°C" hint={evaluation.hottest ? `mais quente ${fmt(evaluation.hottest.value)} °C` : "sem medição"} />
          <Stat icon={Wind} label="Diferença" value={avg !== undefined ? fmt(avg - air.tempOut) : "–"} unit="°C" hint={`precisa de ${AERATION_RULE.coolerBy} °C`} color={avg !== undefined ? (avg - air.tempOut >= AERATION_RULE.coolerBy ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao) : undefined} />
        </div>

        <h4 className="mt-3 text-xs font-semibold text-muted-foreground">Próximas 24 h ({usingReal ? weatherSourceLabel(weather) : "estimativa pelo padrão dos últimos dias · previsão de exemplo"})</h4>
        <div role="img" aria-label="Temperatura do ar nas próximas 24 horas, com as janelas boas para aerar" className="relative mt-1 min-h-[180px] flex-1">
          <ResponsiveContainer className="!absolute inset-0">
            <AreaChart data={forecast} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="at" type="number" domain={["dataMin", "dataMax"]} tickFormatter={hour} tick={{ fontSize: 11 }} tickLine={false} minTickGap={32} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} {...axis} />
              <Tooltip content={<ChartTip unit="°C" />} />
              {windows.map((w) => (
                <ReferenceArea key={w.from} x1={w.from} x2={w.to + HOUR} fill={LEVEL_COLOR.normal} fillOpacity={0.14} />
              ))}
              {avg !== undefined && <ReferenceLine y={avg} stroke="#666" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: `grão ${fmt(avg)}°`, position: "insideTopRight", fontSize: 10, fill: "#666" }} />}
              {avg !== undefined && <ReferenceLine y={avg - AERATION_RULE.coolerBy} stroke="#666" strokeDasharray="2 4" label={{ value: "ar bom abaixo daqui", position: "insideBottomRight", fontSize: 10, fill: "#666" }} />}
              <Area dataKey="tempOut" name="Ar de fora" stroke={BLUE} strokeWidth={2} fill={BLUE} fillOpacity={0.08} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-hidden className="h-3 w-3 rounded-sm" style={{ backgroundColor: `${LEVEL_COLOR.normal}40` }} /> horas boas para aerar
          {!usingReal && weather.status !== "carregando" && <span className="ml-auto">{weatherSourceLabel(weather)}</span>}
        </p>
      </Panel>

      <Panel icon={Clock} title="Registro da aeração" side={<span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{fmt(hours30d, 0)} h em 30 dias</span>} bodyClassName="flex flex-col" className="lg:self-start">
        {runs.length === 0 && journal.length === 0 ? (
          <Empty icon={Fan} title="Nenhuma aeração registrada" text="Quando a central vir o ventilador ligado, ou você marcar aqui, aparece nesta lista." />
        ) : (
          <ul className="divide-y divide-primary/25 px-3 text-sm">
            {runs.map((r) => (
              <li key={r.from} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium tabular-nums">
                    {fmtDateTime(r.from)} → {fmtDateTime(r.to)}
                  </span>
                  <span className="block text-xs text-muted-foreground">registro da central</span>
                </span>
                <span className="whitespace-nowrap text-sm font-semibold tabular-nums">
                  {fmt((r.to - r.from) / HOUR, 0)} <span className="text-xs font-medium text-muted-foreground">h</span>
                </span>
              </li>
            ))}
            {journal.map((j) => (
              <li key={j.id} className="py-2">
                <p className="font-medium">{j.text}</p>
                <p className="text-xs text-muted-foreground">
                  {fmtDateTime(j.at)} · {j.by}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-auto border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          Regra de exemplo: ar {AERATION_RULE.coolerBy} °C mais frio que o grão e umidade até {AERATION_RULE.maxHumidity} %. A validar com um agrônomo.
        </p>
      </Panel>
    </div>
  );
};

export default AerationPanel;
