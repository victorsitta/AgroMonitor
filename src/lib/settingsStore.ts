/** fazenda, contatos, limites por grão, conexão e avisos */
import { seedSettings, type Contact, type Settings } from "@/data/farm";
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
