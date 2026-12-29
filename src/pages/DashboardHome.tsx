import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Bell, Boxes, ListChecks, Radio, Settings2, Thermometer, Truck, Warehouse } from "lucide-react";
import Empty from "@/components/app/Empty";
import PageHeader from "@/components/app/PageHeader";
import Stat from "@/components/app/Stat";
import { DataTable, Th, THead } from "@/components/app/Table";
import ActionList from "@/components/home/ActionList";
import FirstSteps, { FirstStepsBanner } from "@/components/home/FirstSteps";
import Fleet from "@/components/home/Fleet";
import InstallCard from "@/components/home/InstallCard";
import OutsideAir from "@/components/home/OutsideAir";
import SiloRow from "@/components/home/SiloRow";
import Stock from "@/components/home/Stock";
import Today from "@/components/home/Today";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR, LEVEL_ICON, Segmented, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gateway } from "@/data/equipment";
import { isPending, useAlerts } from "@/lib/alerts";
import { todayKey } from "@/lib/dates";
import { isOpen, useLogistics } from "@/lib/logisticsStore";
import { headline, LIMITS, SITUATION_RANK } from "@/lib/siloRules";
import { tonsAt, useSiloItems, useSilos, type SiloItem } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";
import { useSettings } from "@/lib/settingsStore";

/** "Outros" junta vazio e sem medição, para o filtro nunca esconder um silo sem dizer */
type Group = "todos" | "critico" | "atencao" | "normal" | "outros";
const GROUP_LABEL: Record<Group, string> = { todos: "Todos", critico: "Crítico", atencao: "Atenção", normal: "Normal", outros: "Sem leitura" };
const groupOf = ({ situation }: SiloItem): Group => (situation === "vazio" || situation === "sem-medicao" ? "outros" : situation);

const ORDERS: Record<string, { label: string; compare: (a: SiloItem, b: SiloItem) => number }> = {
  urgencia: { label: "Mais urgente", compare: (a, b) => SITUATION_RANK[a.situation] - SITUATION_RANK[b.situation] },
  quente: { label: "Mais quente", compare: (a, b) => (b.evaluation.hottest?.value ?? 0) - (a.evaluation.hottest?.value ?? 0) },
  cheio: { label: "Mais cheio", compare: (a, b) => tonsAt(b.silo, b.settings) / b.silo.capacityT - tonsAt(a.silo, a.settings) / a.silo.capacityT },
  nome: { label: "Nome", compare: (a, b) => a.silo.name.localeCompare(b.silo.name, "pt-BR") },
};

const tons = (n: number) => n.toLocaleString("pt-BR");

const DashboardHome = () => {
  usePageTitle("Início");
  const [now] = useState(() => Date.now());
  const silos = useSilos();
  const items = useSiloItems(now);
  const alerts = useAlerts(now);
  const { loads } = useLogistics();
  const { farm } = useSettings();
  const [group, setGroup] = useState<Group>("todos");
  const [grain, setGrain] = useState("todos");
  const [order, setOrder] = useState("urgencia");

  const pending = alerts.filter(isPending);
  const resolved = alerts.filter((a) => a.status === "resolvido").sort((a, b) => (b.care?.at ?? 0) - (a.care?.at ?? 0));
  const grains = [...new Set(items.map((i) => i.silo.grain))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const groups = (Object.keys(GROUP_LABEL) as Group[])
    .map((g) => ({ g, count: g === "todos" ? items.length : items.filter((i) => groupOf(i) === g).length }))
    .filter(({ g, count }) => count > 0 || g === group);
  const shown = items
    .filter((i) => (group === "todos" || groupOf(i) === group) && (grain === "todos" || i.silo.grain === grain))
    .sort(ORDERS[order].compare);

  const points = items.flatMap((i) => i.evaluation.points);
  const muted = points.filter((p) => p.ageMin > LIMITS.muteAfterMin).length;
  const lastAge = Math.min(...points.map((p) => p.ageMin));
  const connected = lastAge <= gateway.intervalMin;
  const stored = items.reduce((s, i) => s + tonsAt(i.silo, i.settings), 0);
  const capacity = items.reduce((s, i) => s + i.silo.capacityT, 0);
  const today = todayKey();
  const todayLoads = loads.filter((l) => l.day === today && l.status !== "cancelada");
  const onRoad = todayLoads.filter((l) => l.status === "saiu").length;
  const openToday = todayLoads.filter(isOpen).length;
  const openAlerts = pending.filter((a) => a.status === "aberto").length;
  const critical = pending.some((a) => a.level === "critico");

  // sem nenhum silo ainda: o passo a passo no lugar dos painéis, que não teriam o que mostrar
  if (silos.length === 0) {
    return (
      <div className="space-y-3">
        <PageHeader title="Bem-vindo ao AgroMonitor" description={`${farm.name} · quatro passos e a plataforma fica pronta para os seus silos`} />
        <div className="grid gap-3 lg:grid-cols-[1fr_21rem]">
          <FirstSteps />
          <div className="flex min-w-0 flex-col gap-3">
            <InstallCard />
            <Today />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={headline(items.map((i) => ({ name: i.silo.name, situation: i.situation })))}
        description={`${farm.name} · ${items.length} silos · leitura ${ago(lastAge)}`}
      />
      <FirstStepsBanner />
      <InstallCard />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <Stat icon={Radio} label="Central" value={connected ? "Em contato" : "Sem contato"} hint={`envia a cada ${gateway.intervalMin} min`} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Thermometer} label="Sensores" value={`${points.length - muted} de ${points.length}`} hint={muted ? `${muted} sem sinal` : "todos enviando"} color={muted ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
        <Stat icon={Bell} label="Avisos" value={pending.length} hint={openAlerts ? `${openAlerts} sem ninguém` : pending.length ? "todos com alguém" : "nenhum aberto"} color={critical ? LEVEL_COLOR.critico : pending.length ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
        <Stat icon={Warehouse} label="Armazenado" value={tons(stored)} unit="t" hint={`${Math.round((stored / capacity) * 100)}% do espaço`} />
        <Stat icon={Truck} label="Cargas hoje" value={todayLoads.length} hint={todayLoads.length ? `${onRoad} na estrada, ${openToday} a sair` : "nenhuma marcada"} className="max-md:col-span-2" />
      </div>

      {/* o pátio: um azulejo por silo, na ordem do nome, para bater o olho */}
      <Panel
        icon={Boxes}
        title="Seus silos"
        side={
          <span className="flex items-center gap-3 text-xs">
            <span className="hidden text-muted-foreground md:inline">cada quadradinho é um sensor; a cor é a temperatura</span>
            <Link to="/dashboard/settings?aba=fazenda" className="flex items-center gap-1 font-semibold text-primary hover:underline">
              <Settings2 className="h-3.5 w-3.5" aria-hidden /> Cadastrar e editar
            </Link>
          </span>
        }
        bodyClassName=""
      >
        <Fleet items={items} />
      </Panel>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel
          icon={ListChecks}
          title="O que fazer agora"
          side={pending.length > 0 && <span className="text-xs font-medium text-muted-foreground tabular-nums">{pending.length === 1 ? "1 aviso" : `${pending.length} avisos`}</span>}
          bodyClassName="flex flex-col"
        >
          <ActionList alerts={pending} resolved={resolved} now={now} />
        </Panel>
        <div className="flex min-w-0 flex-col gap-3">
          <Today />
          <Stock items={items} />
          <OutsideAir now={now} />
        </div>
      </div>

      {/* a lista detalhada: a mesma frota, agora com tendência, quantidade e estado, para comparar e filtrar */}
      <Panel
        icon={Thermometer}
        title="Silos em detalhe"
        side={<span className="hidden text-xs text-muted-foreground sm:inline">ponto mais quente e tendência de 7 dias</span>}
        bodyClassName=""
      >
        <div className="border-b-2 border-primary/35 bg-muted/30 p-2">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<Group>
              label="Situação"
              value={group}
              onChange={setGroup}
              options={groups.map(({ g, count }) => {
                const level = g === "todos" || g === "outros" ? undefined : g;
                const Icon = level && LEVEL_ICON[level];
                return {
                  value: g,
                  label: (
                    <>
                      {Icon && <Icon className="h-3.5 w-3.5 max-sm:hidden" style={{ color: LEVEL_COLOR[level] }} aria-hidden />}
                      {GROUP_LABEL[g]} <span className="tabular-nums opacity-70">{count}</span>
                    </>
                  ),
                };
              })}
            />
            <Select value={grain} onValueChange={setGrain}>
              <SelectTrigger aria-label="Grão" className="h-8 flex-1 text-xs sm:ml-auto sm:w-36 sm:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                <SelectItem value="todos">Todos os grãos</SelectItem>
                {grains.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={order} onValueChange={setOrder}>
              <SelectTrigger aria-label="Ordenar por" className="h-8 flex-1 text-xs sm:w-36 sm:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {Object.entries(ORDERS).map(([key, o]) => (
                  <SelectItem key={key} value={key}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {shown.length > 0 ? (
          <DataTable>
            <THead>
              <tr>
                <Th>Silo</Th>
                <Th>Situação</Th>
                <Th right>Mais quente</Th>
                <Th className="max-md:hidden">7 dias</Th>
                <Th>Quantidade</Th>
                <Th className="max-lg:hidden">Estado</Th>
                <Th right>
                  <span className="sr-only">Ações</span>
                </Th>
              </tr>
            </THead>
            <tbody>
              {shown.map((item) => (
                <SiloRow key={item.silo.id} item={item} now={now} />
              ))}
            </tbody>
          </DataTable>
        ) : (
          <Empty
            icon={Boxes}
            title="Nenhum silo com esses filtros"
            text="Troque a situação ou o grão para ver os silos de novo."
            action={
              <Button variant="outline" size="sm" className="h-8" onClick={() => (setGroup("todos"), setGrain("todos"))}>
                Limpar filtros
              </Button>
            }
          />
        )}
      </Panel>

      <p className="text-xs text-muted-foreground">
        Dados de exemplo. Limites por grão em{" "}
        <Link to="/dashboard/settings?aba=limites" className="inline-flex items-center gap-0.5 text-primary hover:underline">
          Configurações <ArrowUpRight className="h-3 w-3" aria-hidden />
        </Link>
        , a validar com um agrônomo.
      </p>
    </div>
  );
};

export default DashboardHome;
