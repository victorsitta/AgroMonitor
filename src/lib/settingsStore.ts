/** fazenda, contatos, limites por grão, conexão e avisos */
import { DEFAULT_GAS_LIMITS, seedSettings, type Contact, type FarmInfo, type GasLimits, type Settings } from "@/data/farm";
import type { GrainLimits } from "@/data/grains";
import { createStore, uid } from "./store";

export const settingsStore = createStore<Settings>("settings", seedSettings);

export const useSettings = settingsStore.use;

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set((s) => ({ ...s, ...patch }));
}

export function setLimits(grain: string, limits: GrainLimits) {
  settingsStore.set((s) => ({ ...s, limits: { ...s.limits, [grain]: limits } }));
}

/** limites de CO₂, com o padrão para configurações salvas antes de existirem */
export const gasLimitsOf = (s: Settings = settingsStore.get()): GasLimits => s.gasLimits ?? DEFAULT_GAS_LIMITS;

export function setGasLimits(gasLimits: GasLimits) {
  settingsStore.set((s) => ({ ...s, gasLimits }));
}

/** coordenadas e nome do lugar da fazenda, para a previsão do tempo */
export function setFarmLocation(patch: Pick<FarmInfo, "lat" | "lon" | "place">) {
  settingsStore.set((s) => ({ ...s, farm: { ...s.farm, ...patch } }));
}

export function saveContact(contact: Omit<Contact, "id"> & { id?: string }) {
  settingsStore.set((s) => {
    const id = contact.id ?? uid();
    const exists = s.contacts.some((c) => c.id === id);
    const next = { ...contact, id };
    return { ...s, contacts: exists ? s.contacts.map((c) => (c.id === id ? next : c)) : [...s.contacts, next] };
  });
}

export function removeContact(id: string) {
  settingsStore.set((s) => ({ ...s, contacts: s.contacts.filter((c) => c.id !== id) }));
}

/** sobe ou desce um contato na ordem de aviso */
export function moveContact(id: string, direction: -1 | 1) {
  settingsStore.set((s) => {
    const i = s.contacts.findIndex((c) => c.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= s.contacts.length) return s;
    const contacts = [...s.contacts];
    [contacts[i], contacts[j]] = [contacts[j], contacts[i]];
    return { ...s, contacts };
  });
}

/* ---------- e-mails ---------- */

/** o que a fazenda recebe por e-mail (store próprio: o tipo `Settings` mora em data/farm) */
export interface EmailSettings {
  /** cada aviso novo de silo vira um e-mail */
  alerts: boolean;
  /** um resumo por dia com todos os silos e as cargas do dia */
  dailySummary: boolean;
  /** hora do resumo (Brasília): 6, 7, 8, 18, 19 ou 20 */
  dailyHour: number;
  /** quem recebe; vazia = o e-mail de quem está logado (ao vivo, os e-mails da equipe) */
  to: string[];
}

export const EMAIL_HOURS = [6, 7, 8, 18, 19, 20] as const;

export const DEFAULT_EMAIL_SETTINGS: EmailSettings = { alerts: true, dailySummary: true, dailyHour: 7, to: [] };

export const emailSettingsStore = createStore<EmailSettings>("emailSettings", () => ({ ...DEFAULT_EMAIL_SETTINGS, to: [] }));

export const useEmailSettings = emailSettingsStore.use;

export function updateEmailSettings(patch: Partial<EmailSettings>) {
  emailSettingsStore.set((s) => ({ ...DEFAULT_EMAIL_SETTINGS, ...s, ...patch }));
}

/** quem recebe de fato: a lista configurada ou, vazia, quem está logado */
export function emailRecipients(settings: EmailSettings, fallback?: string): string[] {
  const listed = settings.to.map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (listed.length) return [...new Set(listed)];
  return fallback ? [fallback.trim().toLowerCase()] : [];
}
