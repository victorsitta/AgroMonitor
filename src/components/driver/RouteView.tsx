/**
 * Visualização "Rota" da Expedição: o mapa com cada caminhão e, ao lado, as cargas na estrada.
 * Atualiza sozinho: o store avisa a cada posição/etapa e um relógio de 10 s refaz o "há X s".
 */
import { Suspense, useEffect, useState } from "react";
import { Loader2, Map as MapIcon } from "lucide-react";
import Panel from "@/components/silo/Panel";
import type { Contract, Driver, Load } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { isLive } from "@/lib/backend/supabase";
import { fmtTime } from "@/lib/dates";
import { currentStage, etaFor, eventsFor, farmCoords, onRoad, positionsFor, STAGE_LABEL, useDriverData } from "@/lib/driverStore";
import { lazyRetry } from "@/lib/lazyRetry";
import { useSettings } from "@/lib/settingsStore";
import { agoText, DEST_COLOR, FARM_COLOR, fmtKm, STAGE_COLOR } from "./links";
import RoadPanel from "./RoadPanel";
import type { MapPoint, TruckMark } from "./RouteMap";

const RouteMap = lazyRetry(() => import("./RouteMap"));

interface Props {
  loads: Load[];
  drivers: Driver[];
  contracts: Contract[];
  focusId?: string;
  onFocus: (loadId: string) => void;
}

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** relógio de 10 s: "atualizado há X s" e "última posição há X" andam sozinhos */
function useTenSecondTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const LegendDot = ({ color, children }: { color: string; children: string }) => (
  <span className="flex items-center gap-1.5 whitespace-nowrap">
    <span aria-hidden className="h-2.5 w-2.5 rounded-full border border-white shadow-sm" style={{ backgroundColor: color }} />
    {children}
  </span>
);

const RouteView = ({ loads, drivers, contracts, focusId, onFocus }: Props) => {
  const data = useDriverData();
  const settings = useSettings();
  const tick = useTenSecondTick();
  const [updatedAt, setUpdatedAt] = useState(() => Date.now());
  // o store mudou (posição ou etapa nova): marca a hora
  useEffect(() => setUpdatedAt(Date.now()), [data]);
  const now = Math.max(tick, updatedAt);

  const road = onRoad(loads);
  const coords = farmCoords();
  const farm: MapPoint = { id: "farm", lat: coords.lat, lon: coords.lon, name: settings.farm.name };
  const destinations: MapPoint[] = contracts
    .filter((c) => c.lat !== undefined && c.lon !== undefined && road.some((l) => l.contractId === c.id))
    .map((c) => ({ id: c.id, lat: c.lat!, lon: c.lon!, name: `${c.buyer}${c.place ? ` · ${c.place}` : ""}` }));

  const trucks: TruckMark[] = road.flatMap((load) => {
    const positions = positionsFor(data, load.id);
    const last = positions[positions.length - 1];
    if (!last) return [];
    const driver = drivers.find((d) => d.id === load.driverId);
    const contract = contracts.find((c) => c.id === load.contractId);
    const stage = currentStage(load.status, eventsFor(data, load.id));
    const eta = etaFor(load, contract, data.positions, now);
    return [
      {
        loadId: load.id,
        lat: last.lat,
        lon: last.lon,
        color: stage ? STAGE_COLOR[stage] : "#6b7280",
        path: positions.map((p): [number, number] => [p.lat, p.lon]),
        popup: (
          <div className="space-y-0.5 text-xs">
            <b className="text-sm">{driver?.name ?? "Sem motorista"}</b>
            <div>
              Carga {load.id} · {fmtT(load.plannedT)} t · {siloName(load.siloId)} → {contract?.buyer ?? "destino"}
            </div>
            <div>{stage ? STAGE_LABEL[stage] : "Planejada"}</div>
            <div>Última posição {agoText(last.at, now)}</div>
            {eta && (
              <div>
                Faltam {fmtKm(eta.kmLeft)} km · chega ~{fmtTime(eta.at)}
              </div>
            )}
          </div>
        ),
      },
    ];
  });

  const waiting = trucks.length === 0 && road.length > 0;

  return (
    <div className="grid gap-3 xl:grid-cols-[1fr_22rem]">
      <Panel
        icon={MapIcon}
        title="Onde está cada carga"
        side={
          <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground" aria-live="polite">
            atualizado {agoText(updatedAt, now)}
          </span>
        }
        bodyClassName="p-3"
      >
        <div className="relative isolate z-0 h-[260px] w-full overflow-hidden rounded-lg border border-primary/40 bg-muted sm:h-[340px] lg:h-[440px]">
          <Suspense
            fallback={
              <div className="grid h-full place-items-center text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando o mapa…
                </span>
              </div>
            }
          >
            <RouteMap farm={farm} destinations={destinations} trucks={trucks} focusId={focusId} className="z-0 h-full w-full" />
          </Suspense>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <LegendDot color={FARM_COLOR}>Fazenda</LegendDot>
          <LegendDot color={DEST_COLOR}>Destino</LegendDot>
          <LegendDot color={STAGE_COLOR.na_estrada}>Caminhão em viagem</LegendDot>
          <LegendDot color={STAGE_COLOR.carregando}>Caminhão carregando</LegendDot>
          <span className="ml-auto max-sm:hidden">{isLive() ? "Ao vivo pelo link do motorista" : "Modo exemplo"}</span>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {isLive()
            ? "O mapa anda conforme o motorista marca as etapas e compartilha a posição pelo link da carga."
            : "Funciona neste navegador: abra o link de uma carga aqui mesmo para ver o caminhão andar."}
          {waiting && " Nenhum motorista mandou posição ainda."}
        </p>
      </Panel>
      <RoadPanel loads={road} drivers={drivers} contracts={contracts} data={data} now={now} focusId={focusId} onFocus={onFocus} className="xl:self-start" />
    </div>
  );
};

export default RouteView;
