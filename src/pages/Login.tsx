import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, PlayCircle } from "lucide-react";
import Field from "@/components/auth/Field";
import AuthCard from "@/components/auth/AuthCard";
import Recover from "@/components/auth/Recover";
import { useAuthForm, validEmail } from "@/components/auth/useAuthForm";
import { useAuth } from "@/context/AuthContext";
import { isLive } from "@/lib/backend/supabase";

const DEMO = { email: "demo@exemplo.com", password: "agromonitor123" };

const Login = () => {
  const { signInUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const recovering = params.get("modo") === "recuperar";
  const [demoLoading, setDemoLoading] = useState(false);
  const { values, bind, submit, loading, error, run } = useAuthForm(
    { email: "", password: "" },
    ({ email, password }) => {
      if (!validEmail(email)) return ["email", "Digite um e-mail válido."];
      if (!password) return ["password", "Digite a sua senha."];
      return null;
    },
    ({ email, password }) => signInUser(email, password),
  );

  if (recovering) return <Recover email={values.email} onBack={() => setParams({})} />;

  const demo = async () => {
    setDemoLoading(true);
    await run(() => signInUser(DEMO.email, DEMO.password));
    setDemoLoading(false);
  };

  return (
    <AuthCard
      eyebrow="Entrar"
      title="Entre na sua conta"
      sub="Acompanhe a temperatura dos seus silos de onde estiver."
      action="Entrar"
      loadingLabel="Entrando…"
      loading={loading}
      error={error}
      onSubmit={submit}
      other={{ question: "Ainda não tem conta?", label: "Criar conta", to: "/register" }}
      after={
        !isLive() && (
          <>
            <p className="auth-or" aria-hidden>
              <span>ou</span>
            </p>
            <button type="button" className="auth-ghost" onClick={demo} disabled={demoLoading || loading}>
              {demoLoading ? <Loader2 className="auth-spin" size={18} aria-hidden /> : <PlayCircle size={18} aria-hidden />}
              Ver a plataforma com dados de exemplo
            </button>
          </>
        )
      }
    >
      <Field label="E-mail" type="email" placeholder="voce@fazenda.com.br" autoComplete="email" autoFocus inputMode="email" {...bind("email")} />
      <Field
        label="Senha"
        type="password"
        placeholder="Sua senha"
        autoComplete="current-password"
        aside={
          <button type="button" className="auth-link" onClick={() => setParams({ modo: "recuperar" })}>
            Esqueci a senha
          </button>
        }
        {...bind("password")}
      />
    </AuthCard>
  );
};

export default Login;
