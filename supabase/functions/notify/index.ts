// O relógio dos avisos. Chamado de hora em hora pelo pg_cron (ver supabase/04_emails.sql) ou pelo
// agendador do Supabase, com a chave de serviço no header Authorization (ou x-cron-secret = CRON_SECRET).
//
//   POST { "job": "hora" }
//     Varre as fazendas: manda "aviso-alerta" por e-mail dos avisos NOVOS (os já avisados ficam em
//     alert_notices) e, na hora configurada em Configurações › E-mails, o "resumo-diario".
//     WhatsApp (Meta) e SMS/ligação (Twilio) só saem se os segredos existirem; sem eles, só o e-mail.
//
//   POST { "farm_id": "<uuid>", "alert": { "title", "level", "silo", "silo_id", "detail", "steps" } }
//     Formato antigo: um aviso avulso para os contatos da fazenda (e por e-mail para quem recebe).
//
// Sem RESEND_API_KEY os e-mails ficam como "simulado" em email_log, para a tela mostrar o que sairia.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { type AlertData, type EmailLevel, type EmailSituation, type SummaryLoad, type SummarySilo } from "../_shared/emailTemplates.ts";
import { APP_URL, CORS, deliver, hasResend, json, validEmail } from "../_shared/mailer.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY);

const env = (k: string) => Deno.env.get(k)?.trim() || undefined;
const CRON_SECRET = env("CRON_SECRET");

/* ---------- formas dos documentos em farm_state (o que o navegador guarda) ---------- */

type Channel = "whatsapp" | "sms" | "ligacao" | "email";
interface Contact {
  id: string;
  name: string;
  phone: string;
  channels: Channel[];
  hours: "sempre" | "dia";
}
interface Settings {
  contacts?: Contact[];
  limits?: Record<string, { attention: number; critical: number }>;
}
interface EmailSettings {
  alerts: boolean;
  dailySummary: boolean;
  dailyHour: number;
  to: string[];
}
const DEFAULT_EMAILS: EmailSettings = { alerts: true, dailySummary: true, dailyHour: 7, to: [] };

type SiloState = "normal" | "expurgo" | "vazio" | string;
interface SiloDoc {
  state?: SiloState;
  care?: Record<string, { status: "visto" | "cuidando" | "resolvido" }>;
}
interface LoadDoc {
  id: string;
  day: string;
  driverId?: string;
  contractId: string;
  plannedT: number;
  status: string;
  ticket?: { grossKg: number; tareKg: number };
}
interface LogisticsDoc {
  drivers?: { id: string; name: string }[];
  contracts?: { id: string; buyer: string }[];
  loads?: LoadDoc[];
}

interface Alert {
  title: string;
  level: "normal" | "atencao" | "critico";
  silo?: string;
  silo_id?: string;
  detail?: string;
  steps?: string[];
}

/* ---------- WhatsApp e Twilio (esqueleto: só com os segredos) ---------- */

const whatsapp = { token: env("WHATSAPP_TOKEN"), phoneId: env("WHATSAPP_PHONE_ID") };
const twilio = { sid: env("TWILIO_ACCOUNT_SID"), token: env("TWILIO_AUTH_TOKEN"), from: env("TWILIO_FROM") };
const hasWhatsapp = Boolean(whatsapp.token && whatsapp.phoneId);
const hasTwilio = Boolean(twilio.sid && twilio.token && twilio.from);

/** telefone brasileiro em formato internacional só com dígitos (+55…) */
function e164(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") && digits.length >= 12 ? `+${digits}` : `+55${digits}`;
}

const LEVEL_LABEL = { normal: "Normal", atencao: "Atenção", critico: "CRÍTICO" } as const;

function message(a: Alert) {
  const head = `AgroMonitor · ${LEVEL_LABEL[a.level]}${a.silo ? ` · ${a.silo}` : ""}`;
  const steps = (a.steps ?? []).map((s, i) => `${i + 1}. ${s}`).join("\n");
  return `${head}\n${a.title}${a.detail ? `\n${a.detail}` : ""}${steps ? `\n\nO que fazer:\n${steps}` : ""}`;
}

async function sendWhatsapp(to: string, text: string) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${whatsapp.phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${whatsapp.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace("+", ""), type: "text", text: { body: text } }),
  });
  if (!res.ok) throw new Error(`WhatsApp respondeu ${res.status}`);
}

async function sendTwilio(kind: "sms" | "ligacao", to: string, text: string) {
  const auth = btoa(`${twilio.sid}:${twilio.token}`);
  const base = `https://api.twilio.com/2010-04-01/Accounts/${twilio.sid}`;
  const body = new URLSearchParams({ To: to, From: twilio.from! });
  if (kind === "sms") body.set("Body", text);
  else body.set("Twiml", `<Response><Say language="pt-BR">${text.replace(/[<>&]/g, " ")}</Say></Response>`);
  const res = await fetch(`${base}/${kind === "sms" ? "Messages" : "Calls"}.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error(`Twilio respondeu ${res.status}`);
}

/** hora em Brasília (sem horário de verão) */
const brasiliaHour = (d = new Date()) => (d.getUTCHours() + 24 - 3) % 24;
const isDaytime = () => {
  const h = brasiliaHour();
  return h >= 6 && h < 20;
};
/** "2026-12-29" em Brasília */
const todayKey = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
const fmtDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
};
const fmtNow = () => `hoje às ${new Date(Date.now() - 3 * 3_600_000).toISOString().slice(11, 16)}`;
const fmt1 = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

interface PhoneResult {
  contact: string;
  channel: Channel;
  ok: boolean;
  error?: string;
}

/** avisa os contatos por telefone (WhatsApp, SMS, ligação) quando há provedor; e-mail vai por outro caminho */
async function notifyPhones(contacts: Contact[], alert: Alert): Promise<PhoneResult[]> {
  if (!hasWhatsapp && !hasTwilio) return [];
  const text = message(alert);
  // atenção fora do horário: só quem aceita aviso a qualquer hora
  const targets = alert.level === "critico" || isDaytime() ? contacts : contacts.filter((c) => c.hours === "sempre");
  const results: PhoneResult[] = [];
  for (const c of targets) {
    const to = e164(c.phone);
    for (const ch of c.channels) {
      if (ch === "email") continue;
      if (ch === "whatsapp" && !hasWhatsapp) continue;
      if ((ch === "sms" || ch === "ligacao") && !hasTwilio) continue;
      if (ch === "ligacao" && alert.level !== "critico") continue;
      try {
        if (ch === "whatsapp") await sendWhatsapp(to, text);
        else await sendTwilio(ch, to, text);
        results.push({ contact: c.name, channel: ch, ok: true });
      } catch (e) {
        results.push({ contact: c.name, channel: ch, ok: false, error: e instanceof Error ? e.message : String(e) });
      }
    }
  }
  return results;
}

/* ---------- leitura da fazenda ---------- */

async function stateDoc<T>(farmId: string, key: string): Promise<T | undefined> {
  const { data } = await db.from("farm_state").select("data").eq("farm_id", farmId).eq("key", key).maybeSingle();
  return (data?.data as T | undefined) ?? undefined;
}

/** quem recebe e-mail: a lista de Configurações › E-mails ou, vazia, os e-mails da equipe ativa */
async function recipients(farmId: string, emails: EmailSettings): Promise<string[]> {
  const listed = (emails.to ?? []).filter(validEmail).map((e) => e.trim().toLowerCase());
  if (listed.length) return [...new Set(listed)];
  const { data } = await db.from("farm_members").select("invited_email").eq("farm_id", farmId).eq("status", "ativo");
  const team = ((data ?? []) as { invited_email: string | null }[]).map((m) => m.invited_email ?? "").filter(validEmail).map((e) => e.toLowerCase());
  return [...new Set(team)];
}

interface SiloView {
  code: string;
  name: string;
  grain: string;
  state: SiloState;
  maxTemp: number | null;
  /** minutos desde a última leitura mais nova; sem leitura = undefined */
  ageMin?: number;
  level: "normal" | "atencao" | "critico";
  situation: EmailSituation;
  open: boolean;
  key: string;
}

const MUTE_AFTER_MIN = 180;

/**
 * Situação de cada silo pelas últimas leituras: o ponto mais quente contra o limite do grão.
 * É uma versão simples das regras do app (sem subida em 7 dias nem foco contra vizinhos).
 */
async function siloViews(farmId: string, settings: Settings, silosDoc: Record<string, SiloDoc>): Promise<SiloView[]> {
  const { data: silos } = await db.from("silos").select("code, name, grain").eq("farm_id", farmId).order("code");
  const { data: last } = await db.rpc("last_readings", { p_farm: farmId });
  const rows = (last ?? []) as { silo_code: string; at: string; temp: number }[];
  const now = Date.now();
  return ((silos ?? []) as { code: string; name: string; grain: string }[]).map((s) => {
    const own = silosDoc[s.code] ?? {};
    const state: SiloState = own.state ?? "normal";
    const fresh = rows.filter((r) => r.silo_code === s.code && now - new Date(r.at).getTime() <= MUTE_AFTER_MIN * 60_000);
    const all = rows.filter((r) => r.silo_code === s.code);
    const newest = all.length ? Math.max(...all.map((r) => new Date(r.at).getTime())) : undefined;
    const ageMin = newest === undefined ? undefined : Math.round((now - newest) / 60_000);
    const maxTemp = fresh.length ? Math.max(...fresh.map((r) => Number(r.temp))) : null;
    const limits = settings.limits?.[s.grain] ?? { attention: 25, critical: 35 };
    let level: SiloView["level"] = "normal";
    if (maxTemp !== null && maxTemp >= limits.critical) level = "critico";
    else if (maxTemp !== null && maxTemp >= limits.attention) level = "atencao";
    // sensores todos mudos num silo com grão: pede atenção
    if (state !== "vazio" && maxTemp === null && ageMin !== undefined) level = "atencao";
    const situation: EmailSituation = state === "vazio" ? "vazio" : maxTemp === null ? "sem-medicao" : level;
    const key = `${s.code}/geral`;
    const care = own.care?.[key]?.status;
    const open = state !== "vazio" && level !== "normal" && care !== "resolvido";
    return { code: s.code, name: s.name, grain: s.grain, state, maxTemp, ageMin, level, situation, open, key };
  });
}

/** o texto do aviso de um silo, em linguagem de produtor */
function alertFor(v: SiloView, limits: { attention: number; critical: number }): Alert & { level: EmailLevel } {
  if (v.maxTemp === null) {
    const h = Math.max(1, Math.round((v.ageMin ?? 0) / 60));
    return { title: "Sensores pararam de enviar", level: "atencao", silo: v.name, silo_id: v.code, detail: `Sem leitura do ${v.name} há ${h} h.`, steps: ["Veja se a central está ligada", "Enquanto isso, este silo não gera alerta de temperatura"] };
  }
  const critical = v.level === "critico";
  const title = critical ? "Temperatura alta" : "Grão esquentando";
  const detail = `${fmt1(v.maxTemp)} °C no ponto mais quente, acima do limite de ${critical ? "crítico" : "atenção"} de ${fmt1(critical ? limits.critical : limits.attention)} °C para ${v.grain.toLowerCase()}.`;
  const steps =
    v.state === "expurgo"
      ? ["Avise o responsável pelo expurgo agora", "Não ligue a aeração até ele liberar", "Não entre no silo"]
      : critical
        ? ["Avise o responsável técnico agora", "Ligue a aeração se o ar de fora estiver mais frio que o grão", "Não entre no silo"]
        : ["Acompanhe este ponto nas próximas 24 h", "Ligue a aeração se o ar de fora estiver mais frio que o grão"];
  return { title, level: critical ? "critico" : "atencao", silo: v.name, silo_id: v.code, detail, steps };
}

/* ---------- a rodada de uma fazenda ---------- */

interface FarmReport {
  farm: string;
  alerts: number;
  summary: boolean;
  recipients: number;
  phone: number;
}

async function runFarm(farm: { id: string; name: string }, hour: number): Promise<FarmReport> {
  const settings = (await stateDoc<Settings>(farm.id, "settings")) ?? {};
  const emails = { ...DEFAULT_EMAILS, ...((await stateDoc<Partial<EmailSettings>>(farm.id, "emailSettings")) ?? {}) };
  const silosDoc = (await stateDoc<Record<string, SiloDoc>>(farm.id, "silos")) ?? {};
  const to = await recipients(farm.id, emails);
  const common = { farmName: farm.name, appUrl: APP_URL };
  const views = await siloViews(farm.id, settings, silosDoc);
  const report: FarmReport = { farm: farm.name, alerts: 0, summary: false, recipients: to.length, phone: 0 };

  // avisos novos: o que está aberto agora e ainda não foi avisado neste nível
  const { data: noticed } = await db.from("alert_notices").select("key, level").eq("farm_id", farm.id);
  const seen = new Map(((noticed ?? []) as { key: string; level: string }[]).map((n) => [n.key, n.level]));
  const openNow = views.filter((v) => v.open);
  for (const v of openNow) {
    if (seen.get(v.key) === v.level) continue;
    const limits = settings.limits?.[v.grain] ?? { attention: 25, critical: 35 };
    const alert = alertFor(v, limits);
    if (emails.alerts && to.length) {
      const data: AlertData = { ...common, siloId: v.code, siloName: v.name, grain: v.grain, level: alert.level, title: alert.title, detail: alert.detail ?? "", steps: alert.steps ?? [], at: fmtNow() };
      await deliver(db, farm.id, to, "aviso-alerta", data);
      report.alerts += 1;
    }
    const phones = await notifyPhones(settings.contacts ?? [], alert);
    report.phone += phones.filter((p) => p.ok).length;
    await db.from("alert_notices").upsert({ farm_id: farm.id, key: v.key, level: v.level, notified_at: new Date().toISOString() }, { onConflict: "farm_id,key" });
  }
  // o que fechou sai da lista, para avisar de novo se voltar
  const closed = [...seen.keys()].filter((k) => !openNow.some((v) => v.key === k));
  if (closed.length) await db.from("alert_notices").delete().eq("farm_id", farm.id).in("key", closed);

  // resumo diário: na hora configurada, uma vez por dia
  if (emails.dailySummary && emails.dailyHour === hour && to.length) {
    const since = `${todayKey()}T00:00:00-03:00`;
    const { count } = await db.from("email_log").select("id", { count: "exact", head: true }).eq("farm_id", farm.id).eq("template", "resumo-diario").gte("created_at", since);
    if (!count) {
      const logistics = (await stateDoc<LogisticsDoc>(farm.id, "logistics")) ?? {};
      const today = todayKey();
      const STATUS: Record<string, string> = { planejada: "Planejada", aguardando: "Aguardando", carregando: "Carregando", saiu: "Saiu", entregue: "Entregue", cancelada: "Cancelada" };
      const loads: SummaryLoad[] = (logistics.loads ?? [])
        .filter((l) => l.day === today && l.status !== "cancelada")
        .map((l) => ({
          driver: logistics.drivers?.find((d) => d.id === l.driverId)?.name ?? "Sem motorista",
          buyer: logistics.contracts?.find((c) => c.id === l.contractId)?.buyer ?? l.contractId,
          tons: l.ticket ? Math.round((l.ticket.grossKg - l.ticket.tareKg) / 10) / 100 : l.plannedT,
          status: STATUS[l.status] ?? l.status,
        }));
      const silos: SummarySilo[] = views.map((v) => ({ name: v.name, grain: v.grain, maxTemp: v.maxTemp, situation: v.situation, openAlerts: v.open ? 1 : 0 }));
      const todo = openNow.map((v) => {
        const a = alertFor(v, settings.limits?.[v.grain] ?? { attention: 25, critical: 35 });
        return `${v.name}: ${(a.steps?.[0] ?? a.title).replace(/^./, (c) => c.toLowerCase())}`;
      });
      const pending = loads.filter((l) => l.status !== "Entregue").length;
      if (pending) todo.push(`${pending} ${pending === 1 ? "carga" : "cargas"} de hoje ainda sem ticket: confira na balança`);
      await deliver(db, farm.id, to, "resumo-diario", { ...common, date: fmtDate(today), silos, loads, todo });
      report.summary = true;
    }
  }
  return report;
}

/* ---------- entrada ---------- */

function authorized(req: Request) {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (token && token === SERVICE_KEY) return true;
  const secret = req.headers.get("x-cron-secret");
  return Boolean(CRON_SECRET && secret === CRON_SECRET);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "use POST" }, 405);
  if (!authorized(req)) return json({ error: "só o servidor chama esta função (chave de serviço ou x-cron-secret)" }, 401);

  const body = await req.json().catch(() => null);

  // o relógio: todas as fazendas
  if (body?.job === "hora" || body?.job === "resumo-diario") {
    const hour = typeof body.hour === "number" ? body.hour : brasiliaHour();
    const { data: farms, error } = await db.from("farms").select("id, name");
    if (error) return json({ error: "não deu para ler as fazendas" }, 500);
    const reports: FarmReport[] = [];
    for (const f of (farms ?? []) as { id: string; name: string }[]) {
      try {
        reports.push(await runFarm(f, hour));
      } catch (e) {
        console.error("[notify] fazenda falhou", f.name, e instanceof Error ? e.message : e);
        reports.push({ farm: f.name, alerts: 0, summary: false, recipients: 0, phone: 0 });
      }
    }
    return json({ ok: true, hour, provider: hasResend() ? "resend" : "simulado", farms: reports });
  }

  // formato antigo: um aviso avulso para uma fazenda
  const farmId = body?.farm_id;
  const alert = body?.alert as Alert | undefined;
  if (typeof farmId !== "string" || !alert || typeof alert.title !== "string" || !["normal", "atencao", "critico"].includes(alert.level)) {
    return json({ error: 'envie { job: "hora" } ou farm_id e alert { title, level, silo, steps }' }, 400);
  }
  const { data: farm } = await db.from("farms").select("id, name").eq("id", farmId).maybeSingle();
  if (!farm) return json({ error: "fazenda não encontrada" }, 404);
  const settings = (await stateDoc<Settings>(farmId, "settings")) ?? {};
  const emails = { ...DEFAULT_EMAILS, ...((await stateDoc<Partial<EmailSettings>>(farmId, "emailSettings")) ?? {}) };
  const to = await recipients(farmId, emails);
  const phones = await notifyPhones(settings.contacts ?? [], alert);
  let emailed = 0;
  if (alert.level !== "normal" && emails.alerts && to.length) {
    const data: AlertData = { farmName: farm.name, appUrl: APP_URL, siloId: alert.silo_id ?? "", siloName: alert.silo ?? "Silo", level: alert.level, title: alert.title, detail: alert.detail ?? "", steps: alert.steps ?? [], at: fmtNow() };
    const { results } = await deliver(db, farmId, to, "aviso-alerta", data);
    emailed = results.filter((r) => r.status !== "erro").length;
  }
  const sent = phones.some((r) => r.ok) || emailed > 0;
  return json({ sent, results: phones, emailed, reason: sent ? undefined : "nenhum canal disponível: cadastre contatos ou os segredos dos provedores" });
});
