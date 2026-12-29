/**
 * Expedição: o que sai hoje, com quem, e quem leva mais até o prazo.
 * Contratos dizem o que falta; cargas dizem quando sai; motoristas dizem quem leva.
 */
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, CalendarDays, Download, FileText, List, Plus, Scale, Truck, UserRound, Users } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Stat from "@/components/app/Stat";
import ViewSwitch from "@/components/app/ViewSwitch";
import ContractDialog from "@/components/shipping/ContractDialog";
import ContractsPanel from "@/components/shipping/ContractsPanel";
import DriverDialog from "@/components/shipping/DriverDialog";
import DriversPanel from "@/components/shipping/DriversPanel";
import LoadDialog, { type LoadPreset } from "@/components/shipping/LoadDialog";
import LoadsByDay from "@/components/shipping/LoadsByDay";
import LoadsTable from "@/components/shipping/LoadsTable";
import { fmtT, plural, SILO_ITEMS } from "@/components/shipping/shared";
import SwapDriverDialog from "@/components/shipping/SwapDriverDialog";
import TicketDialog from "@/components/shipping/TicketDialog";
import { BarSpacer, FilterBar, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Contract, Driver, Load } from "@/data/farm";
import { netTons } from "@/data/farm";
import { findSilo, siloName } from "@/data/siloData";
import { useEvents } from "@/lib/calendarStore";
import { downloadCsv } from "@/lib/csv";
import { addDays, fmtDay, todayKey } from "@/lib/dates";
import { contractName, contractProgress, driverName, PERIOD_LABEL, STATUS_LABEL, suggestDrivers, useLogistics } from "@/lib/logisticsStore";
import { usePageTitle } from "@/lib/usePageTitle";

type View = "dia" | "lista";
type Period = "hoje" | "amanha" | "7" | "todas";
const PERIODS: { value: Period; label: string }[] = [
  { value: "hoje", label: "Hoje" },
  { value: "amanha", label: "Amanhã" },
  { value: "7", label: "7 dias" },
  { value: "todas", label: "Todas" },
];

const ShippingPage = () => {
  usePageTitle("Expedição");
  const { drivers, contracts, loads } = useLogistics();
  const events = useEvents();
  const [params, setParams] = useSearchParams();
  const today = todayKey();

  const linked = params.get("carga") ?? undefined;
  const linkedLoad = linked ? loads.find((l) => l.id === linked) : undefined;
  const [view, setView] = useState<View>(linkedLoad && linkedLoad.day < today ? "lista" : "dia");
  const [period, setPeriod] = useState<Period>(linkedLoad ? "todas" : "7");
  const [siloId, setSiloId] = useState("todos");
  const [driverId, setDriverId] = useState("todos");
  const [highlight, setHighlight] = useState<string | undefined>(linked);

  const [loadDialog, setLoadDialog] = useState<{ open: boolean; load?: Load; preset?: LoadPreset }>(() => {
    const silo = params.get("silo") ?? undefined;
    return params.get("novo") ? { open: true, preset: { siloId: silo && findSilo(silo) ? silo : undefined } } : { open: false };
  });
  const [driverDialog, setDriverDialog] = useState<{ open: boolean; driver?: Driver }>({ open: false });
  const [contractDialog, setContractDialog] = useState<{ open: boolean; contract?: Contract }>({ open: false });
  const [delivering, setDelivering] = useState<Load | undefined>();
  const [swapping, setSwapping] = useState<Load | undefined>();

  // deep links (`?novo=1&silo=`, `?carga=`): já foram lidos no estado inicial; limpa o endereço.
  // Com `?carga=`, rola até a carga e destaca por alguns segundos.
  useEffect(() => {
    if (params.toString()) setParams({}, { replace: true });
    if (!linked) return;
    const t = window.setTimeout(() => document.getElementById(`carga-${linked}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
    const off = window.setTimeout(() => setHighlight(undefined), 6000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(off);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progress = useMemo(() => contracts.map((c) => contractProgress(c, loads, today)), [contracts, loads, today]);
  const todaySuggestions = useMemo(() => suggestDrivers(today, loads, drivers, today), [today, loads, drivers]);

  const todayLoads = loads.filter((l) => l.day === today && l.status !== "cancelada");
  const onRoad = loads.filter((l) => l.status === "saiu").length;
  const remainingT = progress.reduce((s, p) => s + p.remainingT, 0);
  const freeDrivers = todaySuggestions.filter((s) => s.available).length;
  const nextDeadline = progress.filter((p) => p.remainingT > 0).sort((a, b) => a.daysLeft - b.daysLeft)[0];

  const inPeriod = (l: Load) => period === "todas" || (period === "hoje" ? l.day === today : period === "amanha" ? l.day === addDays(today, 1) : l.day >= today && l.day <= addDays(today, 6));
  const filtered = loads.filter((l) => inPeriod(l) && (siloId === "todos" || l.siloId === siloId) && (driverId === "todos" || (driverId === "sem" ? !l.driverId : l.driverId === driverId)));
  const outsideWeek = filtered.filter((l) => l.day < today || l.day > addDays(today, 6)).length;

  const openNew = (preset?: LoadPreset) => setLoadDialog({ open: true, preset });
  const openEdit = (load: Load) => setLoadDialog({ open: true, load });

  const exportCsv = () =>
    downloadCsv(
      `cargas-${today}`,
      ["Carga", "Dia", "Período", "Silo", "Grão", "Destino", "Planejado (t)", "Líquido (t)", "Motorista", "Veículo", "Placa", "Situação", "Ticket", "Umidade (%)", "Impureza (%)", "Observação"],
      [...loads]
        .sort((a, b) => a.day.localeCompare(b.day))
        .map((l) => {
          const d = drivers.find((x) => x.id === l.driverId);
          return [l.id, fmtDay(l.day), PERIOD_LABEL[l.period], siloName(l.siloId), findSilo(l.siloId)?.grain, contractName(contracts, l.contractId), l.plannedT, l.ticket ? netTons(l.ticket) : undefined, driverName(drivers, l.driverId), d?.vehicle.type, d?.vehicle.plate, STATUS_LABEL[l.status], l.ticket?.number, l.ticket?.moisture, l.ticket?.impurity, l.note];
        }),
    );

  return (
    <div className="space-y-3">
      <PageHeader
        title="Expedição"
        description={`${plural(todayLoads.length, "carga", "cargas")} hoje · ${fmtT(remainingT)} t ainda a carregar nos contratos`}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => openNew()}>
              <Plus /> Nova carga
            </Button>
            <Button size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`} onClick={() => setDriverDialog({ open: true })}>
              <UserRound /> Novo motorista
            </Button>
            <MoreMenu
              items={[
                { label: "Novo contrato", icon: FileText, onSelect: () => setContractDialog({ open: true }) },
                "sep",
                { label: "Baixar planilha de cargas", icon: Download, onSelect: exportCsv },
              ]}
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <Stat icon={Truck} label="Cargas hoje" value={todayLoads.length} hint={todayLoads.length ? `${fmtT(todayLoads.reduce((s, l) => s + l.plannedT, 0))} t marcadas` : "nenhuma marcada"} />
        <Stat icon={CalendarClock} label="Em viagem agora" value={onRoad} hint={onRoad ? "aguardando ticket da balança" : "ninguém na estrada"} />
        <Stat icon={Scale} label="A carregar" value={fmtT(remainingT)} unit="t" hint={`em ${plural(progress.filter((p) => p.remainingT > 0).length, "contrato aberto", "contratos abertos")}`} />
        <Stat icon={Users} label="Motoristas livres hoje" value={`${freeDrivers} de ${drivers.length}`} hint={freeDrivers ? `${fmtT(todaySuggestions.reduce((s, x) => s + x.tonsPossible, 0))} t possíveis` : "ninguém disponível"} />
        <Stat
          icon={CalendarDays}
          label="Próximo prazo"
          value={nextDeadline ? (nextDeadline.daysLeft < 0 ? `venceu há ${-nextDeadline.daysLeft} d` : nextDeadline.daysLeft === 0 ? "hoje" : `${nextDeadline.daysLeft} dias`) : "—"}
          hint={nextDeadline ? `${nextDeadline.contract.buyer} · falta ${fmtT(nextDeadline.remainingT)} t` : "nenhum contrato aberto"}
          color={nextDeadline && nextDeadline.unscheduledT > 0 && nextDeadline.daysLeft < 7 ? (nextDeadline.daysLeft < 0 ? "#dc3c3d" : "#fbb315") : undefined}
          className="max-md:col-span-2"
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1fr_22rem]">
        <section aria-label="Cargas" className="min-w-0 space-y-3">
          <FilterBar>
            <Segmented<Period> label="Período" value={period} onChange={setPeriod} options={PERIODS} />
            <Select value={siloId} onValueChange={setSiloId}>
              <SelectTrigger aria-label="Silo" className="h-8 w-full text-xs sm:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                <SelectItem value="todos">Todos os silos</SelectItem>
                {SILO_ITEMS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={driverId} onValueChange={setDriverId}>
              <SelectTrigger aria-label="Motorista" className="h-8 w-full text-xs sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                <SelectItem value="todos">Todos os motoristas</SelectItem>
                <SelectItem value="sem">Sem motorista</SelectItem>
                {drivers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <BarSpacer />
            <ViewSwitch<View> label="Visualização" value={view} onChange={setView} options={[{ value: "dia", label: "Por dia", icon: CalendarDays }, { value: "lista", label: "Lista", icon: List }]} />
          </FilterBar>
          {view === "dia" ? (
            <LoadsByDay loads={filtered} outside={outsideWeek} drivers={drivers} contracts={contracts} highlightId={highlight} onEdit={openEdit} onSwapDriver={setSwapping} onDeliver={setDelivering} onNew={() => openNew()} onShowList={() => setView("lista")} />
          ) : (
            <LoadsTable loads={filtered} drivers={drivers} contracts={contracts} highlightId={highlight} onEdit={openEdit} />
          )}
        </section>
        <ContractsPanel contracts={contracts} loads={loads} onPlan={(c) => openNew({ contractId: c.id })} onEdit={(c) => setContractDialog({ open: true, contract: c })} onNew={() => setContractDialog({ open: true })} />
      </div>

      <DriversPanel drivers={drivers} today={todaySuggestions} onEdit={(d) => setDriverDialog({ open: true, driver: d })} onNew={() => setDriverDialog({ open: true })} />

      <p className="text-xs text-muted-foreground">Cargas, contratos e motoristas de exemplo. Marcar "Entregue" com o ticket baixa o estoque do silo.</p>

      <LoadDialog open={loadDialog.open} onOpenChange={(open) => setLoadDialog((s) => ({ ...s, open }))} load={loadDialog.load} preset={loadDialog.preset} drivers={drivers} contracts={contracts} loads={loads} events={events} />
      <DriverDialog open={driverDialog.open} onOpenChange={(open) => setDriverDialog((s) => ({ ...s, open }))} driver={driverDialog.driver} />
      <ContractDialog open={contractDialog.open} onOpenChange={(open) => setContractDialog((s) => ({ ...s, open }))} contract={contractDialog.contract} />
      <TicketDialog load={delivering} contracts={contracts} onClose={() => setDelivering(undefined)} />
      <SwapDriverDialog load={swapping} drivers={drivers} loads={loads} onClose={() => setSwapping(undefined)} />
    </div>
  );
};

export default ShippingPage;
