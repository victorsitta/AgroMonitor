// =====================================================================================================
// AgroMonitor · Edge Function "notify" · ARQUIVO ÚNICO para colar no painel do Supabase
// (Edge Functions › Deploy a new function › Via Editor · nome: notify)
// Verify JWT: DESLIGADO · é chamada pelo relógio (pg_cron) com a chave de serviço ou x-cron-secret
// Secrets (Edge Functions › Secrets): RESEND_API_KEY, EMAIL_FROM, APP_URL, CRON_SECRET, WHATSAPP_TOKEN / WHATSAPP_PHONE_ID (opcionais), TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM (opcionais)
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta sozinho.
// Gerado por scripts/colar.mjs (npm run db:colar) em 2026-12-29 a partir de supabase/functions/notify/index.ts
// + _shared/emailTemplates.ts, _shared/mailer.ts. Edite os originais, não este arquivo.
// Renomeado aqui para não bater com o _shared: env → env_local, LEVEL_LABEL → LEVEL_LABEL_local
// =====================================================================================================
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

// ============ inline de supabase/functions/_shared/emailTemplates.ts ============
/**
 * Os e-mails da plataforma, numa fonte só: o front (preview em Configurações › E-mails) e as
 * funções edge (send-email, notify) renderizam daqui. TypeScript puro: sem imports, sem DOM,
 * sem `Deno`, sem `window`, para compilar nos dois lados.
 *
 * HTML de e-mail de verdade: tabelas, CSS inline, 600 px, fonte do sistema. Funciona no Gmail,
 * no Outlook e no celular. Nenhuma imagem externa: o nome "AgroMonitor" vai em texto.
 */

export type EmailTemplate = "bem-vindo" | "convite-equipe" | "aviso-alerta" | "resumo-diario" | "carga-entregue" | "teste";

export const EMAIL_TEMPLATES: EmailTemplate[] = ["bem-vindo", "convite-equipe", "aviso-alerta", "resumo-diario", "carga-entregue", "teste"];

export const EMAIL_TEMPLATE_LABEL: Record<EmailTemplate, string> = {
  "bem-vindo": "Boas-vindas",
  "convite-equipe": "Convite da equipe",
  "aviso-alerta": "Aviso de silo",
  "resumo-diario": "Resumo diário",
  "carga-entregue": "Carga entregue",
  teste: "Teste",
};

export type EmailLevel = "atencao" | "critico";
export type EmailSituation = "normal" | "atencao" | "critico" | "vazio" | "sem-medicao";

/** o que todo e-mail precisa saber */
export interface EmailCommon {
  farmName: string;
  /** endereço da plataforma, sem barra no fim ("https://agromonitor.com.br") */
  appUrl: string;
}

export interface WelcomeData extends EmailCommon {
  /** nome ou e-mail de quem entrou */
  name?: string;
}

export interface InviteData extends EmailCommon {
  /** quem convidou (nome ou e-mail) */
  invitedBy: string;
  /** "Dono", "Funcionário", "Nosso técnico" */
  role: string;
  /** o que o papel pode, em uma frase */
  roleHint?: string;
  /** o e-mail convidado: a pessoa precisa criar a conta com ele */
  email: string;
}

export interface AlertData extends EmailCommon {
  siloId: string;
  siloName: string;
  grain?: string;
  level: EmailLevel;
  title: string;
  detail: string;
  steps: string[];
  /** quando o sistema viu ("29/12 às 14:20") */
  at?: string;
}

export interface SummarySilo {
  name: string;
  grain: string;
  /** ponto mais quente, em °C; sem leitura = null */
  maxTemp: number | null;
  situation: EmailSituation;
  openAlerts: number;
}

export interface SummaryLoad {
  driver: string;
  buyer: string;
  tons: number;
  status: string;
}

export interface SummaryData extends EmailCommon {
  /** "terça-feira, 29 de dezembro" */
  date: string;
  silos: SummarySilo[];
  loads: SummaryLoad[];
  /** o que fazer hoje, já em ordem */
  todo: string[];
}

export interface DeliveredData extends EmailCommon {
  loadId: string;
  driver: string;
  buyer: string;
  siloName: string;
  tons: number;
  ticket?: string;
  /** "29/12 às 16:40" */
  at: string;
}

export interface TestData extends EmailCommon {
  /** quem apertou o botão */
  sentBy?: string;
  mode: "exemplo" | "ao-vivo";
}

export interface EmailDataMap {
  "bem-vindo": WelcomeData;
  "convite-equipe": InviteData;
  "aviso-alerta": AlertData;
  "resumo-diario": SummaryData;
  "carga-entregue": DeliveredData;
  teste: TestData;
}

/** união discriminada: `{ template, ...dados }` */
export type EmailData = { [K in EmailTemplate]: { template: K } & EmailDataMap[K] }[EmailTemplate];

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/* ---------- identidade ---------- */

const GREEN = "#207a4a";
const GREEN_DARK = "#185c38";
const BG = "#f3f5f4";
const INK = "#1b2420";
const MUTED = "#5b6b63";
const LINE = "#d9e2dd";
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const LEVEL_LABEL: Record<EmailLevel, string> = { atencao: "Atenção", critico: "Crítico" };
const LEVEL_COLOR: Record<EmailLevel, string> = { atencao: "#9a6700", critico: "#b42424" };
const LEVEL_BG: Record<EmailLevel, string> = { atencao: "#fff3cd", critico: "#fde2e2" };

export const SITUATION_LABEL: Record<EmailSituation, string> = {
  normal: "Normal",
  atencao: "Atenção",
  critico: "Crítico",
  vazio: "Vazio",
  "sem-medicao": "Sem medição",
};
const SITUATION_COLOR: Record<EmailSituation, string> = {
  normal: "#0a6b1a",
  atencao: "#9a6700",
  critico: "#b42424",
  vazio: MUTED,
  "sem-medicao": MUTED,
};

/* ---------- utilidades ---------- */

export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const e = escapeHtml;

/** número em português, com unidade e sem casas sobrando */
export function fmtNum(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return "—";
  const fixed = n.toFixed(digits);
  const [int, dec] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dec && Number(dec) !== 0 ? `${grouped},${dec.replace(/0+$/, "")}` : grouped;
}

const trimSlash = (url: string) => url.replace(/\/+$/, "");

/** um texto por linha, sem tags; para o `text` do e-mail */
const lines = (...parts: (string | false | undefined | null)[]) => parts.filter((p): p is string => typeof p === "string" && p.length > 0).join("\n");

/* ---------- peças do HTML ---------- */

function button(label: string, href: string) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0 4px 0;">
  <tr>
    <td bgcolor="${GREEN}" style="border-radius:6px;background:${GREEN};">
      <a href="${e(href)}" target="_blank" style="display:inline-block;padding:11px 22px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">${e(label)}</a>
    </td>
  </tr>
</table>`;
}

function steps(list: string[], title = "O que fazer") {
  if (!list.length) return "";
  const items = list.map((s, i) => `<tr><td style="padding:4px 10px 4px 0;font-family:${FONT};font-size:14px;color:${GREEN};font-weight:700;vertical-align:top;width:18px;">${i + 1}.</td><td style="padding:4px 0;font-family:${FONT};font-size:14px;line-height:21px;color:${INK};">${e(s)}</td></tr>`).join("");
  return `<p style="margin:18px 0 6px 0;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${MUTED};">${e(title)}</p>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">${items}</table>`;
}

function badge(text: string, color: string, bg: string) {
  return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;background:${bg};color:${color};font-family:${FONT};font-size:12px;font-weight:700;">${e(text)}</span>`;
}

function para(text: string, opts: { muted?: boolean; small?: boolean } = {}) {
  return `<p style="margin:0 0 12px 0;font-family:${FONT};font-size:${opts.small ? 13 : 15}px;line-height:${opts.small ? 19 : 23}px;color:${opts.muted ? MUTED : INK};">${text}</p>`;
}

function heading(text: string) {
  return `<h1 style="margin:0 0 12px 0;font-family:${FONT};font-size:21px;line-height:28px;font-weight:700;color:${INK};">${e(text)}</h1>`;
}

/** moldura comum: fundo cinza, cabeçalho verde com o nome, cartão branco e rodapé */
function layout(opts: { title: string; preheader: string; farmName: string; appUrl: string; body: string }) {
  const settingsUrl = `${trimSlash(opts.appUrl)}/dashboard/settings?aba=emails`;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${e(opts.title)}</title>
<!--[if mso]><style>table,td{font-family:Arial,Helvetica,sans-serif !important;}</style><![endif]-->
</head>
<body style="margin:0;padding:0;background:${BG};">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${BG};opacity:0;">${e(opts.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${BG}" style="background:${BG};">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
        <tr>
          <td bgcolor="${GREEN}" style="background:${GREEN};border-radius:8px 8px 0 0;padding:16px 24px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="font-family:${FONT};font-size:18px;font-weight:700;letter-spacing:.01em;color:#ffffff;">AgroMonitor</td>
                <td align="right" style="font-family:${FONT};font-size:13px;color:#d6efe0;">${e(opts.farmName)}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td bgcolor="#ffffff" style="background:#ffffff;padding:26px 24px 22px 24px;border-left:1px solid ${LINE};border-right:1px solid ${LINE};">
${opts.body}
          </td>
        </tr>
        <tr>
          <td bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 8px 8px;border:1px solid ${LINE};border-top:2px solid ${GREEN};padding:14px 24px;">
            <p style="margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${MUTED};">
              Você recebe este e-mail porque é avisado pela fazenda <b style="color:${INK};">${e(opts.farmName)}</b> ·
              <a href="${e(settingsUrl)}" style="color:${GREEN_DARK};text-decoration:underline;">Ajustar avisos</a>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:14px 8px 0 8px;font-family:${FONT};font-size:11px;line-height:16px;color:${MUTED};">
            AgroMonitor · monitoramento de silos · <a href="${e(trimSlash(opts.appUrl))}" style="color:${MUTED};text-decoration:underline;">${e(trimSlash(opts.appUrl).replace(/^https?:\/\//, ""))}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

const footerText = (farmName: string, appUrl: string) => lines("", "—", `Você recebe este e-mail porque é avisado pela fazenda ${farmName}.`, `Ajustar avisos: ${trimSlash(appUrl)}/dashboard/settings?aba=emails`);

/* ---------- cada modelo ---------- */

function welcome(d: WelcomeData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const who = d.name?.trim() ? `, ${d.name.trim()}` : "";
  const subject = `Bem-vindo ao AgroMonitor · ${d.farmName}`;
  const first = ["Abra o Início: ele diz qual silo precisa de você primeiro", "Em Configurações › Avisos, cadastre quem recebe aviso e em que ordem", "Confira os limites por grão; os padrões são uma proposta a validar com o seu agrônomo", "Instale o app no celular pelo menu do navegador: os avisos chegam mesmo com a tela fechada"];
  const body = `${heading(`Bem-vindo${who}`)}
${para(`A fazenda <b>${e(d.farmName)}</b> já está na plataforma. A temperatura do grão, o CO₂ e os avisos ficam aqui, no computador e no celular.`)}
${steps(first, "Primeiros passos")}
${button("Abrir a plataforma", `${url}/dashboard`)}
${para("Dúvida? Responda este e-mail que a gente ajuda.", { muted: true, small: true })}`;
  const text = lines(
    `Bem-vindo${who}`,
    "",
    `A fazenda ${d.farmName} já está no AgroMonitor.`,
    "",
    "Primeiros passos:",
    ...first.map((s, i) => `${i + 1}. ${s}`),
    "",
    `Abrir a plataforma: ${url}/dashboard`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: "Seus silos já estão na plataforma. Veja os primeiros passos.", farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

function invite(d: InviteData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const subject = `${d.invitedBy} convidou você para a fazenda ${d.farmName}`;
  const hint = d.roleHint?.trim() ? ` ${d.roleHint.trim()}.` : "";
  const body = `${heading("Convite para a equipe")}
${para(`<b>${e(d.invitedBy)}</b> convidou você para entrar na fazenda <b>${e(d.farmName)}</b> no AgroMonitor, como <b>${e(d.role.toLowerCase())}</b>.${e(hint)}`)}
${para(`Crie a conta com este mesmo e-mail (<b>${e(d.email)}</b>) e você já entra na fazenda, sem precisar de outro link.`)}
${button("Entrar na fazenda", `${url}/register`)}
${para("Já tem conta com este e-mail? É só entrar: a fazenda aparece para você.", { muted: true, small: true })}`;
  const text = lines(
    "Convite para a equipe",
    "",
    `${d.invitedBy} convidou você para a fazenda ${d.farmName} no AgroMonitor, como ${d.role.toLowerCase()}.${hint}`,
    "",
    `Crie a conta com este mesmo e-mail (${d.email}) e você já entra na fazenda.`,
    `Entrar na fazenda: ${url}/register`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: `Você entra como ${d.role.toLowerCase()}. Crie a conta com este e-mail.`, farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

function alert(d: AlertData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const level = LEVEL_LABEL[d.level] ?? "Atenção";
  const subject = `${level}: ${d.title} · ${d.siloName}`;
  const when = d.at?.trim() ? ` · visto ${d.at.trim()}` : "";
  const grain = d.grain?.trim() ? ` · ${d.grain.trim()}` : "";
  const body = `<p style="margin:0 0 10px 0;">${badge(level, LEVEL_COLOR[d.level] ?? LEVEL_COLOR.atencao, LEVEL_BG[d.level] ?? LEVEL_BG.atencao)}</p>
${heading(`${d.title} no ${d.siloName}`)}
${para(e(d.detail))}
${para(`${e(d.siloName)}${e(grain)}${e(when)}`, { muted: true, small: true })}
${steps(d.steps)}
${button("Ver o silo", `${url}/dashboard/silos/${encodeURIComponent(d.siloId)}`)}
${para("Marque \"Vi\" ou \"Vou cuidar\" na plataforma para a equipe saber que alguém já está nisso.", { muted: true, small: true })}`;
  const text = lines(
    `${level.toUpperCase()} · ${d.siloName}${grain}${when}`,
    d.title,
    d.detail,
    d.steps.length ? "" : undefined,
    d.steps.length ? "O que fazer:" : undefined,
    ...d.steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    `Ver o silo: ${url}/dashboard/silos/${encodeURIComponent(d.siloId)}`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: `${d.detail} ${d.steps[0] ?? ""}`.trim(), farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

function summary(d: SummaryData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const bad = d.silos.filter((s) => s.situation === "critico" || s.situation === "atencao").length;
  const headlineTxt = d.silos.length === 0 ? "Nenhum silo cadastrado" : bad === 0 ? "Nenhum aviso aberto nos cabos" : bad === 1 ? "1 silo precisa de atenção" : `${bad} silos precisam de atenção`;
  const subject = `Resumo de ${d.date} · ${d.farmName}`;
  const th = (t: string, right = false) => `<th align="${right ? "right" : "left"}" style="padding:6px 8px;font-family:${FONT};font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${MUTED};border-bottom:2px solid ${GREEN};">${e(t)}</th>`;
  const td = (t: string, right = false, color = INK) => `<td align="${right ? "right" : "left"}" style="padding:7px 8px;font-family:${FONT};font-size:14px;color:${color};border-bottom:1px solid ${LINE};white-space:nowrap;">${t}</td>`;
  const siloRows = d.silos
    .map((s) => {
      const sit = SITUATION_LABEL[s.situation] ?? SITUATION_LABEL["sem-medicao"];
      const col = SITUATION_COLOR[s.situation] ?? MUTED;
      return `<tr>${td(`<b>${e(s.name)}</b><br><span style="font-size:12px;color:${MUTED};">${e(s.grain)}</span>`)}${td(s.maxTemp === null ? "—" : `${fmtNum(s.maxTemp)} °C`, true)}${td(`<b style="color:${col};">${e(sit)}</b>`)}${td(s.openAlerts ? String(s.openAlerts) : "—", true, s.openAlerts ? INK : MUTED)}</tr>`;
    })
    .join("");
  const siloTable = d.silos.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;margin:6px 0 4px 0;">
<tr>${th("Silo")}${th("Mais quente", true)}${th("Situação")}${th("Avisos abertos", true)}</tr>${siloRows}</table>`
    : para("Nenhum silo cadastrado ainda.", { muted: true });
  const loadRows = d.loads.map((l) => `<tr>${td(`<b>${e(l.driver)}</b>`)}${td(e(l.buyer))}${td(`${fmtNum(l.tons)} t`, true)}${td(e(l.status))}</tr>`).join("");
  const loadTable = d.loads.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;margin:6px 0 4px 0;">
<tr>${th("Motorista")}${th("Comprador")}${th("Toneladas", true)}${th("Situação")}</tr>${loadRows}</table>`
    : para("Nenhuma carga marcada para hoje.", { muted: true, small: true });
  const section = (t: string) => `<p style="margin:20px 0 4px 0;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${MUTED};">${e(t)}</p>`;
  const body = `${para(e(d.date.charAt(0).toUpperCase() + d.date.slice(1)), { muted: true, small: true })}
${heading(headlineTxt)}
${para("Sem aviso não quer dizer tudo certo: um foco longe dos cabos pode não aparecer. Siga com as vistorias de rotina.", { muted: true, small: true })}
${section("Silos")}
${siloTable}
${section("Cargas de hoje")}
${loadTable}
${steps(d.todo, "O que fazer hoje")}
${button("Abrir o Início", `${url}/dashboard`)}`;
  const text = lines(
    `Resumo de ${d.date} · ${d.farmName}`,
    headlineTxt,
    "",
    "Silos:",
    ...(d.silos.length ? d.silos.map((s) => `- ${s.name} (${s.grain}): ${s.maxTemp === null ? "sem leitura" : `${fmtNum(s.maxTemp)} °C`} · ${SITUATION_LABEL[s.situation] ?? "Sem medição"} · ${s.openAlerts} aviso(s) aberto(s)`) : ["- nenhum silo cadastrado"]),
    "",
    "Cargas de hoje:",
    ...(d.loads.length ? d.loads.map((l) => `- ${l.driver} → ${l.buyer}: ${fmtNum(l.tons)} t · ${l.status}`) : ["- nenhuma"]),
    d.todo.length ? "" : undefined,
    d.todo.length ? "O que fazer hoje:" : undefined,
    ...d.todo.map((s, i) => `${i + 1}. ${s}`),
    "",
    `Abrir o Início: ${url}/dashboard`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: headlineTxt, farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

function delivered(d: DeliveredData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const subject = `Carga ${d.loadId} entregue · ${fmtNum(d.tons)} t para ${d.buyer}`;
  const row = (k: string, v: string) => `<tr><td style="padding:6px 10px 6px 0;font-family:${FONT};font-size:13px;color:${MUTED};border-bottom:1px solid ${LINE};white-space:nowrap;">${e(k)}</td><td style="padding:6px 0;font-family:${FONT};font-size:14px;color:${INK};border-bottom:1px solid ${LINE};">${v}</td></tr>`;
  const body = `${heading(`Carga ${d.loadId} entregue`)}
${para(`<b>${e(d.driver)}</b> entregou <b>${fmtNum(d.tons)} t</b> do ${e(d.siloName)} para <b>${e(d.buyer)}</b>. O estoque do silo já foi baixado.`)}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;margin:8px 0 4px 0;">
${row("Motorista", e(d.driver))}${row("Comprador", e(d.buyer))}${row("Silo", e(d.siloName))}${row("Peso líquido", `<b>${fmtNum(d.tons)} t</b>`)}${row("Ticket da balança", d.ticket?.trim() ? e(d.ticket.trim()) : `<span style="color:${MUTED};">sem ticket</span>`)}${row("Entregue", e(d.at))}
</table>
${button("Ver as cargas", `${url}/dashboard/shipping`)}
${para("Confira o ticket contra a nota do comprador antes de fechar o contrato.", { muted: true, small: true })}`;
  const text = lines(
    `Carga ${d.loadId} entregue`,
    "",
    `${d.driver} entregou ${fmtNum(d.tons)} t do ${d.siloName} para ${d.buyer}.`,
    `Ticket: ${d.ticket?.trim() || "sem ticket"} · Entregue ${d.at}`,
    "",
    `Ver as cargas: ${url}/dashboard/shipping`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: `${d.driver} entregou ${fmtNum(d.tons)} t para ${d.buyer}.`, farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

function test(d: TestData): RenderedEmail {
  const url = trimSlash(d.appUrl);
  const subject = `E-mail de teste · ${d.farmName}`;
  const by = d.sentBy?.trim() ? ` por <b>${e(d.sentBy.trim())}</b>` : "";
  const mode = d.mode === "ao-vivo" ? "Ele saiu de verdade pelo provedor de e-mail." : "Ele foi gerado em modo exemplo e registrado na plataforma.";
  const body = `${heading("Os e-mails estão chegando")}
${para(`Este é um teste pedido${by} em Configurações › E-mails da fazenda <b>${e(d.farmName)}</b>. ${e(mode)}`)}
${para("Se este chegou, os avisos de silo e o resumo diário vão chegar do mesmo jeito. Se caiu no spam, marque como \"não é spam\" para os próximos virem para a caixa de entrada.", { small: true, muted: true })}
${button("Abrir Configurações", `${url}/dashboard/settings?aba=emails`)}`;
  const text = lines(
    "Os e-mails estão chegando",
    "",
    `Teste pedido${d.sentBy?.trim() ? ` por ${d.sentBy.trim()}` : ""} em Configurações › E-mails da fazenda ${d.farmName}. ${mode}`,
    "",
    `Abrir Configurações: ${url}/dashboard/settings?aba=emails`,
    footerText(d.farmName, d.appUrl),
  );
  return { subject, html: layout({ title: subject, preheader: "Se este chegou, os avisos vão chegar do mesmo jeito.", farmName: d.farmName, appUrl: d.appUrl, body }), text };
}

/* ---------- entrada ---------- */

export function renderEmail<T extends EmailTemplate>(template: T, data: EmailDataMap[T]): RenderedEmail {
  switch (template) {
    case "bem-vindo":
      return welcome(data as WelcomeData);
    case "convite-equipe":
      return invite(data as InviteData);
    case "aviso-alerta":
      return alert(data as AlertData);
    case "resumo-diario":
      return summary(data as SummaryData);
    case "carga-entregue":
      return delivered(data as DeliveredData);
    case "teste":
      return test(data as TestData);
    default:
      throw new Error(`Modelo de e-mail desconhecido: ${String(template)}`);
  }
}

export const isEmailTemplate = (v: unknown): v is EmailTemplate => typeof v === "string" && (EMAIL_TEMPLATES as string[]).includes(v);

/** dados de exemplo de cada modelo, para o preview e para testes */
export function sampleEmailData<T extends EmailTemplate>(template: T, common: EmailCommon): EmailDataMap[T] {
  const samples: EmailDataMap = {
    "bem-vindo": { ...common, name: "Você" },
    "convite-equipe": { ...common, invitedBy: "voce@fazenda.com.br", role: "Funcionário", roleHint: "Vê e mexe em tudo, menos na equipe", email: "maria@fazenda.com.br" },
    "aviso-alerta": {
      ...common,
      siloId: "silo-d",
      siloName: "Silo D",
      grain: "Milho",
      level: "critico",
      title: "Foco de calor",
      detail: "38,4 °C no cabo C2, a 6 m, +6,1 °C em 7 dias.",
      steps: ["Avise o responsável técnico agora", "Ligue a aeração se o ar de fora estiver mais frio que o grão", "Não entre no silo"],
      at: "hoje às 14:20",
    },
    "resumo-diario": {
      ...common,
      date: "terça-feira, 29 de dezembro",
      silos: [
        { name: "Silo D", grain: "Milho", maxTemp: 38.4, situation: "critico", openAlerts: 1 },
        { name: "Silo B", grain: "Trigo", maxTemp: 27.2, situation: "atencao", openAlerts: 1 },
        { name: "Silo A", grain: "Soja", maxTemp: 22.8, situation: "normal", openAlerts: 0 },
        { name: "Silo C", grain: "Milho", maxTemp: 21.5, situation: "normal", openAlerts: 0 },
        { name: "Silo E", grain: "Soja", maxTemp: null, situation: "vazio", openAlerts: 0 },
      ],
      loads: [
        { driver: "Marcos Lima", buyer: "Cooperativa Vale Verde", tons: 37, status: "Saiu" },
        { driver: "Jair Souza", buyer: "Cerealista Boa Safra", tons: 30, status: "Carregando" },
      ],
      todo: ["Silo D: avise o responsável técnico agora", "Silo B: acompanhe o cabo C1 nas próximas 24 h", "Confira o ticket da carga C-1046 quando voltar"],
    },
    "carga-entregue": { ...common, loadId: "C-1046", driver: "Marcos Lima", buyer: "Cooperativa Vale Verde", siloName: "Silo E", tons: 36.92, ticket: "48290", at: "hoje às 16:40" },
    teste: { ...common, sentBy: "voce@fazenda.com.br", mode: "exemplo" },
  };
  return samples[template];
}

// ============ inline de supabase/functions/_shared/mailer.ts ============
// Envio de e-mail das funções edge, numa fonte só (send-email e notify usam daqui).
// Com RESEND_API_KEY manda pela API do Resend; sem ela, grava como "simulado". Sempre grava em email_log.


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

// ============ a função ============
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY);

const env_local = (k: string) => Deno.env.get(k)?.trim() || undefined;
const CRON_SECRET = env_local("CRON_SECRET");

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

const whatsapp = { token: env_local("WHATSAPP_TOKEN"), phoneId: env_local("WHATSAPP_PHONE_ID") };
const twilio = { sid: env_local("TWILIO_ACCOUNT_SID"), token: env_local("TWILIO_AUTH_TOKEN"), from: env_local("TWILIO_FROM") };
const hasWhatsapp = Boolean(whatsapp.token && whatsapp.phoneId);
const hasTwilio = Boolean(twilio.sid && twilio.token && twilio.from);

/** telefone brasileiro em formato internacional só com dígitos (+55…) */
function e164(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") && digits.length >= 12 ? `+${digits}` : `+55${digits}`;
}

const LEVEL_LABEL_local = { normal: "Normal", atencao: "Atenção", critico: "CRÍTICO" } as const;

function message(a: Alert) {
  const head = `AgroMonitor · ${LEVEL_LABEL_local[a.level]}${a.silo ? ` · ${a.silo}` : ""}`;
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
