/** "Cargas na estrada": uma linha por carga em viagem ou carregando; clicar centraliza o caminhão no mapa */
import { ArrowRight, Clock, MapPinOff, Truck } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import Pager, { usePager } from "@/components/app/Pager";
import Panel from "@/components/silo/Panel";
import type { Contract, Driver, Load } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { fmtTime } from "@/lib/dates";
import { currentStage, etaFor, eventsFor, lastPosition, STAGE_LABEL, type DriverData } from "@/lib/driverStore";
import { contractName, STATUS_LABEL } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { driverMenuItems } from "./driverMenu";
import { agoText, fmtKm, STAGE_COLOR, STAGE_TONE } from "./links";

interface Props {
  /** só as cargas em viagem ou carregando */
  loads: Load[];
  drivers: Driver[];
  contracts: Contract[];
  data: DriverData;
  now: number;
  focusId?: string;
  onFocus: (loadId: string) => void;
  className?: string;
}

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const RoadPanel = ({ loads, drivers, contracts, data, now, focusId, onFocus, className }: Props) => {
  const pager = usePager(loads, 6, loads.map((l) => l.id).join());
  return (
    <Panel icon={Truck} title="Cargas na estrada" side={<span className="text-xs tabular-nums text-muted-foreground">{loads.length ? `${loads.length} ${loads.length === 1 ? "carga" : "cargas"}` : "nenhuma"}</span>} className={className} bodyClassName="">
      {loads.length === 0 ? (
        <Empty icon={Truck} title="Ninguém na estrada agora" text="O caminhão aparece aqui assim que o motorista abrir o link da carga e marcar a primeira etapa." />
      ) : (
        <ul className="divide-y divide-primary/25">
          {pager.slice.map((load) => {
            const driver = drivers.find((d) => d.id === load.driverId);
            const events = eventsFor(data, load.id);
            const stage = currentStage(load.status, events);
            const lastEvent = events[events.length - 1];
            const pos = lastPosition(load.id, data);
            const eta = etaFor(
              load,
              contracts.find((c) => c.id === load.contractId),
              data.positions,
              now,
            );
            const focused = load.id === focusId;
            const color = stage ? STAGE_COLOR[stage] : "#6b7280";
            return (
              <li key={load.id} className="relative">
                <button
                  type="button"
                  aria-pressed={focused}
                  disabled={!pos}
                  onClick={() => onFocus(load.id)}
                  title={pos ? "Ver no mapa" : "Ainda sem posição no mapa"}
                  className={cn(
                    "flex w-full items-start gap-2.5 py-2.5 pl-3 pr-12 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    pos ? "cursor-pointer hover:bg-primary/[0.04]" : "cursor-default",
                    focused && "bg-primary/[0.06]",
                  )}
                >
                  {focused && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" />}
                  <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: color }}>
                    <Truck className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{driver?.name ?? "Sem motorista"}</span>
                      <Chip tone={stage ? STAGE_TONE[stage] : "slate"}>{stage ? STAGE_LABEL[stage] : STATUS_LABEL[load.status]}</Chip>
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <span className="truncate">{siloName(load.siloId)}</span>
                      <ArrowRight className="h-3 w-3 shrink-0" aria-hidden />
                      <span className="truncate">{contractName(contracts, load.contractId)}</span>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">· {fmtT(load.plannedT)} t</span>
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                      {lastEvent && <span className="whitespace-nowrap text-muted-foreground">etapa às {fmtTime(lastEvent.at)}</span>}
                      {pos ? (
                        <span className="whitespace-nowrap font-medium">posição {agoText(pos.at, now)}</span>
                      ) : (
                        <span className="flex items-center gap-1 whitespace-nowrap text-muted-foreground">
                          <MapPinOff className="h-3 w-3" aria-hidden /> sem posição ainda
                        </span>
                      )}
                      {eta && (
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Clock className="h-3 w-3 text-muted-foreground" aria-hidden />
                          faltam {fmtKm(eta.kmLeft)} km · chega ~{fmtTime(eta.at)}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
                <span className="absolute right-3 top-2.5">
                  <MoreMenu title={`Carga ${load.id}`} className="h-7 w-7" items={driverMenuItems({ load, drivers, contracts, withCall: true })} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="cargas" />
    </Panel>
  );
};

export default RoadPanel;
