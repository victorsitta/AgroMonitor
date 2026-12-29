/**
 * Os e-mails de exemplo: sem banco, cada e-mail que a plataforma "manda" fica registrado aqui
 * (só neste navegador) e no diário. Com o banco ligado, a lista vem de `email_log`.
 */
import { createStore, uid } from "./store";
import type { EmailTemplate } from "../../supabase/functions/_shared/emailTemplates";

export type EmailStatus = "enviado" | "simulado" | "erro";

export interface EmailLogItem {
  id: string;
  at: number;
  to: string;
  template: EmailTemplate;
  subject: string;
  status: EmailStatus;
  error?: string;
}

export const EMAIL_LOG_MAX = 200;

export const emailStore = createStore<EmailLogItem[]>("emails", () => [], { local: true });

export const useEmailLog = emailStore.use;

export function addEmailLog(item: Omit<EmailLogItem, "id" | "at"> & { at?: number }): EmailLogItem {
  const entry: EmailLogItem = { id: uid(), at: item.at ?? Date.now(), to: item.to, template: item.template, subject: item.subject, status: item.status, error: item.error };
  emailStore.set((list) => [entry, ...list].slice(0, EMAIL_LOG_MAX));
  return entry;
}
