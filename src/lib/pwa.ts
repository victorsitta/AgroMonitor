/**
 * O que o aplicativo instalável precisa saber do navegador: dá para instalar? está sem internet?
 * O evento `beforeinstallprompt` chega cedo, então este arquivo é importado logo no App.
 */
import { useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | undefined;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const isStandalone = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = undefined;
    installed = true;
    emit();
  });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** `canInstall` só fica verdadeiro quando o navegador oferece a instalação (Chrome/Edge no Android e no computador) */
export function useInstallPrompt() {
  const can = useSyncExternalStore(subscribe, () => deferred !== undefined && !installed && !isStandalone(), () => false);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = undefined;
    emit();
    return outcome === "accepted";
  };
  return { canInstall: can, install, standalone: isStandalone() };
}

/** está aberto como aplicativo instalado (sem a barra do navegador)? */
export const useStandalone = () => useSyncExternalStore(subscribe, isStandalone, () => false);

const onlineSubscribe = (fn: () => void) => {
  window.addEventListener("online", fn);
  window.addEventListener("offline", fn);
  return () => {
    window.removeEventListener("online", fn);
    window.removeEventListener("offline", fn);
  };
};

/** `navigator.onLine`: falso quando o aparelho avisa que está sem rede */
export const useOnline = () => useSyncExternalStore(onlineSubscribe, () => navigator.onLine, () => true);
