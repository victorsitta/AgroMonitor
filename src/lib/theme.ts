/**
 * Tema da plataforma: claro, escuro ou automático (segue o aparelho).
 * A escolha fica no navegador; a classe `dark` entra no <body> junto com `app`.
 */
import { useSyncExternalStore } from "react";

export type ThemePref = "claro" | "escuro" | "auto";

export const THEME_LABEL: Record<ThemePref, string> = { claro: "Claro", escuro: "Escuro", auto: "Automático" };

const KEY = "agromonitor_theme";
const listeners = new Set<() => void>();
const media = typeof window !== "undefined" && "matchMedia" in window ? window.matchMedia("(prefers-color-scheme: dark)") : undefined;

const read = (): ThemePref => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === "claro" || raw === "escuro" || raw === "auto" ? raw : "auto";
  } catch {
    return "auto";
  }
};

let pref: ThemePref = read();
/** a plataforma está na tela? só então a classe entra no body (o site de apresentação não escurece) */
let active = false;

export const getTheme = () => pref;

/** o tema que vale agora, já resolvido o automático */
export const resolvedTheme = (p: ThemePref = pref): "claro" | "escuro" => (p === "auto" ? (media?.matches ? "escuro" : "claro") : p);

/** cor da barra do navegador/celular: grafite no escuro, branco no claro */
const THEME_COLOR = { claro: "#ffffff", escuro: "#15191f" };

function paint() {
  if (typeof document === "undefined") return;
  const dark = active && resolvedTheme() === "escuro";
  document.body.classList.toggle("dark", dark);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = active ? THEME_COLOR[dark ? "escuro" : "claro"] : "#207a4a";
  listeners.forEach((l) => l());
}

export function setTheme(next: ThemePref) {
  pref = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // sem localStorage: vale só nesta visita
  }
  paint();
}

/** chamado pela casca da plataforma ao montar e desmontar */
export function activateTheme() {
  active = true;
  paint();
  return () => {
    active = false;
    paint();
  };
}

media?.addEventListener?.("change", () => {
  if (pref === "auto") paint();
});

export function useTheme() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => pref,
    () => pref,
  );
}
