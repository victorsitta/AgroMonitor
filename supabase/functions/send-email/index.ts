// Manda um e-mail da plataforma em nome da fazenda. Chamado pelo front (supabase.functions.invoke).
// POST com o JWT do usuário no header Authorization e corpo:
//   { "farmId": "<uuid>", "to": ["nome@fazenda.com.br"], "template": "aviso-alerta", "data": { … } }
//
// Confere por dentro que o usuário é membro ativo da fazenda (dá para publicar com --no-verify-jwt).
// Com RESEND_API_KEY manda pela API do Resend (remetente EMAIL_FROM); sem ela grava como "simulado".
// Sempre grava em email_log. Responde { ok, status, subject, results: [{ to, status, error? }] }.
import { createClient } from "npm:@supabase/supabase-js@2";
import { isEmailTemplate, type EmailDataMap, type EmailTemplate } from "../_shared/emailTemplates.ts";
import { APP_URL, CORS, deliver, hasResend, json, overall, validEmail } from "../_shared/mailer.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const db = createClient(SUPABASE_URL, SERVICE_KEY);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TO = 20;

interface Body {
  farmId: string;
  to: string[];
  template: EmailTemplate;
  data: Record<string, unknown>;
}

function parseBody(raw: unknown): { body: Body } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "envie um JSON com farmId, to, template e data" };
  const b = raw as Record<string, unknown>;
  if (typeof b.farmId !== "string" || !UUID.test(b.farmId)) return { error: "farmId precisa ser o id da fazenda" };
  if (!Array.isArray(b.to) || b.to.length === 0) return { error: "to precisa ter pelo menos um e-mail" };
  if (b.to.length > MAX_TO) return { error: `no máximo ${MAX_TO} destinatários por envio` };
  const bad = b.to.find((t) => !validEmail(t));
  if (bad !== undefined) return { error: `e-mail inválido: ${String(bad)}` };
  if (!isEmailTemplate(b.template)) return { error: "template desconhecido" };
  if (!b.data || typeof b.data !== "object") return { error: "data precisa ser um objeto com os dados do modelo" };
  return { body: { farmId: b.farmId, to: b.to as string[], template: b.template, data: b.data as Record<string, unknown> } };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "use POST" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "entre na plataforma para mandar e-mail" }, 401);

  // quem está chamando: valida o JWT com a chave anônima + o token do usuário
  const asUser = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: who, error: authErr } = await asUser.auth.getUser(token);
  if (authErr || !who?.user) return json({ error: "sua sessão venceu; entre de novo" }, 401);

  const parsed = parseBody(await req.json().catch(() => null));
  if ("error" in parsed) return json({ error: parsed.error }, 400);
  const { farmId, to, template, data } = parsed.body;

  // só membro ativo da fazenda manda e-mail em nome dela
  const { data: member, error: memberErr } = await db.from("farm_members").select("id").eq("farm_id", farmId).eq("user_id", who.user.id).eq("status", "ativo").maybeSingle();
  if (memberErr) return json({ error: "não deu para conferir a equipe da fazenda" }, 500);
  if (!member) return json({ error: "você não faz parte desta fazenda" }, 403);

  // nome da fazenda e endereço da plataforma: o front manda, mas o banco é quem vale
  const { data: farm } = await db.from("farms").select("name").eq("id", farmId).maybeSingle();
  const full = { ...data, farmName: farm?.name ?? (typeof data.farmName === "string" ? data.farmName : "Sua fazenda"), appUrl: typeof data.appUrl === "string" && data.appUrl ? data.appUrl : APP_URL };

  try {
    const { subject, results } = await deliver(db, farmId, to, template, full as unknown as EmailDataMap[typeof template]);
    const status = overall(results);
    return json({ ok: status !== "erro", status, subject, results, provider: hasResend() ? "resend" : "simulado" });
  } catch (e) {
    return json({ ok: false, status: "erro", error: e instanceof Error ? e.message : "não deu para montar o e-mail" }, 500);
  }
});
