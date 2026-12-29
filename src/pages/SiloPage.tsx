import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, Ban, LayoutGrid, LineChart, PackageOpen, SlidersHorizontal, Table2, Warehouse, Wind, Wrench } from "lucide-react";
import Chip from "@/components/app/Chip";
import ViewSwitch from "@/components/app/ViewSwitch";
import CareButton from "@/components/alerts/CareButton";
import AerationPanel from "@/components/silo/AerationPanel";
import AirNow from "@/components/silo/AirNow";
import PointPanel from "@/components/silo/PointPanel";
import SiloDialog from "@/components/silo/SiloDialog";
import SiloHistory, { PERIODS } from "@/components/silo/SiloHistory";
import SiloJournal from "@/components/silo/SiloJournal";
import SiloMap from "@/components/silo/SiloMap";
import SiloMenu from "@/components/silo/SiloMenu";
import { ago, BarDivider, BarSpacer, FilterBar, fmt, GrainChip, LEVEL_COLOR, Segmented, SituationBadge } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { MEASURE_LIST, MEASURES } from "@/components/silo/measures";
import { useAuth } from "@/context/AuthContext";
import { findSilo, silos, STATE_LABEL, type Measure, type Silo, type SiloState } from "@/data/siloData";
import { buildAlerts } from "@/lib/alerts";
import { setJournalUser } from "@/lib/journal";
import { describe, situationOf } from "@/lib/siloRules";
import { evaluateNow, tonsAt, useSiloSettings } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type Tab = "mapa" | "historico" | "aeracao" | "diario";

const TABS: { value: Tab; label: string }[] = [
  { value: "mapa", label: "Mapa" },
  { value: "historico", label: "Histórico" },
  { value: "aeracao", label: "Aeração" },
  { value: "diario", label: "Diário" },
];

/** selo do estado do silo, só quando não é o comum (armazenando) */
const STATE_CHIP: Record<Exclude<SiloState, "armazenando">, { icon: typeof Ban; tone: "red" | "amber" | "slate" }> = {
  expurgo: { icon: Ban, tone: "red" },
  manutencao: { icon: Wrench, tone: "amber" },
  movimentando: { icon: ArrowUpDown, tone: "slate" },
  vazio: { icon: PackageOpen, tone: "slate" },
};

/** valor com unidade pequena ao lado, sem quebrar linha */
function Fact({ name, value, unit, of }: { name: string; value: string; unit?: string; of?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{name}</dt>
      <dd className="flex items-baseline gap-1 whitespace-nowrap text-sm font-semibold leading-tight tabular-nums md:text-base">
        {value}
        {(of || unit) && (
          <span className="text-xs font-medium text-muted-foreground">
            {of ? `de ${of} ` : ""}
            {unit}
          </span>
        )}
      </dd>
    </div>
  );
}

function SiloView({ silo }: { silo: Silo }) {
  usePageTitle(silo.name);
  const [now] = useState(() => Date.now());
  const settings = useSiloSettings()[silo.id];
  const { state, level, aerating } = settings;
  // o Início abre a tela já no ponto do aviso ou na aba pedida
  const [params] = useSearchParams();
  const [picked, setPicked] = useState(params.get("ponto") ?? undefined);
  const [tab, setTab] = useState<Tab>((TABS.find((t) => t.value === params.get("aba"))?.value as Tab) ?? "mapa");
  const [period, setPeriod] = useState(PERIODS[1]);
  const [table, setTable] = useState(false);
  const [editing, setEditing] = useState(false);
  const [measure, setMeasure] = useState<Measure>((MEASURE_LIST.find((m) => m === params.get("medida")) as Measure | undefined) ?? "temp");

  // quem está logado assina o que registrar no diário
  const { user } = useAuth();
  useEffect(() => setJournalUser(user?.email), [user?.email]);

  // no celular a fila de silos rola: mostra o atual
  const current = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // com chaves: o Chrome novo devolve uma promessa aqui, e o React a trataria como limpeza
    current.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, []);

  const evaluation = useMemo(() => evaluateNow(silo, { level, state }, now), [silo, level, state, now]);
  const situation = situationOf(evaluation, state);
  const advice = describe(evaluation, state);
  const noReading = situation === "vazio" || situation === "sem-medicao";
  const item = useMemo(() => ({ silo, settings, evaluation, situation }), [silo, settings, evaluation, situation]);
  const [alert] = useMemo(() => buildAlerts([item], now, []), [item, now]);
  const selected = evaluation.points.find((p) => p.id === picked) ?? evaluation.worst ?? evaluation.hottest ?? evaluation.points[0];
  const lastAge = Math.min(...evaluation.points.map((p) => p.ageMin));
  const stateChip = state !== "armazenando" ? STATE_CHIP[state] : undefined;

  return (
    <div className="space-y-3">
      <nav aria-label="Silos" className="-mx-4 flex items-center gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 print:hidden">
        <Link to="/dashboard" className="mr-2 inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-primary/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Início
        </Link>
        {silos.map((s) => (
          <Link
            key={s.id}
            ref={s.id === silo.id ? current : undefined}
            to={`/dashboard/silos/${s.id}`}
            aria-current={s.id === silo.id ? "page" : undefined}
            className={cn(
              "flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              s.id === silo.id ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-card text-muted-foreground hover:border-primary/60 hover:bg-primary/[0.04] hover:text-foreground",
            )}
          >
            {s.name} <span className={cn("font-normal", s.id === silo.id ? "text-primary-foreground/80" : "text-muted-foreground")}>{s.grain}</span>
          </Link>
        ))}
      </nav>

      <section className="relative overflow-hidden rounded-lg border border-primary/40 bg-card" aria-label="Situação do silo">
        <span aria-hidden className="absolute inset-y-3 left-2 w-1 rounded-full" style={{ backgroundColor: noReading ? "hsl(var(--muted-foreground))" : LEVEL_COLOR[evaluation.level] }} />
        <div className="grid gap-x-6 gap-y-3 py-3 pl-5 pr-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <GrainChip grain={silo.grain} />
              <h1 className="text-xl font-semibold leading-tight tracking-tight">
                {silo.name} <span className="font-medium text-muted-foreground">{silo.grain}</span>
              </h1>
              <SituationBadge situation={situation} />
              {stateChip && (
                <Chip tone={stateChip.tone} icon={stateChip.icon}>
                  {STATE_LABEL[state]}
                </Chip>
              )}
              {aerating && (
                <Chip tone="green" icon={Wind}>
                  Aerando
                </Chip>
              )}
              <span className="text-xs text-muted-foreground">leitura {ago(lastAge)}</span>
            </div>
            <p className="mt-1 text-sm">
              <b className="font-semibold">{advice.title}.</b> <span className="text-muted-foreground">{advice.detail}</span>
            </p>
            {state === "expurgo" && (
              <p role="alert" className="my-1 flex w-fit items-center gap-2 rounded-md border-2 border-destructive px-2.5 py-1 text-sm font-semibold">
                <Ban className="h-4 w-4 text-destructive" aria-hidden /> Expurgo em andamento: NÃO ENTRAR no silo.
              </p>
            )}
            {advice.steps.length > 0 && (
              <ol aria-label="O que fazer" className="mt-1 flex flex-wrap gap-x-5 gap-y-0.5 text-sm">
                {advice.steps.map((s, i) => (
                  <li key={s} className="flex gap-1.5">
                    <span className="font-semibold tabular-nums text-muted-foreground">{i + 1}.</span> {s}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex flex-wrap items-start gap-1.5 print:hidden">
            <Button size="sm" className="h-8" onClick={() => setEditing(true)}>
              <SlidersHorizontal /> Atualizar silo
            </Button>
            {alert && <CareButton alert={alert} compact />}
            <SiloMenu silo={silo} settings={settings} evaluation={evaluation} alert={alert} />
          </div>

          <dl className="col-span-full grid grid-cols-2 gap-x-4 gap-y-2 border-t-2 border-primary pt-2.5 sm:grid-cols-4 sm:divide-x-2 sm:divide-primary/35 sm:[&>div+div]:pl-4">
            <Fact name="Mais quente" value={evaluation.hottest ? fmt(evaluation.hottest.value) : "–"} unit={evaluation.hottest ? "°C" : undefined} />
            <Fact name="Média do grão" value={evaluation.average !== undefined ? fmt(evaluation.average) : "–"} unit={evaluation.average !== undefined ? "°C" : undefined} />
            <Fact name="Quantidade" value={tonsAt(silo, settings).toLocaleString("pt-BR")} of={silo.capacityT.toLocaleString("pt-BR")} unit="t" />
            <Fact name="Nível do grão" value={state === "vazio" ? "–" : fmt(level)} of={state === "vazio" ? undefined : String(silo.height)} unit={state === "vazio" ? undefined : "m"} />
          </dl>
        </div>
      </section>

      <FilterBar>
        <Segmented<Tab> label="Ver" value={tab} onChange={setTab} options={TABS} />
        {tab === "historico" && (
          <>
            <BarDivider />
            <Segmented label="Período" value={period.label} onChange={(label) => setPeriod(PERIODS.find((p) => p.label === label)!)} options={PERIODS.map((p) => ({ value: p.label, label: p.label }))} />
          </>
        )}
        {tab === "mapa" && (
          <>
            <BarDivider />
            <ViewSwitch<Measure> label="Medida" value={measure} onChange={setMeasure} options={MEASURE_LIST.map((m) => ({ value: m, label: MEASURES[m].label, icon: MEASURES[m].icon }))} />
          </>
        )}
        {(tab === "mapa" || tab === "historico") && (
          <>
            <BarSpacer />
            <ViewSwitch
              label="Ver como"
              value={table ? "tabela" : "desenho"}
              onChange={(v) => setTable(v === "tabela")}
              options={[
                { value: "desenho", label: tab === "mapa" ? "Diagrama" : "Gráficos", icon: tab === "mapa" ? LayoutGrid : LineChart },
                { value: "tabela", label: "Tabela", icon: Table2 },
              ]}
            />
          </>
        )}
      </FilterBar>

      {tab === "mapa" && (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <SiloMap silo={silo} settings={settings} evaluation={evaluation} selected={selected.id} onSelect={setPicked} table={table} measure={measure} now={now} />
          <div className="flex min-w-0 flex-col gap-3">
            <PointPanel silo={silo} point={selected} now={now} measure={measure} />
            <AirNow silo={silo} now={now} />
          </div>
        </div>
      )}
      {tab === "historico" && <SiloHistory silo={silo} level={state === "vazio" ? 0 : level} now={now} period={period} table={table} />}
      {tab === "aeracao" && <AerationPanel silo={silo} settings={settings} evaluation={evaluation} now={now} />}
      {tab === "diario" && <SiloJournal siloId={silo.id} />}

      <p className="text-xs text-muted-foreground">Dados e limites de exemplo, a validar com um agrônomo. O que você mudar fica salvo neste navegador.</p>
      <SiloDialog silo={silo} open={editing} onOpenChange={setEditing} />
    </div>
  );
}

const SiloPage = () => {
  const { siloId = "" } = useParams();
  const silo = findSilo(siloId);
  if (!silo) return <Navigate to="/dashboard" replace />;
  // a chave recomeça o ponto escolhido e a aba ao trocar de silo
  return <SiloView key={silo.id} silo={silo} />;
};

export default SiloPage;
