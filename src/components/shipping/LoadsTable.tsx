/** todas as cargas numa tabela, da mais recente para a mais antiga; clicar abre para editar */
import { useMemo } from "react";
import { AlertTriangle, ChevronRight, Pencil, Truck, Warehouse } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import { driverMenuItems } from "@/components/driver/driverMenu";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import type { Contract, Driver, Load } from "@/data/farm";
import { netTons } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { relativeDay } from "@/lib/dates";
import { contractName, driverName, loadWarning, PERIOD_LABEL, STATUS_LABEL } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { AMBER_TEXT, byDayDesc, fmtT, STATUS_TONE, vehicleLabel } from "./shared";

interface Props {
  loads: Load[];
  drivers: Driver[];
  contracts: Contract[];
  highlightId?: string;
  onEdit: (load: Load) => void;
  onShowRoute?: (load: Load) => void;
}

/** colunas separadas por linha fina, linhas por linha mais forte */
export const GRID_TABLE = "[&_td]:border-r [&_td]:border-primary/15 [&_td:last-child]:border-r-0 [&_th]:border-r [&_th]:border-primary/15 [&_th:last-child]:border-r-0 [&_tbody_tr]:border-primary/25";

const LoadsTable = ({ loads, drivers, contracts, highlightId, onEdit, onShowRoute }: Props) => {
  const rows = useMemo(() => [...loads].sort(byDayDesc), [loads]);
  const pager = usePager(rows, 10, `${rows.length}:${rows[0]?.id ?? ""}`);
  if (loads.length === 0) return <Empty icon={Truck} title="Nenhuma carga com esses filtros" text="Mude o período, o silo ou o motorista." className="rounded-lg border border-primary/40 bg-card" />;
  return (
    <div className="overflow-hidden rounded-lg border border-primary/40 bg-card">
      <DataTable className={GRID_TABLE}>
        <THead>
          <tr>
            <Th>Dia</Th>
            <Th>Silo</Th>
            <Th>Destino</Th>
            <Th right>Toneladas</Th>
            <Th>Motorista</Th>
            <Th>Situação</Th>
            <Th className="max-lg:hidden">Ticket</Th>
            <Th right>
              <span className="sr-only">Ações</span>
            </Th>
          </tr>
        </THead>
        <tbody>
          {pager.slice.map((l) => {
            const driver = drivers.find((d) => d.id === l.driverId);
            const warning = l.status !== "cancelada" && l.status !== "entregue" ? loadWarning(l, drivers) : undefined;
            return (
              <Tr key={l.id} onClick={() => onEdit(l)} selected={l.id === highlightId} className={cn("group", l.status === "cancelada" && "text-muted-foreground")}>
                <Td className="whitespace-nowrap">
                  <span id={`carga-${l.id}`} className="block font-medium leading-tight tabular-nums">
                    {relativeDay(l.day)}
                  </span>
                  <span className="block text-xs leading-tight text-muted-foreground">{PERIOD_LABEL[l.period]}</span>
                </Td>
                <Td className="whitespace-nowrap">{siloName(l.siloId)}</Td>
                <Td className="max-w-[14rem]">
                  <span className="block truncate font-medium leading-tight">{contractName(contracts, l.contractId)}</span>
                  <span className="block text-xs leading-tight tabular-nums text-muted-foreground">{l.id}</span>
                </Td>
                <Td num className="whitespace-nowrap font-semibold">
                  {fmtT(l.ticket ? netTons(l.ticket) : l.plannedT)} <span className="text-xs font-normal text-muted-foreground">t{l.ticket && " líq."}</span>
                </Td>
                <Td className="whitespace-nowrap">
                  <span className={cn("flex items-center gap-1 leading-tight", !driver && "text-muted-foreground")}>
                    {warning && <AlertTriangle className={cn("h-3.5 w-3.5 shrink-0", AMBER_TEXT)} aria-label={warning} />}
                    {driverName(drivers, l.driverId)}
                  </span>
                  {driver && <span className="block text-xs leading-tight text-muted-foreground">{vehicleLabel(driver)}</span>}
                </Td>
                <Td>
                  <Chip tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Chip>
                </Td>
                <Td className="whitespace-nowrap tabular-nums text-xs text-muted-foreground max-lg:hidden">{l.ticket ? l.ticket.number : "—"}</Td>
                <Td right className="w-16">
                  <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="inline-flex items-center gap-1">
                    <MoreMenu
                      title={`Carga ${l.id}`}
                      items={[{ label: "Editar carga", icon: Pencil, onSelect: () => onEdit(l) }, { label: "Ver silo", icon: Warehouse, to: `/dashboard/silos/${l.siloId}` }, "sep", ...driverMenuItems({ load: l, drivers, contracts, onShowRoute })]}
                    />
                    <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-colors group-hover:text-primary" aria-hidden />
                  </span>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </DataTable>
      <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="cargas" />
    </div>
  );
};

export default LoadsTable;
