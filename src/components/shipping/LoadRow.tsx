/**
 * uma carga numa linha: de onde, para quem, quanto, quem leva e o próximo passo. As colunas têm largura fixa,
 * para situação ficar embaixo de situação e botão embaixo de botão, em todos os dias
 */
import { AlertTriangle, ArrowRight, Ban, Pencil, UserRoundCog, Warehouse } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import { driverMenuItems } from "@/components/driver/driverMenu";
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
  onShowRoute?: (load: Load) => void;
  highlighted?: boolean;
}

const LoadRow = ({ load, drivers, contracts, onEdit, onSwapDriver, onDeliver, onShowRoute, highlighted }: Props) => {
  const driver = drivers.find((d) => d.id === load.driverId);
  const next = NEXT_STEP[load.status];
  const done = load.status === "entregue";
  const cancelled = load.status === "cancelada";
  const warning = !done && !cancelled ? loadWarning(load, drivers) : undefined;
  const noDriver = warning === "Sem motorista definido";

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
    <li id={`carga-${load.id}`} className={cn("grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3 py-2 transition-colors sm:grid-cols-[3.25rem_minmax(0,1fr)_6.75rem_auto]", highlighted && "bg-primary/[0.08] ring-2 ring-inset ring-primary", cancelled && "opacity-60")}>
      <span className="flex flex-col justify-center self-stretch border-r-2 border-primary/35 text-xs leading-tight max-sm:row-span-2 max-sm:justify-start max-sm:pt-0.5">
        <span className="font-semibold">{PERIOD_LABEL[load.period]}</span>
        <span className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-muted-foreground">{load.id}</span>
      </span>
      <div className="min-w-0">
        <p className={cn("flex items-center gap-1.5 text-sm font-semibold", cancelled && "line-through")}>
          <span className="truncate">{siloName(load.siloId)}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate">{contractName(contracts, load.contractId)}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
          <span className="whitespace-nowrap font-semibold tabular-nums text-foreground">
            {fmtT(load.ticket ? netTons(load.ticket) : load.plannedT)} t{load.ticket && <span className="font-normal text-muted-foreground"> líquido</span>}
          </span>
          {load.ticket && <span className="whitespace-nowrap tabular-nums">· ticket {load.ticket.number}</span>}
          {driver && (
            <span className="truncate">
              · {driver.name} <span className="whitespace-nowrap">· {vehicleLabel(driver)}</span>
            </span>
          )}
          {noDriver && (
            <Chip tone="amber" icon={AlertTriangle} className="font-medium">
              Sem motorista
            </Chip>
          )}
          {load.note && !done && <span className="truncate">· {load.note}</span>}
        </p>
        {warning && !noDriver && (
          <p className="mt-0.5">
            <Chip tone="amber" icon={AlertTriangle} className="max-w-full whitespace-normal font-medium">
              {warning}
            </Chip>
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 sm:contents">
        <Chip tone={STATUS_TONE[load.status]} className="w-[6.75rem] justify-center py-1">
          {STATUS_LABEL[load.status]}
        </Chip>
        <div className="flex items-center gap-1.5 sm:border-l-2 sm:border-primary/35 sm:pl-3">
          {next && !cancelled ? (
            <Button size="sm" className="h-8 w-[7.25rem] justify-start" onClick={advance}>
              <next.icon /> {next.label}
            </Button>
          ) : (
            <span aria-hidden className="w-[7.25rem] max-sm:hidden" />
          )}
          <MoreMenu
            title={`Carga ${load.id}`}
            items={[
              { label: "Editar carga", icon: Pencil, onSelect: () => onEdit(load) },
              { label: noDriver ? "Definir motorista" : "Trocar motorista", icon: UserRoundCog, onSelect: () => onSwapDriver(load), disabled: done || cancelled },
              { label: "Ver silo", icon: Warehouse, to: `/dashboard/silos/${load.siloId}` },
              "sep",
              ...driverMenuItems({ load, drivers, contracts, onShowRoute }),
              ...(done || cancelled ? [] : (["sep", { label: "Cancelar carga", icon: Ban, onSelect: cancel, danger: true }] as const)),
            ]}
          />
        </div>
      </div>
    </li>
  );
};

export default LoadRow;
