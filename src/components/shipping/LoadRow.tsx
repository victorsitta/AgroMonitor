/** uma carga numa linha: de onde, para quem, quanto, quem leva e o próximo passo */
import { AlertTriangle, ArrowRight, Ban, Pencil, UserRoundCog, Warehouse } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import { Button } from "@/components/ui/button";
import type { Contract, Driver, Load } from "@/data/farm";
import { netTons } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { contractName, loadWarning, PERIOD_LABEL, setLoadStatus, STATUS_LABEL } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { fmtT, NEXT_STEP, STATUS_TONE, vehicleLabel } from "./shared";

interface Props {
  load: Load;
  drivers: Driver[];
  contracts: Contract[];
  onEdit: (load: Load) => void;
  onSwapDriver: (load: Load) => void;
  onDeliver: (load: Load) => void;
  highlighted?: boolean;
}

const LoadRow = ({ load, drivers, contracts, onEdit, onSwapDriver, onDeliver, highlighted }: Props) => {
  const driver = drivers.find((d) => d.id === load.driverId);
  const next = NEXT_STEP[load.status];
  const done = load.status === "entregue";
  const cancelled = load.status === "cancelada";
  const warning = !done && !cancelled ? loadWarning(load, drivers) : undefined;

  const advance = () => {
    if (!next) return;
    if (next.status === "entregue") return onDeliver(load);
    setLoadStatus(load.id, next.status);
    toast.success(`Carga ${load.id}: ${STATUS_LABEL[next.status].toLowerCase()}`, { description: `${fmtT(load.plannedT)} t do ${siloName(load.siloId)} para ${contractName(contracts, load.contractId)}` });
  };

  const cancel = () => {
    setLoadStatus(load.id, "cancelada");
    toast(`Carga ${load.id} cancelada`, { description: "O saldo do contrato volta a aparecer como falta marcar." });
  };

  return (
    <li id={`carga-${load.id}`} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 transition-colors", highlighted && "bg-primary/[0.08] ring-2 ring-inset ring-primary", cancelled && "opacity-60")}>
      <span className="w-12 shrink-0 self-stretch border-r-2 border-primary/35 pt-0.5 text-xs text-muted-foreground">{PERIOD_LABEL[load.period]}</span>
      <div className="min-w-0 flex-1 basis-44">
        <p className={cn("flex items-center gap-1 truncate text-sm font-medium", cancelled && "line-through")}>
          <span className="truncate">{siloName(load.siloId)}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{contractName(contracts, load.contractId)}</span>
          <span className="ml-1 shrink-0 text-xs font-normal tabular-nums text-muted-foreground">{load.id}</span>
        </p>
        <p className="truncate text-xs text-muted-foreground">
          <b className="font-semibold tabular-nums text-foreground">{fmtT(load.ticket ? netTons(load.ticket) : load.plannedT)} t</b>
          {load.ticket && <span className="tabular-nums"> líquido · ticket {load.ticket.number}</span>}
          {" · "}
          {driver ? `${driver.name} · ${vehicleLabel(driver)}` : "sem motorista"}
          {load.note && !done && <span> · {load.note}</span>}
        </p>
        {warning && (
          <p className="flex items-center gap-1 text-xs font-medium text-[#6b4a00]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {warning}
          </p>
        )}
      </div>
      <Chip tone={STATUS_TONE[load.status]}>{STATUS_LABEL[load.status]}</Chip>
      <div className="flex items-center gap-1.5 border-l-2 border-primary/35 pl-2">
        {next && !cancelled && (
          <Button size="sm" className="h-8" onClick={advance}>
            {next.label}
          </Button>
        )}
        <MoreMenu
          title={`Carga ${load.id}`}
          items={[
            { label: "Editar", icon: Pencil, onSelect: () => onEdit(load) },
            { label: "Trocar motorista", icon: UserRoundCog, onSelect: () => onSwapDriver(load), disabled: done || cancelled },
            { label: "Ver silo", icon: Warehouse, to: `/dashboard/silos/${load.siloId}` },
            ...(done || cancelled ? [] : (["sep", { label: "Cancelar carga", icon: Ban, onSelect: cancel, danger: true }] as const)),
          ]}
        />
      </div>
    </li>
  );
};

export default LoadRow;
