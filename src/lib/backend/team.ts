/**
 * A equipe da fazenda: dono, funcionários e o nosso técnico.
 * Ao vivo lê e grava em `farm_members`; no exemplo fica num store só deste navegador.
 */
import { useCallback, useEffect, useState } from "react";
import { createStore, uid } from "@/lib/store";
import { friendlyError, isLive, supabase } from "./supabase";
import { currentFarmId, subscribeFarm } from "./sync";

export type Role = "dono" | "funcionario" | "tecnico";
export type MemberStatus = "ativo" | "convidado";

export interface Member {
  id: string;
  email: string;
  role: Role;
  status: MemberStatus;
  /** é a pessoa logada */
  me?: boolean;
}

export const ROLE_LABEL: Record<Role, string> = { dono: "Dono", funcionario: "Funcionário", tecnico: "Nosso técnico" };
export const ROLE_HINT: Record<Role, string> = {
  dono: "Vê e mexe em tudo, convida e remove pessoas",
  funcionario: "Vê e mexe em tudo, menos na equipe",
  tecnico: "Só olha; cuida da central e dos sensores",
};
export const ROLES: Role[] = ["dono", "funcionario", "tecnico"];

const seedTeam = (): Member[] => [
  { id: "m1", email: "voce@fazenda.com.br", role: "dono", status: "ativo", me: true },
  { id: "m2", email: "carlos.mendes@fazenda.com.br", role: "funcionario", status: "ativo" },
  { id: "m3", email: "tecnico@agromonitor.com.br", role: "tecnico", status: "ativo" },
];

/** equipe de exemplo; fica só neste navegador (não sobe para o banco) */
export const teamStore = createStore<Member[]>("team", seedTeam, { local: true });

/* ---------- regras puras ---------- */

export const validEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim());

/** o último dono não sai nem perde o papel: a fazenda precisa de um */
export const isLastOwner = (members: Member[], id: string) => {
  const m = members.find((x) => x.id === id);
  return Boolean(m && m.role === "dono" && members.filter((x) => x.role === "dono" && x.status === "ativo").length <= 1);
};

export function canRemove(members: Member[], id: string): string | null {
  if (isLastOwner(members, id)) return "A fazenda precisa de pelo menos um dono.";
  return null;
}

export function canChangeRole(members: Member[], id: string, role: Role): string | null {
  const m = members.find((x) => x.id === id);
  if (!m) return "Pessoa não encontrada.";
  if (m.role === role) return null;
  if (m.role === "dono" && isLastOwner(members, id)) return "Passe o papel de dono para outra pessoa antes.";
  return null;
}

export function canInvite(members: Member[], email: string): string | null {
  const e = email.trim().toLowerCase();
  if (!validEmail(e)) return "Digite um e-mail válido.";
  if (members.some((m) => m.email.toLowerCase() === e)) return "Essa pessoa já está na equipe.";
  return null;
}

/* ---------- hook ---------- */

interface MemberRow {
  id: string;
  user_id: string | null;
  role: Role;
  invited_email: string | null;
  status: MemberStatus;
}

export interface TeamApi {
  members: Member[];
  loading: boolean;
  error?: string;
  /** o banco está ligado e a fazenda já apareceu */
  live: boolean;
  /** quem está logado é dono (só o dono mexe na equipe) */
  canManage: boolean;
  invite: (email: string, role: Role) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  setRole: (id: string, role: Role) => Promise<string | null>;
  refresh: () => Promise<void>;
}

export function useTeam(user: { id: string; email: string } | null): TeamApi {
  const local = teamStore.use();
  const [remote, setRemote] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [farmId, setFarmId] = useState(currentFarmId());

  useEffect(() => subscribeFarm(() => setFarmId(currentFarmId())), []);

  const live = isLive() && Boolean(farmId);

  const refresh = useCallback(async () => {
    if (!supabase || !farmId) return;
    setLoading(true);
    const { data, error: e } = await supabase.from("farm_members").select("id, user_id, role, invited_email, status").eq("farm_id", farmId).order("created_at");
    setLoading(false);
    if (e) {
      setError(friendlyError(e, "Não deu para ler a equipe."));
      return;
    }
    setError(undefined);
    setRemote(
      ((data ?? []) as MemberRow[]).map((r) => ({
        id: r.id,
        email: r.invited_email ?? (r.user_id === user?.id ? user.email : "membro sem e-mail"),
        role: r.role,
        status: r.status,
        me: Boolean(user && r.user_id === user.id),
      })),
    );
  }, [farmId, user]);

  useEffect(() => {
    if (live) void refresh();
  }, [live, refresh]);

  const members = live ? remote : local.map((m) => (m.me && user ? { ...m, email: user.email } : m));
  const me = members.find((m) => m.me);
  const canManage = live ? me?.role === "dono" : true;

  const invite = async (email: string, role: Role) => {
    const problem = canInvite(members, email);
    if (problem) return problem;
    const e = email.trim().toLowerCase();
    if (live && supabase && farmId) {
      const { error: err } = await supabase.from("farm_members").insert({ farm_id: farmId, invited_email: e, role, status: "convidado" });
      if (err) return friendlyError(err, "Não deu para convidar agora.");
      await refresh();
    } else {
      teamStore.set((list) => [...list, { id: uid(), email: e, role, status: "convidado" }]);
    }
    return null;
  };

  const remove = async (id: string) => {
    const problem = canRemove(members, id);
    if (problem) return problem;
    if (live && supabase) {
      const { error: err } = await supabase.from("farm_members").delete().eq("id", id);
      if (err) return friendlyError(err, "Não deu para remover agora.");
      await refresh();
    } else {
      teamStore.set((list) => list.filter((m) => m.id !== id));
    }
    return null;
  };

  const setRole = async (id: string, role: Role) => {
    const problem = canChangeRole(members, id, role);
    if (problem) return problem;
    if (live && supabase) {
      const { error: err } = await supabase.from("farm_members").update({ role }).eq("id", id);
      if (err) return friendlyError(err, "Não deu para trocar o papel agora.");
      await refresh();
    } else {
      teamStore.set((list) => list.map((m) => (m.id === id ? { ...m, role } : m)));
    }
    return null;
  };

  return { members, loading, error, live, canManage, invite, remove, setRole, refresh };
}
