/** um bloco por dia, de hoje até daqui a 6 dias: só os dias que têm carga (e hoje sempre) */
import { List, Plus, Truck } from "lucide-react";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Contract, Driver, Load } from "@/data/farm";
import { addDays, fmtDayShort, relativeDay, todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import LoadRow from "./LoadRow";
import { byDayAsc, fmtT, plural } from "./shared";

interface Props {
  loads: Load[];
  /** quantas ficaram fora da janela de 7 dias (depois dos filtros) */
  outside: number;
  drivers: Driver[];
  contracts: Contract[];
  highlightId?: string;
  onEdit: (load: Load) => void;
  onSwapDriver: (load: Load) => void;
  onDeliver: (load: Load) => void;
  onShowRoute?: (load: Load) => void;
  onNew: () => void;
  onShowList: () => void;
}

const LoadsByDay = ({ loads, outside, drivers, contracts, highlightId, onEdit, onSwapDriver, onDeliver, onShowRoute, onNew, onShowList }: Props) => {
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const groups = days.map((day) => ({ day, loads: loads.filter((l) => l.day === day).sort(byDayAsc) })).filter((g) => g.day === today || g.loads.length > 0);
  return (
    <div className="space-y-3">
      {groups.map(({ day, loads: dayLoads }) => {
        const active = dayLoads.filter((l) => l.status !== "cancelada");
        const total = active.reduce((s, l) => s + l.plannedT, 0);
        const noDriver = active.filter((l) => !l.driverId && l.status !== "entregue").length;
        return (
          <Panel
            key={day}
            icon={Truck}
            title={
              <>
                {relativeDay(day)}
                {relativeDay(day) !== fmtDayShort(day) && <span className="font-normal text-muted-foreground"> · {fmtDayShort(day)}</span>}
              </>
            }
            side={
              <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                {active.length ? `${plural(active.length, "carga", "cargas")} · ${fmtT(total)} t` : "sem carga"}
                {noDriver > 0 && <span className="max-sm:hidden"> · {noDriver} sem motorista</span>}
              </span>
            }
            className="border-primary/40"
            bodyClassName=""
          >
            {dayLoads.length === 0 ? (
              <Empty
                icon={Truck}
                title="Nenhuma carga hoje"
                text="Aproveite para marcar o que sai nos próximos dias."
                action={
                  <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>
                    <Plus /> Nova carga
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-primary/25">
                {dayLoads.map((l) => (
                  <LoadRow key={l.id} load={l} drivers={drivers} contracts={contracts} onEdit={onEdit} onSwapDriver={onSwapDriver} onDeliver={onDeliver} onShowRoute={onShowRoute} highlighted={l.id === highlightId} />
                ))}
              </ul>
            )}
          </Panel>
        );
      })}
      {outside > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-primary/40 bg-card px-3 py-2 text-xs text-muted-foreground">
          {plural(outside, "carga fora destes 7 dias", "cargas fora destes 7 dias")}.
          <Button variant="link" size="sm" className="h-auto gap-1 p-0 text-xs" onClick={onShowList}>
            <List className="!size-3.5" /> Ver na lista
          </Button>
        </p>
      )}
    </div>
  );
};

export default LoadsByDay;
