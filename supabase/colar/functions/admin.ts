// =====================================================================================================
// AgroMonitor · Edge Function "admin" · ARQUIVO ÚNICO para colar no painel do Supabase
// (Edge Functions › Deploy a new function › Via Editor · nome: admin)
// Verify JWT: DESLIGADO · a função confere por dentro o login e se você é admin; a conferência do painel pode recusar os logins no formato novo (ES256)
// Secrets (Edge Functions › Secrets): APP_URL, RESEND_API_KEY (só para o e-mail de teste sair de verdade), EMAIL_FROM
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta sozinho.
// Gerado por scripts/colar.mjs (npm run db:colar) em 2026-12-29 a partir de supabase/functions/admin/index.ts
// + _shared/emailTemplates.ts, _shared/mailer.ts. Edite os originais, não este arquivo.
// =====================================================================================================
// Central de admin da AgroMonitor: o que precisa da chave de serviço e não dá para fazer só com SQL.
// POST com o JWT do admin no header Authorization e corpo { "action": "...", ... }:
//   create_client   { email, password?, name?, farm_name, demo? } → { user_id, farm_id, invite_url? }
//   reset_password  { user_id, password }                         → { ok }
//   delete_user     { user_id }                                   → { ok }
//   invite_link     { email }                                     → { url }
//   send_test_email { to }                                        → { ok, status, error? }
//
// Quem não está em public.admins recebe 403 (a conferência é aqui dentro, pelo banco: is_admin()).
import { createClient } from "npm:@supabase/supabase-js@2";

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
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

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
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIN_PASSWORD = 8;

/** erro que a tela mostra como está */
class Refused extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function emailOf(v: unknown): string {
  if (!validEmail(v)) throw new Refused("Confira o e-mail.");
  return v.trim().toLowerCase();
}
function idOf(v: unknown): string {
  if (typeof v !== "string" || !UUID.test(v)) throw new Refused("Usuário inválido.");
  return v;
}
function passwordOf(v: unknown): string {
  if (typeof v !== "string" || v.length < MIN_PASSWORD) throw new Refused(`A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`);
  return v;
}

/** link para a pessoa entrar e definir a senha; conta que já existe recebe o de recuperação */
async function accessLink(email: string, isNew: boolean, name?: string): Promise<{ url: string; userId: string }> {
  const redirectTo = `${APP_URL}/login`;
  const { data, error } = isNew
    ? await db.auth.admin.generateLink({ type: "invite", email, options: { redirectTo, data: name ? { name } : undefined } })
    : await db.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } });
  if (error || !data?.user) {
    if (/already|registered|exists/i.test(error?.message ?? "")) throw new Refused("Já existe uma conta com este e-mail.");
    if (/not found/i.test(error?.message ?? "")) throw new Refused("Não existe conta com este e-mail.");
    throw new Error(error?.message ?? "sem resposta do login");
  }
  return { url: data.properties.action_link, userId: data.user.id };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "use POST" }, 405);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Entre na plataforma para usar a central de admin." }, 401);

  // tudo que o banco confere (is_admin, criar fazenda) roda com o login de quem chamou, não com a chave de serviço
  const asUser = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who, error: authErr } = await asUser.auth.getUser(token);
  if (authErr || !who?.user) return json({ error: "Sua sessão venceu. Entre de novo." }, 401);
  const { data: allowed, error: adminErr } = await asUser.rpc("is_admin");
  if (adminErr) return json({ error: "Não deu para conferir o seu acesso." }, 500);
  if (allowed !== true) return json({ error: "Só a central de admin da AgroMonitor pode fazer isso." }, 403);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return json({ error: "envie um JSON com action" }, 400);

  try {
    switch (body.action) {
      case "create_client": {
        const email = emailOf(body.email);
        const farmName = text(body.farm_name);
        const name = text(body.name) || undefined;
        if (!farmName) throw new Refused("Dê um nome para a fazenda.");

        let userId: string;
        let inviteUrl: string | undefined;
        if (body.password) {
          const { data, error } = await db.auth.admin.createUser({
            email,
            password: passwordOf(body.password),
            email_confirm: true,
            user_metadata: name ? { name } : {},
          });
          if (error || !data?.user) {
            if (/already|registered|exists/i.test(error?.message ?? "")) throw new Refused("Já existe uma conta com este e-mail.");
            throw new Error(error?.message ?? "sem resposta do login");
          }
          userId = data.user.id;
        } else {
          const link = await accessLink(email, true, name);
          userId = link.userId;
          inviteUrl = link.url;
        }

        // se a fazenda não sair, não deixa conta nem fazenda pela metade
        let farmId: string | undefined;
        try {
          const farm = await asUser.rpc("admin_create_farm", { p_name: farmName, p_owner_email: email, p_demo: false });
          if (farm.error) throw new Error(farm.error.message);
          farmId = String(farm.data);
          if (body.demo === true) {
            const seeded = await asUser.rpc("admin_seed_demo", { p_farm: farmId });
            if (seeded.error) throw new Error(seeded.error.message);
          }
        } catch (e) {
          if (farmId) await asUser.rpc("admin_delete_farm", { p_farm: farmId });
          await db.auth.admin.deleteUser(userId);
          throw new Refused(e instanceof Error ? e.message : "Não deu para criar a fazenda.");
        }
        return json({ user_id: userId, farm_id: farmId, ...(inviteUrl ? { invite_url: inviteUrl } : {}) });
      }

      case "reset_password": {
        const { error } = await db.auth.admin.updateUserById(idOf(body.user_id), { password: passwordOf(body.password) });
        if (error) throw new Refused(/not found/i.test(error.message) ? "Usuário não encontrado." : error.message);
        return json({ ok: true });
      }

      case "delete_user": {
        const userId = idOf(body.user_id);
        if (userId === who.user.id) throw new Refused("Você não pode apagar a sua própria conta.");
        const { data: other, error: otherErr } = await db.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
        if (otherErr) throw new Error(otherErr.message);
        if (other) throw new Refused("Essa pessoa é admin. Tire o acesso de admin antes de apagar.");
        const { error } = await db.auth.admin.deleteUser(userId);
        if (error) throw new Refused(/not found/i.test(error.message) ? "Usuário não encontrado." : error.message);
        return json({ ok: true });
      }

      case "invite_link": {
        const { url } = await accessLink(emailOf(body.email), false);
        return json({ url });
      }

      case "send_test_email": {
        const to = emailOf(body.to);
        const data = { ...sampleEmailData("teste", { farmName: "AgroMonitor", appUrl: APP_URL }), sentBy: who.user.email ?? undefined, mode: "ao-vivo" as const };
        // teste da plataforma: não é de nenhuma fazenda (email_log.farm_id aceita vazio)
        const { results } = await deliver(db, null as unknown as string, [to], "teste", data);
        const status = overall(results);
        return json({ ok: status !== "erro", status, ...(results[0]?.error ? { error: results[0].error } : {}) });
      }

      default:
        throw new Refused("ação desconhecida");
    }
  } catch (e) {
    if (e instanceof Refused) return json({ error: e.message }, e.status);
    console.error("[admin]", body.action, e instanceof Error ? e.message : e);
    return json({ error: "Não deu para concluir. Tente de novo." }, 500);
  }
});
