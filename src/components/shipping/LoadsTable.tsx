/** todas as cargas numa tabela, da mais recente para a mais antiga; clicar abre para editar */
import { AlertTriangle, Truck } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import type { Contract, Driver, Load } from "@/data/farm";
import { netTons } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { relativeDay } from "@/lib/dates";
import { contractName, driverName, loadWarning, PERIOD_LABEL, STATUS_LABEL } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { byDayDesc, fmtT, STATUS_TONE, vehicleLabel } from "./shared";

interface Props {
  loads: Load[];
  drivers: Driver[];
  contracts: Contract[];
  highlightId?: string;
  onEdit: (load: Load) => void;
}

/** colunas separadas por linha fina, linhas por linha mais forte */
export const GRID_TABLE = "[&_td]:border-r [&_td]:border-primary/15 [&_td:last-child]:border-r-0 [&_th]:border-r [&_th]:border-primary/15 [&_th:last-child]:border-r-0 [&_tbody_tr]:border-primary/25";

const LoadsTable = ({ loads, drivers, contracts, highlightId, onEdit }: Props) => {
  if (loads.length === 0) return <Empty icon={Truck} title="Nenhuma carga com esses filtros" text="Mude o período ou o silo." className="rounded-lg border border-primary/40 bg-card" />;
  const rows = [...loads].sort(byDayDesc);
  return (
    <div className="overflow-hidden rounded-lg border border-primary/40 bg-card">
      <DataTable className={GRID_TABLE}>
        <THead>
          <tr>
            <Th>Dia</Th>
            <Th>Período</Th>
            <Th>Silo</Th>
            <Th>Destino</Th>
            <Th right>Toneladas</Th>
            <Th>Motorista</Th>
            <Th>Veículo</Th>
            <Th>Situação</Th>
            <Th>Ticket</Th>
          </tr>
        </THead>
        <tbody>
          {rows.map((l) => {
            const driver = drivers.find((d) => d.id === l.driverId);
            const warning = l.status !== "cancelada" && l.status !== "entregue" ? loadWarning(l, drivers) : undefined;
            return (
              <Tr key={l.id} onClick={() => onEdit(l)} selected={l.id === highlightId} className={cn(l.status === "cancelada" && "text-muted-foreground")}>
                <Td className="whitespace-nowrap tabular-nums">
                  <span id={`carga-${l.id}`}>{relativeDay(l.day)}</span>
                </Td>
                <Td>{PERIOD_LABEL[l.period]}</Td>
                <Td className="whitespace-nowrap">{siloName(l.siloId)}</Td>
                <Td className="max-w-[14rem] truncate">{contractName(contracts, l.contractId)}</Td>
                <Td num className="whitespace-nowrap font-semibold">
                  {fmtT(l.ticket ? netTons(l.ticket) : l.plannedT)} t{l.ticket && <span className="font-normal text-muted-foreground"> líq.</span>}
                </Td>
                <Td className="whitespace-nowrap">
                  <span className="flex items-center gap-1">
                    {warning && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#6b4a00]" aria-label={warning} />}
                    {driverName(drivers, l.driverId)}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-xs text-muted-foreground">{driver ? vehicleLabel(driver) : "—"}</Td>
                <Td>
                  <Chip tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Chip>
                </Td>
                <Td className="whitespace-nowrap tabular-nums text-xs text-muted-foreground">{l.ticket ? l.ticket.number : "—"}</Td>
              </Tr>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
};

export default LoadsTable;
