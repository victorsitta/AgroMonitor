import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Boxes, ListChecks, Radio, Settings2, Thermometer, Truck, Warehouse } from "lucide-react";
import PageHeader from "@/components/app/PageHeader";
import Stat from "@/components/app/Stat";
import ActionList from "@/components/home/ActionList";
import Fleet from "@/components/home/Fleet";
import OutsideAir from "@/components/home/OutsideAir";
import SiloCard from "@/components/home/SiloCard";
import Stock from "@/components/home/Stock";
import Today from "@/components/home/Today";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR, LEVEL_ICON, FilterBar, Segmented, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gateway } from "@/data/equipment";
import { silos } from "@/data/siloData";
import { isPending, useAlerts } from "@/lib/alerts";
import { todayKey } from "@/lib/dates";
import { isOpen, useLogistics } from "@/lib/logisticsStore";
import { headline, LIMITS, SITUATION_RANK } from "@/lib/siloRules";
import { tonsAt, useSiloItems, type SiloItem } from "@/lib/siloStore";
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

const GRAINS = [...new Set(silos.map((s) => s.grain))].sort((a, b) => a.localeCompare(b, "pt-BR"));
const tons = (n: number) => n.toLocaleString("pt-BR");

const DashboardHome = () => {
  usePageTitle("Início");
  const [now] = useState(() => Date.now());
  const items = useSiloItems(now);
  const alerts = useAlerts(now);
  const { loads } = useLogistics();
  const { farm } = useSettings();
  const [group, setGroup] = useState<Group>("todos");
  const [grain, setGrain] = useState("todos");
  const [order, setOrder] = useState("urgencia");

  const pending = alerts.filter(isPending);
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

  return (
    <div className="space-y-3">
      <PageHeader
        title={headline(items.map((i) => ({ name: i.silo.name, situation: i.situation })))}
        description={`${farm.name} · ${items.length} silos · leitura ${ago(lastAge)}`}
      />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <Stat icon={Radio} label="Central" value={connected ? "Em contato" : "Sem contato"} hint={`envia a cada ${gateway.intervalMin} min`} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Thermometer} label="Sensores" value={`${points.length - muted} de ${points.length}`} hint={muted ? `${muted} sem sinal` : "todos enviando"} color={muted ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
        <Stat icon={Bell} label="Avisos" value={pending.length} hint={openAlerts ? `${openAlerts} sem ninguém` : pending.length ? "todos com alguém" : "nenhum aberto"} color={critical ? LEVEL_COLOR.critico : pending.length ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
        <Stat icon={Warehouse} label="Armazenado" value={tons(stored)} unit="t" hint={`${Math.round((stored / capacity) * 100)}% do espaço`} />
        <Stat icon={Truck} label="Cargas hoje" value={todayLoads.length} hint={todayLoads.length ? `${onRoad} na estrada, ${openToday} a sair` : "nenhuma marcada"} className="max-md:col-span-2" />
      </div>

      <Panel
        icon={Boxes}
        title="Seus silos"
        side={
          <span className="flex items-center gap-3 text-xs">
            <span className="hidden text-muted-foreground sm:inline">cor = temperatura de cada sensor</span>
            <Link to="/dashboard/settings?aba=fazenda" className="flex items-center gap-1 font-semibold text-primary hover:underline">
              <Settings2 className="h-3.5 w-3.5" aria-hidden /> Cadastrar e editar silos
            </Link>
          </span>
        }
        bodyClassName=""
      >
        <Fleet items={items} />
      </Panel>

      <div className="grid gap-3 lg:grid-cols-[1fr_21rem]">
        <Panel
          icon={ListChecks}
          title="O que fazer agora"
          side={pending.length > 0 && <span className="text-xs font-medium text-muted-foreground">{pending.length === 1 ? "1 aviso" : `${pending.length} avisos`}</span>}
          bodyClassName=""
        >
          <ActionList alerts={pending} now={now} />
        </Panel>
        <div className="flex min-w-0 flex-col gap-3">
          <Today />
          <Stock items={items} />
          <OutsideAir now={now} />
        </div>
      </div>

      <section aria-label="Lista de silos" className="space-y-2">
        <FilterBar>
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
              {GRAINS.map((g) => (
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
        </FilterBar>
        {shown.length > 0 ? (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((item) => (
              <SiloCard key={item.silo.id} item={item} now={now} />
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
            Nenhum silo com esses filtros.
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => (setGroup("todos"), setGrain("todos"))}>
              Limpar filtros
            </Button>
          </p>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Temperatura do ponto mais quente de cada silo. Limites por grão em{" "}
        <Link to="/dashboard/settings" className="text-primary hover:underline">
          Configurações
        </Link>
        , a validar com um agrônomo.
      </p>
    </div>
  );
};

export default DashboardHome;
