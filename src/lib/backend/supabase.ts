/**
 * O cliente do banco. Só existe quando `VITE_SUPABASE_URL` e a chave pública (`VITE_SUPABASE_PUBLISHABLE_KEY`,
 * a nova `sb_publishable_…`, ou `VITE_SUPABASE_ANON_KEY`, a antiga e a do banco local) estão
 * definidas (`.env.local` no computador, variáveis do projeto no Cloudflare). Sem elas, `supabase`
 * é `null`, `isLive()` é falso e a plataforma roda inteira com dados de exemplo.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || "";
/** a chave pública: a nova tem preferência; pode ir para o navegador, quem protege os dados são as regras do banco */
export const SUPABASE_KEY = ((import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) || (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || "").trim();

export const SUPABASE_URL = url.replace(/\/+$/, "");

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/** o banco está configurado neste build? */
export const isLive = () => supabase !== null;

/**
 * endereço que a central chama para mandar leituras. No projeto da nuvem a função `ingest` foi criada pelo
 * painel com o nome sorteado `smooth-task`, e o endereço de uma função não muda depois. `VITE_INGEST_FUNCTION`
 * troca o nome sem mexer aqui (se um dia ela for recriada).
 */
export function ingestUrl(u: string = SUPABASE_URL): string {
  if (!u) return "";
  const name = (import.meta.env.VITE_INGEST_FUNCTION as string | undefined)?.trim() || (isLocalBackend(u) ? "ingest" : "smooth-task");
  return `${u}/functions/v1/${name}`;
}

/** é o banco local do computador (Docker), e não um projeto na nuvem? */
export function isLocalBackend(u: string = SUPABASE_URL): boolean {
  try {
    const host = new URL(u).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
  } catch {
    return false;
  }
}

/** o endereço do projeto para mostrar na tela (sem a chave): "127.0.0.1:54321 · banco local" */
export function projectLabel(u: string = SUPABASE_URL): string {
  if (!u) return "não configurado";
  try {
    const parsed = new URL(u);
    return `${parsed.host}${isLocalBackend(u) ? " · banco local" : ""}`;
  } catch {
    return u;
  }
}

/** mensagem curta, em linguagem de produtor, para um erro do banco */
export function friendlyError(e: unknown, fallback = "O banco não respondeu. Tente de novo em instantes.") {
  const err = e as { message?: unknown; code?: unknown } | null;
  const msg = e instanceof Error ? e.message : typeof e === "object" && err && "message" in err ? String(err.message) : "";
  const code = typeof e === "object" && err && typeof err.code === "string" ? err.code : "";
  if (code === "42P01" || /relation .* does not exist|schema cache/i.test(msg)) return "As tabelas ainda não existem neste banco. Rode supabase/01_schema.sql (ou npm run db:reset).";
  if (/fetch|network|Failed to fetch|ECONNREFUSED/i.test(msg)) return "Sem conexão com o banco. Confira a internet (ou se o banco local está de pé: npm run db:start).";
  if (code === "42501" || /permission|policy|row-level/i.test(msg)) return "Sua conta não tem permissão para isso nesta fazenda.";
  if (/JWT|token|session|Invalid API key/i.test(msg)) return "Sua sessão venceu. Entre de novo.";
  return fallback;
}

export interface ConnectionCheck {
  ok: boolean;
  /** quanto demorou, em ms */
  ms: number;
  /** o que dizer para o produtor */
  message: string;
}

/** um select leve em `farms` para saber se o banco responde e se as tabelas existem */
export async function testConnection(client: Pick<SupabaseClient, "from"> | null = supabase): Promise<ConnectionCheck> {
  if (!client) return { ok: false, ms: 0, message: "O banco não está configurado neste build: a plataforma está no modo exemplo." };
  const t0 = Date.now();
  try {
    const { error } = await client.from("farms").select("id", { head: true, count: "exact" }).limit(1);
    const ms = Date.now() - t0;
    if (error) return { ok: false, ms, message: friendlyError(error, "O banco respondeu com erro. Confira a URL e a chave no .env.local.") };
    return { ok: true, ms, message: `Banco respondeu em ${ms} ms.` };
  } catch (e) {
    return { ok: false, ms: Date.now() - t0, message: friendlyError(e) };
  }
}
