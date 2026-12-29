/** links e textos curtos que a área do motorista e a Expedição têm em comum */
import type { Tone } from "@/components/app/Chip";
import type { Driver, Load } from "@/data/farm";
import type { Stage } from "@/lib/driverStore";

export const driverPath = (token: string) => `/carga/${token}`;

/** endereço completo do link do motorista, para copiar ou mandar */
export const driverLink = (token: string) => `${typeof window !== "undefined" ? window.location.origin : ""}${driverPath(token)}`;

export const phoneDigits = (phone: string) => phone.replace(/\D/g, "");

/** mensagem pronta para o WhatsApp do motorista */
export function whatsappLink(driver: Driver | undefined, load: Load, token: string, buyer: string, siloName: string) {
  const text = `Olá${driver ? `, ${driver.name.split(" ")[0]}` : ""}! Sua carga ${load.id} (${siloName} → ${buyer}) está marcada. Abra este link para marcar as etapas e a fazenda acompanhar: ${driverLink(token)}`;
  const digits = driver ? phoneDigits(driver.phone) : "";
  const to = digits ? `55${digits.replace(/^55/, "")}` : "";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

export const mapsLink = (lat: number, lon: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

export const wazeLink = (lat: number, lon: number) => `https://waze.com/ul?ll=${lat},${lon}&navigate=yes`;

/** "agora", "há 40 s", "há 3 min", "há 2 h" */
export function agoText(at: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 10) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `há ${h} h ${rest} min` : `há ${h} h`;
}

export const STAGE_TONE: Record<Stage, Tone> = {
  a_caminho: "blue",
  carregando: "amber",
  saiu: "teal",
  na_estrada: "teal",
  chegando: "teal",
  entregue: "green",
};

/** cores da fazenda e dos destinos no mapa, as mesmas da legenda */
export const FARM_COLOR = "#207a4a";
export const DEST_COLOR = "#6b7280";

/** cor do caminhão no mapa, por etapa */
export const STAGE_COLOR: Record<Stage, string> = {
  a_caminho: "#257de0",
  carregando: "#d08a00",
  saiu: "#0d9488",
  na_estrada: "#0d9488",
  chegando: "#0d9488",
  entregue: "#0aac23",
};

export const fmtKm = (km: number) => (km < 10 ? km.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : Math.round(km).toLocaleString("pt-BR"));
