import { Link } from "react-router-dom";
import Field from "@/components/auth/Field";
import AuthCard from "@/components/auth/AuthCard";
import { useAuthForm, validEmail } from "@/components/auth/useAuthForm";
import { useAuth } from "@/context/AuthContext";

const MIN = 6;

const Register = () => {
  const { signUpUser } = useAuth();
  const { values, bind, submit, loading, error } = useAuthForm(
    { email: "", password: "" },
    ({ email, password }) => {
      if (!validEmail(email)) return ["email", "Digite um e-mail válido."];
      if (password.length < MIN) return ["password", `A senha precisa de pelo menos ${MIN} caracteres.`];
      return null;
    },
    ({ email, password }) => signUpUser(email, password),
  );
  // uma barra para o mínimo, outra para senha comprida, outra para misturar letra e número
  const { password } = values;
  const long = password.length >= MIN;
  const level = long ? 1 + Number(password.length >= 10) + Number(/\d/.test(password) && /\D/.test(password)) : 0;
  const hint = !password ? `Pelo menos ${MIN} caracteres` : !long ? `Faltam ${MIN - password.length}` : level === 3 ? "Senha forte" : level === 2 ? "Senha boa" : "Senha aceita";

  return (
    <AuthCard
      eyebrow="Criar conta"
      title="Crie a sua conta"
      sub="Só precisa de e-mail e senha. A fazenda e os silos você cadastra lá dentro."
      action="Criar conta"
      loadingLabel="Criando…"
      loading={loading}
      error={error}
      onSubmit={submit}
      other={{ question: "Já tem conta?", label: "Entrar", to: "/login" }}
      note={
        <>
          Ao criar a conta você aceita os <Link to="/legal">termos de uso e a política de privacidade</Link>.
        </>
      }
    >
      <Field label="E-mail" type="email" placeholder="voce@fazenda.com.br" autoComplete="email" autoFocus inputMode="email" {...bind("email")} />
      <Field label="Senha" type="password" placeholder="Crie uma senha" autoComplete="new-password" {...bind("password")} />
      <div className={`auth-strength level-${level}`}>
        {[0, 1, 2].map((i) => (
          <i key={i} className={i < level ? "on" : undefined} />
        ))}
        <span aria-live="polite">{hint}</span>
      </div>
    </AuthCard>
  );
};

export default Register;
