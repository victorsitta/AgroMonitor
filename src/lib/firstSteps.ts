/**
 * Os primeiros passos de quem acabou de entrar: o "feito" de cada um sai do estado real
 * (silos cadastrados, contatos, central ligada, limites por grão), não de uma marcação manual.
 */
import { useMemo, useSyncExternalStore } from "react";
import { useBackendStatus } from "./backend/status";
import { useSettings } from "./settingsStore";
import { useSilos } from "./siloStore";

export interface FirstStep {
  id: "silo" | "avisos" | "central" | "limites";
  title: string;
  /** o que fazer, em uma frase */
  text: string;
  /** o que aparece quando está feito */
  doneText: string;
  to: string;
  done: boolean;
}

export function useFirstSteps() {
  const silos = useSilos();
  const { contacts, limits } = useSettings();
  const backend = useBackendStatus();
  return useMemo(() => {
    const grains = [...new Set(silos.map((s) => s.grain))];
    const warned = contacts.filter((c) => c.channels.length > 0);
    const steps: FirstStep[] = [
      {
        id: "silo",
        title: "Cadastrar o primeiro silo",
        text: "Nome, grão, capacidade e medidas. Os sensores entram depois, na instalação.",
        doneText: silos.length === 1 ? "1 silo cadastrado" : `${silos.length} silos cadastrados`,
        to: "/dashboard/settings?aba=fazenda",
        done: silos.length > 0,
      },
      {
        id: "avisos",
        title: "Dizer quem é avisado",
        text: "Quem recebe WhatsApp ou ligação quando um grão esquenta, e em que ordem.",
        doneText: warned.length === 1 ? "1 pessoa avisada" : `${warned.length} pessoas avisadas`,
        to: "/dashboard/settings?aba=avisos",
        done: warned.length > 0,
      },
      {
        id: "central",
        title: "Ligar a central",
        text: "Quando a central estiver instalada, conecte o banco para as leituras de verdade entrarem.",
        doneText: backend.farmName ? `Ao vivo · ${backend.farmName}` : "Ao vivo",
        to: "/dashboard/settings?aba=conexao",
        done: backend.mode === "ao-vivo",
      },
      {
        id: "limites",
        title: "Conferir os limites por grão",
        text: "A partir de que temperatura é Atenção e Crítico, para cada grão armazenado.",
        doneText: grains.length ? `${grains.length} ${grains.length === 1 ? "grão" : "grãos"} com limite` : "Limites prontos",
        to: "/dashboard/settings?aba=limites",
        done: grains.length > 0 && grains.every((g) => limits[g] !== undefined),
      },
    ];
    const done = steps.filter((s) => s.done).length;
    return { steps, done, total: steps.length, complete: done === steps.length, next: steps.find((s) => !s.done) };
  }, [silos, contacts, limits, backend]);
}

/* ---------- o produtor pode esconder o lembrete do Início ---------- */

const HIDE_KEY = "agromonitor_first_steps_hidden";
const listeners = new Set<() => void>();
let hidden = (() => {
  try {
    return localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return false;
  }
})();

export function hideFirstSteps(value = true) {
  hidden = value;
  try {
    localStorage.setItem(HIDE_KEY, value ? "1" : "0");
  } catch {
    // sem localStorage: vale só nesta visita
  }
  listeners.forEach((l) => l());
}

export function useFirstStepsHidden() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => hidden,
    () => hidden,
  );
}
