/** o diário: tudo o que aconteceu, em ordem, por silo ou na fazenda toda */
import { seedJournal, type JournalEntry, type JournalKind } from "@/data/farm";
import type { Aeration } from "@/data/siloData";
import { createStore, uid } from "./store";

export const journalStore = createStore<JournalEntry[]>("journal", seedJournal);

export const useJournal = journalStore.use;

let currentUser: string | undefined;

/** quem está usando a plataforma: vira o "quem fez" das próximas linhas do diário */
export function setJournalUser(user?: string) {
  currentUser = user?.trim() || undefined;
}

/** a conta logada, se as telas ainda não avisaram (o AuthContext guarda o usuário neste lugar) */
function storedUser(): string | undefined {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem("agromonitor_mock_user");
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { email?: string };
    return parsed.email || undefined;
  } catch {
    return undefined;
  }
}

export const journalUser = () => currentUser ?? storedUser() ?? "Você";

export function log(entry: { siloId?: string; kind: JournalKind; text: string; by?: string; at?: number }) {
  journalStore.set((list) => [{ id: uid(), at: entry.at ?? Date.now(), by: entry.by ?? journalUser(), siloId: entry.siloId, kind: entry.kind, text: entry.text }, ...list].slice(0, 500));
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

export const JOURNAL_KINDS = Object.keys(JOURNAL_KIND_LABEL) as JournalKind[];

/** corridas de aeração de um silo, da mais nova para a mais velha: cada "ligada" do diário até a "desligada" seguinte */
export function aerationRuns(now: number, siloId: string, journal: JournalEntry[]): Aeration[] {
  const runs: Aeration[] = [];
  let from: number | undefined;
  for (const j of journal.filter((e) => e.siloId === siloId && e.kind === "aeracao").sort((a, b) => a.at - b.at)) {
    if (j.text.startsWith("Aeração ligada")) from ??= j.at;
    else if (from !== undefined) {
      runs.push({ from, to: j.at });
      from = undefined;
    }
  }
  if (from !== undefined && from < now) runs.push({ from, to: now });
  return runs.reverse();
}
