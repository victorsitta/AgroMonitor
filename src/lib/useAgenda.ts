/** a agenda junta os eventos marcados com as cargas da expedição, por dia */
import { useMemo } from "react";
import type { CalEvent, EventKind, Load } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { useEvents } from "./calendarStore";
import { contractName, isOpen, useLogistics } from "./logisticsStore";

export type AgendaKind = EventKind | "carga";

export interface AgendaItem {
  id: string;
  day: string;
  time?: string;
  kind: AgendaKind;
  title: string;
  siloId?: string;
  siloLabel: string;
  done: boolean;
  /** até quando dura (carência do expurgo) */
  untilDay?: string;
  event?: CalEvent;
  load?: Load;
}

export const AGENDA_KIND_LABEL: Record<AgendaKind, string> = {
  carga: "Carga",
  vistoria: "Vistoria",
  expurgo: "Expurgo",
  manutencao: "Manutenção",
  aeracao: "Aeração",
  amostragem: "Amostragem",
  outro: "Outro",
};

export function useAgenda(): AgendaItem[] {
  const events = useEvents();
  const { loads, contracts } = useLogistics();
  return useMemo(() => {
    const fromEvents = events.map(
      (e): AgendaItem => ({ id: e.id, day: e.day, time: e.time, kind: e.kind, title: e.title, siloId: e.siloId, siloLabel: e.siloId ? siloName(e.siloId) : "Fazenda toda", done: Boolean(e.done), untilDay: e.untilDay, event: e }),
    );
    const fromLoads = loads
      .filter((l) => l.status !== "cancelada")
      .map(
        (l): AgendaItem => ({
          id: l.id,
          day: l.day,
          time: l.period === "manha" ? "manhã" : "tarde",
          kind: "carga",
          title: `${l.plannedT} t para ${contractName(contracts, l.contractId)}`,
          siloId: l.siloId,
          siloLabel: siloName(l.siloId),
          done: !isOpen(l),
          load: l,
        }),
      );
    return [...fromEvents, ...fromLoads].sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? "").localeCompare(b.time ?? ""));
  }, [events, loads, contracts]);
}
