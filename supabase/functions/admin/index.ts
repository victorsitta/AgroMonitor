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
import { sampleEmailData } from "../_shared/emailTemplates.ts";
import { APP_URL, CORS, deliver, json, overall, validEmail } from "../_shared/mailer.ts";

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
