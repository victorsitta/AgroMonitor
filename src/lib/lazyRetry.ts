/**
 * `lazy` que aguenta um deploy novo: quando o pedaço da tela some do servidor (o nome do arquivo
 * mudou), recarrega a página uma vez em vez de mostrar erro. Se falhar de novo, aí sim é erro.
 */
import { lazy, type ComponentType } from "react";

const KEY = "agromonitor_chunk_reload";

export function lazyRetry<P extends object>(importer: () => Promise<{ default: ComponentType<P> }>) {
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
