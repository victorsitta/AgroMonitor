import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

type Props = {
  /** a etiqueta pequena em cima do título */
  eyebrow: string;
  title: string;
  sub: string;
  action: string;
  loading: boolean;
  error: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** a frase que leva para a outra página (entrar <-> criar conta) */
  other: { question: string; label: string; to: string };
  children: ReactNode;
};

/** a caixa do acesso: título, campos, um botão e o caminho para a outra página */
const AuthCard = ({ eyebrow, title, sub, action, loading, error, onSubmit, other, children }: Props) => (
  <div className="auth-box">
    <form className="auth-card" onSubmit={onSubmit} noValidate>
      <p className="lp-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="auth-sub">{sub}</p>

      <div className="auth-fields">{children}</div>

      <p id="auth-error" className="auth-error" aria-live="polite">{error}</p>
      <button className="auth-submit" type="submit" disabled={loading}>
        {loading ? <Loader2 className="auth-spin" size={18} aria-label="Enviando" /> : action}
      </button>
    </form>

    <p className="auth-other">
      {other.question} <Link to={other.to}>{other.label}</Link>
    </p>
  </div>
);

export default AuthCard;
