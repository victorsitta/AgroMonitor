/**
 * Quem está logado. Com o banco ligado (`isLive()`), usa a autenticação do Supabase e liga a
 * sincronização da fazenda ao entrar; sem banco, mantém o login de demonstração (qualquer e-mail
 * e senha de 6+ caracteres entram, guardado em localStorage).
 */
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { checkIsAdmin } from "@/lib/backend/admin";
import { isLive, supabase } from "@/lib/backend/supabase";
import { startSync, stopSync } from "@/lib/backend/sync";

type AppUser = {
  id: string;
  email: string;
};

type AuthContextType = {
  user: AppUser | null;
  loading: boolean;
  /** quem entrou é admin da plataforma (vê todas as fazendas); sempre falso sem banco */
  isAdmin: boolean;
  /** ainda conferindo no banco se é admin */
  adminLoading: boolean;
  signInUser: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpUser: (email: string, password: string) => Promise<{ error: string | null }>;
  signOutUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = "agromonitor_mock_user";

const toUser = (u: SupabaseUser | null | undefined): AppUser | null => (u ? { id: u.id, email: u.email ?? "" } : null);

/** o erro do Supabase em palavras de produtor */
function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials")) return "E-mail ou senha errados.";
  if (m.includes("email not confirmed")) return "Confirme o e-mail que mandamos antes de entrar.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Esse e-mail já tem conta. Entre com a senha.";
  if (m.includes("password") && (m.includes("at least") || m.includes("weak"))) return "Senha deve ter pelo menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (m.includes("invalid email") || m.includes("unable to validate email")) return "Digite um e-mail válido.";
  if (m.includes("fetch") || m.includes("network")) return "Sem conexão. Confira a internet e tente de novo.";
  return "Não deu para entrar agora. Tente de novo em instantes.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  // a resposta do is_admin vale para um usuário: enquanto não há resposta para quem está logado, "ainda conferindo"
  const [admin, setAdmin] = useState<{ userId?: string; value: boolean }>({ value: false });

  // sessão: do Supabase quando ao vivo; do localStorage no exemplo (sobrevive a recarregar)
  useEffect(() => {
    if (!supabase) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
      setLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(toUser(data.session?.user));
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(toUser(session?.user));
      setLoading(false);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // com o banco ligado, a fazenda sincroniza enquanto alguém está logado;
  // antes, confere se é admin da plataforma (o admin abre a fazenda escolhida, não cria a dele)
  const userId = user?.id;
  useEffect(() => {
    if (!isLive()) return;
    if (!userId || !user) {
      stopSync();
      setAdmin({ value: false });
      return;
    }
    let active = true;
    void (async () => {
      const isAdmin = await checkIsAdmin();
      if (!active) return;
      setAdmin({ userId, value: isAdmin });
      void startSync(user, { admin: isAdmin });
    })();
    return () => {
      active = false;
    };
    // só o id importa: trocar de usuário religa; o mesmo usuário não
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function signInUser(email: string, password: string): Promise<{ error: string | null }> {
    if (!email || !password) {
      return { error: "Preencha email e senha" };
    }
    if (password.length < 6) {
      return { error: "Senha deve ter pelo menos 6 caracteres" };
    }
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return { error: error ? translateAuthError(error.message) : null };
    }

    // Aceita qualquer email + senha com pelo menos 6 caracteres
    const mockUser: AppUser = { id: "mock-user-001", email };
    setUser(mockUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
    return { error: null };
  }

  async function signUpUser(email: string, password: string): Promise<{ error: string | null }> {
    if (!email || !password) {
      return { error: "Preencha email e senha" };
    }
    if (password.length < 6) {
      return { error: "Senha deve ter pelo menos 6 caracteres" };
    }
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
      if (error) return { error: translateAuthError(error.message) };
      // projeto com confirmação de e-mail ligada: a conta existe, mas só entra depois de confirmar
      if (!data.session) return { error: `Conta criada. Confirme o e-mail que mandamos para ${email.trim()} e depois entre.` };
      return { error: null };
    }

    const mockUser: AppUser = { id: "mock-user-001", email };
    setUser(mockUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
    return { error: null };
  }

  async function signOutUser() {
    if (supabase) {
      stopSync();
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin: Boolean(user) && admin.userId === user?.id && admin.value, adminLoading: isLive() && Boolean(user) && admin.userId !== user?.id, signInUser, signUpUser, signOutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
