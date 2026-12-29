/** agenda da fazenda: vistoria, expurgo, manutenção, aeração, amostragem */
import { seedEvents, type CalEvent, type EventKind } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { log } from "./journal";
import { createStore, uid } from "./store";

export const calendarStore = createStore<CalEvent[]>("calendar", seedEvents);

export const useEvents = calendarStore.use;

export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  vistoria: "Vistoria",
  expurgo: "Expurgo",
  manutencao: "Manutenção",
  aeracao: "Aeração",
  amostragem: "Amostragem",
  outro: "Outro",
};

export function addEvent(event: Omit<CalEvent, "id">) {
  const next = { ...event, id: uid() };
  calendarStore.set((list) => [...list, next]);
  log({ siloId: event.siloId, kind: "evento", text: `Agendado: ${event.title}` });
  return next;
}

export function updateEvent(id: string, patch: Partial<CalEvent>) {
  calendarStore.set((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
}

export function removeEvent(id: string) {
  const event = calendarStore.get().find((e) => e.id === id);
  calendarStore.set((list) => list.filter((e) => e.id !== id));
  if (event) log({ siloId: event.siloId, kind: "evento", text: `Cancelado: ${event.title}` });
}

export function toggleDone(id: string, note?: string) {
  const event = calendarStore.get().find((e) => e.id === id);
  if (!event) return;
  const done = !event.done;
  updateEvent(id, { done, note: note ?? event.note });
  log({ siloId: event.siloId, kind: "evento", text: done ? `Feito: ${event.title}${note ? ` (${note})` : ""}` : `Reaberto: ${event.title}` });
}

/** o expurgo que trava um silo nesse dia (do início até o fim da carência) */
export function blockingEvent(events: CalEvent[], siloId: string, day: string) {
  return events.find((e) => e.kind === "expurgo" && e.siloId === siloId && !e.done && e.day <= day && (e.untilDay ?? e.day) >= day);
}

export const eventSiloName = (e: CalEvent) => (e.siloId ? siloName(e.siloId) : "Fazenda toda");
