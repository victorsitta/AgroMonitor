/**
 * Estoque: quanto tem em cada silo e de cada grão, o que entrou e saiu na safra
 * e o caderno de movimentos. Registrar um movimento ajusta o nível do silo.
 */
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, FileText, Plus, Truck, Warehouse } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import { BarSpacer, FilterBar, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import GrainBars from "@/components/stock/GrainBars";
import MovementDialog from "@/components/stock/MovementDialog";
import MovementsTable from "@/components/stock/MovementsTable";
import SiloStockTable from "@/components/stock/SiloStockTable";
import StockStats from "@/components/stock/StockStats";
import { movementRows, PERIOD_LABEL, periodStart, tons, TYPE_FILTER_LABEL, type Period, type TypeFilter } from "@/components/stock/stockUtils";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv } from "@/lib/csv";
import { todayKey } from "@/lib/dates";
import { useSiloItems } from "@/lib/siloStore";
import { SILO_OPTIONS, stockBySilo, useStock } from "@/lib/stockStore";
import { usePageTitle } from "@/lib/usePageTitle";

const TYPES = Object.keys(TYPE_FILTER_LABEL) as TypeFilter[];
const PERIODS = Object.keys(PERIOD_LABEL) as Period[];

const StockPage = () => {
  usePageTitle("Estoque");
  const [now] = useState(() => Date.now());
  const [params, setParams] = useSearchParams();
  const items = useSiloItems(now);
  const { lots, movements } = useStock();
  const rows = useMemo(() => stockBySilo(items, movements), [items, movements]);

  const [type, setType] = useState<TypeFilter>("todos");
  const [siloFilter, setSiloFilter] = useState("todos");
  const [period, setPeriod] = useState<Period>("90");

  // o diálogo abre pela URL (?novo=1&silo=) ou pelos botões da tela
  const [dialog, setDialog] = useState<{ open: boolean; siloId?: string }>(() => ({ open: params.get("novo") === "1", siloId: params.get("silo") ?? undefined }));
  const openDialog = (siloId?: string) => setDialog({ open: true, siloId });
  const closeDialog = () => {
    setDialog((d) => ({ ...d, open: false }));
    if (params.has("novo") || params.has("silo")) setParams({}, { replace: true });
  };

  const inScope = useMemo(() => movements.filter((m) => m.at >= periodStart(period, now) && (siloFilter === "todos" || m.siloId === siloFilter)), [movements, period, siloFilter, now]);
  const counts = useMemo(() => Object.fromEntries(TYPES.map((t) => [t, t === "todos" ? inScope.length : inScope.filter((m) => m.type === t).length])) as Record<TypeFilter, number>, [inScope]);
  const shown = type === "todos" ? inScope : inScope.filter((m) => m.type === type);

  const stored = rows.reduce((s, r) => s + r.tons, 0);
  const capacity = rows.reduce((s, r) => s + r.item.silo.capacityT, 0);

  const download = () => {
    const { header, rows: lines } = movementRows(shown);
    downloadCsv(`movimentos-${todayKey()}`, header, lines);
  };

  /** "Ver movimentos do silo": filtra o caderno e rola até ele */
  const showMovements = (siloId: string) => {
    setSiloFilter(siloId);
    setType("todos");
    window.setTimeout(() => document.getElementById("movimentos")?.scrollIntoView({ block: "start", behavior: "smooth" }), 50);
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Estoque"
        description={`${tons(stored)} t armazenadas em ${rows.length} ${rows.length === 1 ? "silo" : "silos"} · ${tons(capacity)} t de capacidade`}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => openDialog()}>
              <Plus className="h-4 w-4" aria-hidden /> Registrar movimento
            </Button>
            <Button variant="outline" size="sm" className={`h-8 ${SOFT_HOVER}`} onClick={download}>
              <Download className="h-4 w-4" aria-hidden /> Baixar planilha
            </Button>
            <MoreMenu
              items={[
                { label: "Ver os silos", icon: Warehouse, to: "/dashboard" },
                { label: "Ir para a expedição", icon: Truck, to: "/dashboard/shipping" },
                "sep",
                { label: "Ver relatório", icon: FileText, to: "/dashboard/reports" },
              ]}
            />
          </>
        }
      />

      <StockStats rows={rows} />

      <GrainBars items={items} />

      <SiloStockTable rows={rows} lots={lots} now={now} onRegister={openDialog} onShowMovements={showMovements} />

      <FilterBar>
        <Segmented<TypeFilter>
          label="Tipo de movimento"
          value={type}
          onChange={setType}
          options={TYPES.map((t) => ({
            value: t,
            label: (
              <>
                {TYPE_FILTER_LABEL[t]} <span className="tabular-nums opacity-70">{counts[t]}</span>
              </>
            ),
          }))}
        />
        <BarSpacer />
        <Select value={siloFilter} onValueChange={setSiloFilter}>
          <SelectTrigger aria-label="Silo" className="h-8 flex-1 text-xs sm:w-44 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            <SelectItem value="todos">Todos os silos</SelectItem>
            {SILO_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <SelectTrigger aria-label="Período" className="h-8 flex-1 text-xs sm:w-40 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            {PERIODS.map((p) => (
              <SelectItem key={p} value={p}>
                {PERIOD_LABEL[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      <MovementsTable movements={shown} total={movements.length} onRegister={() => openDialog(siloFilter === "todos" ? undefined : siloFilter)} />

      <p className="text-xs text-muted-foreground">O estoque vem do nível informado de cada silo; a quebra é a diferença entre o que entrou e o que o nível mostra. Lotes e movimentos de exemplo.</p>

      <MovementDialog open={dialog.open} onOpenChange={(open) => (open ? openDialog(dialog.siloId) : closeDialog())} items={items} siloId={dialog.siloId} />
    </div>
  );
};

export default StockPage;
