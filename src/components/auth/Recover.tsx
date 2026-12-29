import { useState, type FormEvent } from "react";
import { isLive, supabase, friendlyError } from "@/lib/backend/supabase";
import AuthCard from "./AuthCard";
import Field from "./Field";
import { validEmail } from "./useAuthForm";

/** "Esqueci a senha": manda o link de troca por e-mail (ao vivo) ou explica o modo exemplo */
const Recover = ({ email: initial, onBack }: { email: string; onBack: () => void }) => {
  const [email, setEmail] = useState(initial);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validEmail(email)) {
      setError("Digite o e-mail da sua conta.");
      return;
    }
    setError("");
    if (!isLive() || !supabase) {
      setDone("Modo exemplo: qualquer senha com 6 letras ou mais entra. Com o banco ligado, o link chega no seu e-mail.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
    setLoading(false);
    if (err) setError(friendlyError(err, "Não deu para mandar o link agora. Tente de novo em instantes."));
    else setDone(`Link enviado para ${email}. Abra o e-mail e escolha a senha nova.`);
  };

  return (
    <AuthCard
      eyebrow="Recuperar senha"
      title="Esqueceu a senha?"
      sub="Mandamos um link para o seu e-mail; nele você escolhe uma senha nova."
      action="Mandar o link"
      loadingLabel="Enviando…"
      loading={loading}
      error={error}
      success={done}
      onSubmit={submit}
      other={{ question: "Lembrou?", label: "Voltar para entrar", onClick: onBack }}
    >
      <Field
        label="E-mail"
        type="email"
        name="email"
        placeholder="voce@fazenda.com.br"
        autoComplete="email"
        autoFocus
        value={email}
        aria-invalid={Boolean(error) || undefined}
        onChange={(e) => {
          setEmail(e.target.value);
          setError("");
          setDone("");
        }}
      />
    </AuthCard>
  );
};

export default Recover;
