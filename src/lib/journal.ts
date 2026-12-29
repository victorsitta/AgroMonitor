/** o diário: tudo o que aconteceu, em ordem, por silo ou na fazenda toda */
import { seedJournal, type JournalEntry, type JournalKind } from "@/data/farm";
import { createStore, uid } from "./store";

export const journalStore = createStore<JournalEntry[]>("journal", seedJournal);

export const useJournal = journalStore.use;

export function log(entry: { siloId?: string; kind: JournalKind; text: string; by?: string; at?: number }) {
  journalStore.set((list) => [{ id: uid(), at: entry.at ?? Date.now(), by: entry.by ?? "Você", siloId: entry.siloId, kind: entry.kind, text: entry.text }, ...list].slice(0, 500));
}

export const JOURNAL_KIND_LABEL: Record<JournalKind, string> = {
  estado: "Estado",
  nivel: "Nível",
  aeracao: "Aeração",
  alerta: "Aviso",
  carga: "Carga",
  estoque: "Estoque",
  evento: "Agenda",
  equipamento: "Equipamento",
  nota: "Nota",
};
