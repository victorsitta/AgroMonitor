import Field from "@/components/auth/Field";
import AuthCard from "@/components/auth/AuthCard";
import { useAuthForm, validEmail } from "@/components/auth/useAuthForm";
import { useAuth } from "@/context/AuthContext";

const Login = () => {
  const { signInUser } = useAuth();
  const { bind, submit, loading, error } = useAuthForm(
    { email: "", password: "" },
    ({ email, password }) => {
      if (!validEmail(email)) return ["email", "Digite um e-mail válido."];
      if (!password) return ["password", "Digite a sua senha."];
      return null;
    },
    ({ email, password }) => signInUser(email, password),
  );

  return (
    <AuthCard
      eyebrow="Entrar"
      title="Entre na sua conta"
      sub="Acompanhe a temperatura dos seus silos."
      action="Entrar"
      loading={loading}
      error={error}
      onSubmit={submit}
      other={{ question: "Ainda não tem conta?", label: "Criar conta", to: "/register" }}
    >
      <Field label="E-mail" type="email" placeholder="voce@fazenda.com.br" autoComplete="email" {...bind("email")} />
      <Field label="Senha" type="password" placeholder="Sua senha" autoComplete="current-password" {...bind("password")} />
    </AuthCard>
  );
};

export default Login;
