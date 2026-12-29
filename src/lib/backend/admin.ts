/**
 * A central de admin: o que o dono da AgroMonitor vê e faz por cima de todas as fazendas.
 * Uma função por RPC do banco (`admin_*`, só admin consegue chamar) e `adminCall` para a
 * Edge Function `admin` (criar cliente, trocar senha, apagar usuário, link de convite, e-mail de teste).
 * Sem banco (`isLive()` falso) tudo rejeita: a central não tem modo de exemplo.
 */
import { friendlyError, isLive, supabase, SUPABASE_KEY, SUPABASE_URL } from "./supabase";

export const ADMIN_OFFLINE = "A central de admin precisa do banco ligado.";
/** senha mínima que a Edge Function aceita */
export const ADMIN_PASSWORD_MIN = 8;

/* ---------- o que o banco devolve ---------- */

export interface AdminOverview {
  farms: number;
  farms_demo: number;
  users: number;
  admins: number;
  gateways_online: number;
  gateways_offline: number;
  alerts_open: number;
  emails_24h: number;
  emails_failed_7d: number;
  readings_24h: number;
  loads_open: number;
  cron_ok: boolean;
}

export interface AdminFarmRow {
  id: string;
  name: string;
  demo: boolean;
  created_at: string;
  owner_email: string | null;
  members: number;
  silos: number;
  gateway_name: string | null;
  gateway_last_seen: string | null;
  gateway_online: boolean;
  alerts_open: number;
  emails_7d: number;
  readings_24h: number;
  last_reading_at: string | null;
  loads_open: number;
  state_updated_at: string | null;
}

export type MemberRole = "dono" | "funcionario" | "tecnico";
export type MemberStatus = "ativo" | "convidado";

export interface AdminMember {
  /** id da linha em farm_members (um convite pendente não tem user_id) */
  id: string;
  user_id: string | null;
  email: string;
  name: string | null;
  role: MemberRole;
  status: MemberStatus;
  created_at: string;
}

export interface AdminSilo {
  id: string;
  code: string;
  name: string;
  grain: string;
  capacity_t: number;
  cables: number;
  points: number;
  last_reading_at: string | null;
  max_temp: number | null;
}

export interface AdminGateway {
  id: string;
  name: string;
  last_seen_at: string | null;
  battery: number | null;
  signal: number | null;
  firmware: string | null;
  online: boolean;
}

export interface AdminGatewayRow extends AdminGateway {
  farm_id: string;
  farm_name: string;
  readings_24h: number;
}

export type AlertLevel = "atencao" | "critico";

export interface AdminAlert {
  key: string;
  level: AlertLevel;
  notified_at: string;
}

export interface AdminAlertRow extends AdminAlert {
  farm_id: string;
  farm_name: string;
}

export type EmailStatus = "enviado" | "simulado" | "erro";

export interface AdminEmail {
  id: string;
  to: string | null;
  subject: string | null;
  status: EmailStatus | null;
  kind: string | null;
  created_at: string;
  error: string | null;
}

export interface AdminEmailRow extends AdminEmail {
  farm_id: string | null;
  farm_name: string | null;
}

export interface AdminLoadLink {
  token: string;
  load_id: string;
  summary: string | null;
  expires_at: string | null;
}

export interface AdminStateDoc {
  key: string;
  version: number;
  updated_at: string | null;
}

export interface AdminFarmDetail {
  farm: { id: string; name: string; demo: boolean; created_at: string };
  members: AdminMember[];
  silos: AdminSilo[];
  gateways: AdminGateway[];
  alerts: AdminAlert[];
  emails: AdminEmail[];
  links: AdminLoadLink[];
  state: AdminStateDoc[];
}

export interface AdminUserFarm {
  farm_id: string;
  farm_name: string;
  role: MemberRole;
  status: MemberStatus;
}

export interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  confirmed: boolean;
  is_admin: boolean;
  farms: AdminUserFarm[];
}

export interface AdminAdmin {
  user_id: string;
  email: string;
  created_at: string;
}

export interface AdminCronJob {
  jobname: string;
  schedule: string;
  active: boolean;
  last_run_at: string | null;
  last_status: string | null;
}

/* ---------- a chamada ---------- */

/** o erro do banco em texto: a RPC já fala português ("só admin", "usuário não existe"); o resto vira frase de produtor */
export function adminErrorText(e: unknown): string {
  const err = e as { message?: unknown; code?: unknown } | null;
  const msg = e instanceof Error ? e.message : typeof e === "object" && err && "message" in err ? String(err.message) : "";
  if (!msg) return friendlyError(e);
  if (/does not exist|schema cache|Failed to fetch|ECONNREFUSED|network|JWT|Invalid API key/i.test(msg)) return friendlyError(e);
  return msg;
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  if (!isLive() || !supabase) throw new Error(ADMIN_OFFLINE);
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(adminErrorText(error));
  return data as T;
}

const list = <T>(data: T[] | null | undefined): T[] => (Array.isArray(data) ? data : []);

/** quem está logado é admin da plataforma? Sem banco ou com erro, não */
export async function checkIsAdmin(): Promise<boolean> {
  if (!isLive() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc("is_admin");
    return !error && data === true;
  } catch {
    return false;
  }
}

export const adminOverview = () => rpc<AdminOverview>("admin_overview");
export const adminFarms = async () => list(await rpc<AdminFarmRow[]>("admin_farms"));
export const adminFarm = (farmId: string) => rpc<AdminFarmDetail>("admin_farm", { p_farm: farmId });
export const adminGateways = async () => list(await rpc<AdminGatewayRow[]>("admin_gateways"));
export const adminEmails = async (limit = 100) => list(await rpc<AdminEmailRow[]>("admin_emails", { p_limit: limit }));
export const adminAlerts = async () => list(await rpc<AdminAlertRow[]>("admin_alerts"));
export const adminUsers = async () => list(await rpc<AdminUser[]>("admin_users"));
export const adminAdmins = async () => list(await rpc<AdminAdmin[]>("admin_admins"));
export const adminCron = async () => list(await rpc<AdminCronJob[]>("admin_cron"));

export const adminAdd = (email: string) => rpc<void>("admin_add", { p_email: email.trim().toLowerCase() });
export const adminRemove = (userId: string) => rpc<void>("admin_remove", { p_user: userId });
export const adminSetMember = (farmId: string, email: string, role: MemberRole, status: MemberStatus = "ativo") =>
  rpc<void>("admin_set_member", { p_farm: farmId, p_email: email.trim().toLowerCase(), p_role: role, p_status: status });
/** `memberOrUserId`: o id da linha (serve também para convite pendente) ou o id do usuário */
export const adminRemoveMember = (farmId: string, memberOrUserId: string) => rpc<void>("admin_remove_member", { p_farm: farmId, p_user: memberOrUserId });
export const adminRenameFarm = (farmId: string, name: string) => rpc<void>("admin_rename_farm", { p_farm: farmId, p_name: name.trim() });
export const adminSetDemo = (farmId: string, demo: boolean) => rpc<void>("admin_set_demo", { p_farm: farmId, p_demo: demo });
export const adminDeleteFarm = (farmId: string) => rpc<void>("admin_delete_farm", { p_farm: farmId });
export const adminCreateFarm = (name: string, ownerEmail?: string, demo = false) =>
  rpc<string>("admin_create_farm", { p_name: name.trim(), p_owner_email: ownerEmail?.trim().toLowerCase() || null, p_demo: demo });
export const adminSeedDemo = (farmId: string) => rpc<void>("admin_seed_demo", { p_farm: farmId });
export const adminSimulateTick = () => rpc<void>("admin_simulate_tick");

/* ---------- a Edge Function `admin` ---------- */

export interface AdminActions {
  create_client: {
    input: { email: string; password?: string; name?: string; farm_name: string; demo?: boolean };
    output: { user_id: string; farm_id: string; invite_url?: string };
  };
  reset_password: { input: { user_id: string; password: string }; output: { ok?: boolean } };
  delete_user: { input: { user_id: string }; output: { ok?: boolean } };
  invite_link: { input: { email: string }; output: { url: string } };
  send_test_email: { input: { to: string }; output: { ok?: boolean; status?: string; error?: string } };
}

export type AdminAction = keyof AdminActions;

export const adminFunctionUrl = () => (SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/admin` : "");

/** chama a Edge Function `admin` com a sessão de quem está logado; devolve o JSON ou lança o `error` dela */
export async function adminCall<A extends AdminAction>(action: A, payload: AdminActions[A]["input"]): Promise<AdminActions[A]["output"]> {
  if (!isLive() || !supabase) throw new Error(ADMIN_OFFLINE);
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sua sessão venceu. Entre de novo.");
  let res: Response;
  try {
    res = await fetch(adminFunctionUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY },
      body: JSON.stringify({ action, ...payload }),
    });
  } catch (e) {
    throw new Error(friendlyError(e, "O servidor da central não respondeu."));
  }
  const body = (await res.json().catch(() => ({}))) as { error?: unknown } & Record<string, unknown>;
  if (!res.ok || body.error) {
    const text = typeof body.error === "string" && body.error ? body.error : `O servidor da central respondeu com erro ${res.status}.`;
    throw new Error(text);
  }
  return body as AdminActions[A]["output"];
}
