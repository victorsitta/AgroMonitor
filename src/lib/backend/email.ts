/**
 * Mandar e-mail em nome da fazenda. Ao vivo chama a função edge `send-email` (que manda pelo Resend
 * ou grava como simulado); em modo exemplo registra no store local e no diário.
 * Os modelos moram em `supabase/functions/_shared/emailTemplates.ts`, a mesma fonte das funções.
 */
import { log } from "@/lib/journal";
import { addEmailLog, type EmailStatus } from "@/lib/emailStore";
import { renderEmail, type EmailDataMap, type EmailTemplate } from "../../../supabase/functions/_shared/emailTemplates";
import { isBackendConfigured } from "./status";
import { friendlyError, supabase } from "./supabase";
import { currentFarmId } from "./sync";

export {
  EMAIL_TEMPLATE_LABEL,
  EMAIL_TEMPLATES,
  renderEmail,
  sampleEmailData,
  SITUATION_LABEL as EMAIL_SITUATION_LABEL,
  type AlertData,
  type DeliveredData,
  type EmailCommon,
  type EmailData,
  type EmailDataMap,
  type EmailSituation,
  type EmailTemplate,
  type InviteData,
  type RenderedEmail,
  type SummaryData,
  type SummaryLoad,
  type SummarySilo,
  type TestData,
  type WelcomeData,
} from "../../../supabase/functions/_shared/emailTemplates";

export interface SendEmailInput<T extends EmailTemplate> {
  to: string[];
  template: T;
  data: EmailDataMap[T];
}

export interface SendEmailResult {
  ok: boolean;
  status: EmailStatus;
  subject?: string;
  error?: string;
}

interface FunctionReply {
  ok?: boolean;
  status?: EmailStatus;
  subject?: string;
  error?: string;
}

/** endereço da plataforma para os links do e-mail */
export const appUrl = () => (typeof window !== "undefined" && window.location?.origin ? window.location.origin : "https://agromonitor.com.br");

const clean = (list: string[]) => [...new Set(list.map((e) => e.trim().toLowerCase()).filter((e) => /^\S+@\S+\.\S+$/.test(e)))];

export async function sendEmail<T extends EmailTemplate>({ to, template, data }: SendEmailInput<T>): Promise<SendEmailResult> {
  const recipients = clean(to);
  if (recipients.length === 0) return { ok: false, status: "erro", error: "Nenhum e-mail válido para receber." };

  if (isBackendConfigured() && supabase) {
    const farmId = currentFarmId();
    if (!farmId) return { ok: false, status: "erro", error: "A fazenda ainda não carregou. Tente de novo em instantes." };
    try {
      const { data: reply, error } = await supabase.functions.invoke<FunctionReply>("send-email", { body: { farmId, to: recipients, template, data } });
      if (error) return { ok: false, status: "erro", error: friendlyError(error, "O servidor de e-mail não respondeu.") };
      if (!reply || reply.error) return { ok: false, status: "erro", error: reply?.error ?? "O servidor de e-mail não respondeu." };
      const status: EmailStatus = reply.status ?? (reply.ok ? "enviado" : "erro");
      if (status !== "erro") log({ kind: "nota", text: `${status === "enviado" ? "E-mail enviado" : "E-mail simulado"}: ${reply.subject ?? template} para ${recipients.join(", ")}` });
      return { ok: status !== "erro", status, subject: reply.subject, error: status === "erro" ? "Algum e-mail não saiu. Veja em Configurações › E-mails." : undefined };
    } catch (e) {
      return { ok: false, status: "erro", error: friendlyError(e, "O servidor de e-mail não respondeu.") };
    }
  }

  // modo exemplo: renderiza para validar, registra e anota no diário
  try {
    const { subject } = renderEmail(template, data);
    recipients.forEach((address) => addEmailLog({ to: address, template, subject, status: "simulado" }));
    log({ kind: "nota", text: `E-mail de exemplo: ${subject} para ${recipients.join(", ")}` });
    return { ok: true, status: "simulado", subject };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Não deu para montar o e-mail.";
    recipients.forEach((address) => addEmailLog({ to: address, template, subject: template, status: "erro", error }));
    return { ok: false, status: "erro", error };
  }
}
