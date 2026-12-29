/**
 * `lazy` que aguenta um deploy novo: quando o pedaço da tela some do servidor (o nome do arquivo
 * mudou), recarrega a página uma vez em vez de mostrar erro. Se falhar de novo, aí sim é erro.
 *
 * `group` junta as telas que `preloadScreens(group)` baixa antes do clique, para trocar de tela na hora.
 */
import { lazy, type ComponentType } from "react";

const KEY = "agromonitor_chunk_reload";

type Group = "app" | "admin";
const groups: Record<Group, (() => Promise<unknown>)[]> = { app: [], admin: [] };

/** baixa as telas do grupo com o navegador parado, uma de cada vez; quem economiza dados fica de fora */
export function preloadScreens(group: Group) {
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saving) return;
  const queue = groups[group].splice(0);
  const idle = (fn: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 150));
  const next = () => {
    const load = queue.shift();
    // se falhar, a própria tela tenta de novo quando for aberta
    if (load) void load().catch(() => undefined).then(() => idle(next));
  };
  idle(next);
}

export function lazyRetry<P extends object>(importer: () => Promise<{ default: ComponentType<P> }>, group?: Group) {
  if (group) groups[group].push(importer);
  return lazy(async () => {
    try {
      const mod = await importer();
      sessionStorage.removeItem(KEY);
      return mod;
    } catch (err) {
      if (typeof window !== "undefined" && !sessionStorage.getItem(KEY)) {
        sessionStorage.setItem(KEY, "1");
        window.location.reload();
        // a página vai recarregar; segura a promessa para não piscar um erro antes
        return new Promise<{ default: ComponentType<P> }>(() => {});
      }
      throw err;
    }
  });
}
