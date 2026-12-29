/**
 * Aviso no próprio aparelho (Notification API). Só pede permissão quando o produtor aperta
 * "Avisar neste aparelho"; a escolha fica no navegador. Com o app fechado, o aviso chega por
 * WhatsApp ou ligação (quando o banco estiver ligado) — isto aqui é só o complemento com o app aberto.
 */
import { useEffect, useSyncExternalStore } from "react";
import type { AlertItem } from "./alerts";
import { LEVEL_LABEL } from "./siloRules";

const PREF_KEY = "agromonitor_notify";
const SEEN_KEY = "agromonitor_seen_alerts";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const notifySupported = () => typeof window !== "undefined" && "Notification" in window;

export type NotifyPermission = NotificationPermission | "indisponivel";

export const notifyPermission = (): NotifyPermission => (notifySupported() ? Notification.permission : "indisponivel");

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) === "on";
  } catch {
    return false;
  }
};

let enabled = readPref();

/** ligado pelo produtor e autorizado pelo navegador */
export const notifyEnabled = () => enabled && notifyPermission() === "granted";

export interface NotifyState {
  supported: boolean;
  enabled: boolean;
  permission: NotifyPermission;
}

let snapshot: NotifyState = { supported: notifySupported(), enabled: notifyEnabled(), permission: notifyPermission() };
const refresh = () => {
  snapshot = { supported: notifySupported(), enabled: notifyEnabled(), permission: notifyPermission() };
  emit();
};

export function useNotify(): NotifyState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => snapshot,
    () => snapshot,
  );
}

const savePref = (on: boolean) => {
  enabled = on;
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    // sem localStorage: vale só nesta visita
  }
  refresh();
};

/** pede a permissão ao navegador (só por ação do produtor) e liga o aviso se ele aceitar */
export async function enableNotify(): Promise<NotifyPermission> {
  if (!notifySupported()) return "indisponivel";
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  savePref(permission === "granted");
  return permission;
}

export const disableNotify = () => savePref(false);

const readSeen = (): string[] | undefined => {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as string[]) : undefined;
  } catch {
    return undefined;
  }
};

const writeSeen = (keys: string[]) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(keys));
  } catch {
    // sem espaço: na próxima checagem avisa de novo, o que é o mal menor
  }
};

export const alertUrl = (a: Pick<AlertItem, "key">) => `/dashboard/alerts?aviso=${encodeURIComponent(a.key)}`;

/** mostra o aviso: pelo service worker no celular (onde `new Notification` não funciona) ou direto */
async function show(a: AlertItem, onOpen: (url: string) => void) {
  const title = `${a.title} · ${a.item.silo.name}`;
  const body = `${LEVEL_LABEL[a.level]} · ${a.detail}`;
  const url = alertUrl(a);
  const options: NotificationOptions & { data: { url: string } } = { body, tag: a.key, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg?.showNotification) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    // sem service worker: tenta direto
  }
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      onOpen(url);
      n.close();
    };
  } catch {
    // alguns navegadores só aceitam pelo service worker; nada a fazer
  }
}

/**
 * Vigia os avisos: um aviso aberto que não existia na última checagem vira uma notificação.
 * As chaves já vistas ficam no navegador para não avisar duas vezes.
 */
export function useAlertNotifications(alerts: AlertItem[], onOpen: (url: string) => void) {
  const { enabled: on } = useNotify();
  useEffect(() => {
    if (!on) return;
    const open = alerts.filter((a) => a.status === "aberto").map((a) => a.key);
    const seen = readSeen();
    if (seen === undefined) {
      // primeira vez: só anota o que já estava aberto, sem disparar tudo de uma vez
      writeSeen(open);
      return;
    }
    const fresh = alerts.filter((a) => a.status === "aberto" && !seen.includes(a.key));
    fresh.forEach((a) => void show(a, onOpen));
    writeSeen(open);
  }, [alerts, on, onOpen]);
}
