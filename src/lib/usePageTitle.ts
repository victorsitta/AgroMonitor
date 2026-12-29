import { useEffect } from "react";

/** título da aba do navegador, igual ao da tela */
export function usePageTitle(title: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · AgroMonitor`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
