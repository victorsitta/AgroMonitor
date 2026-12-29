// Envio de e-mail das funções edge, numa fonte só (send-email e notify usam daqui).
// Com RESEND_API_KEY manda pela API do Resend; sem ela, grava como "simulado". Sempre grava em email_log.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { renderEmail, type EmailDataMap, type EmailTemplate, type RenderedEmail } from "./emailTemplates.ts";

export type EmailStatus = "enviado" | "simulado" | "erro";

export interface SendOutcome {
  to: string;
  status: EmailStatus;
  providerId?: string;
  error?: string;
}

const env = (k: string) => Deno.env.get(k)?.trim() || undefined;

export const RESEND_API_KEY = env("RESEND_API_KEY");
export const EMAIL_FROM = env("EMAIL_FROM") ?? "AgroMonitor <avisos@agromonitor.com.br>";
/** endereço da plataforma que vai nos links dos e-mails */
export const APP_URL = (env("APP_URL") ?? "https://agromonitor.com.br").replace(/\/+$/, "");

export const hasResend = () => Boolean(RESEND_API_KEY);

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

export const validEmail = (v: unknown): v is string => typeof v === "string" && /^\S+@\S+\.\S+$/.test(v.trim());

/** manda um e-mail já renderizado pelo Resend; devolve o id do provedor */
async function sendResend(to: string, mail: RenderedEmail): Promise<string> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject: mail.subject, html: mail.html, text: mail.text }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof body?.message === "string" ? body.message : `Resend respondeu ${res.status}`;
    throw new Error(msg);
  }
  return typeof body?.id === "string" ? body.id : "";
}

/**
 * Renderiza e manda para cada destinatário, gravando uma linha por e-mail em email_log.
 * `db` precisa ser o cliente com a chave de serviço (só ele grava no log).
 */
export async function deliver<T extends EmailTemplate>(db: SupabaseClient, farmId: string, to: string[], template: T, data: EmailDataMap[T]): Promise<{ subject: string; results: SendOutcome[] }> {
  const mail = renderEmail(template, data);
  const results: SendOutcome[] = [];
  for (const raw of to) {
    const address = raw.trim().toLowerCase();
    let outcome: SendOutcome;
    if (!hasResend()) {
      outcome = { to: address, status: "simulado" };
    } else {
      try {
        const id = await sendResend(address, mail);
        outcome = { to: address, status: "enviado", providerId: id || undefined };
      } catch (e) {
        outcome = { to: address, status: "erro", error: e instanceof Error ? e.message : String(e) };
      }
    }
    results.push(outcome);
    const { error } = await db.from("email_log").insert({
      farm_id: farmId,
      to_email: address,
      template,
      subject: mail.subject,
      status: outcome.status,
      provider_id: outcome.providerId ?? null,
      error: outcome.error ?? null,
    });
    if (error) console.error("[email] não gravou no email_log", error.message);
  }
  return { subject: mail.subject, results };
}

/** o pior resultado de um lote: erro > simulado > enviado */
export function overall(results: SendOutcome[]): EmailStatus {
  if (results.some((r) => r.status === "erro") && !results.some((r) => r.status === "enviado")) return "erro";
  if (results.some((r) => r.status === "enviado")) return "enviado";
  return "simulado";
}
