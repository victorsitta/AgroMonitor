import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

type Props = {
  /** a etiqueta pequena em cima do título */
  eyebrow: string;
  title: string;
  sub: string;
  action: string;
  /** o texto do botão enquanto envia ("Entrando…") */
  loadingLabel?: string;
  loading: boolean;
  error: string;
  /** mensagem verde no lugar do erro (ex.: "Link enviado") */
  success?: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** a frase que leva para a outra página (entrar <-> criar conta) */
  other?: { question: string; label: string; to?: string; onClick?: () => void };
  /** linha pequena embaixo do botão (termos, aviso) */
  note?: ReactNode;
  /** o que vem depois do botão (ex.: "ou" + entrar com dados de exemplo) */
  after?: ReactNode;
  children: ReactNode;
};

/** a caixa do acesso: título, campos, um botão e o caminho para a outra página */
const AuthCard = ({ eyebrow, title, sub, action, loadingLabel, loading, error, success, onSubmit, other, note, after, children }: Props) => (
  <div className="auth-box">
    <form className="auth-card" onSubmit={onSubmit} noValidate>
      <p className="lp-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="auth-sub">{sub}</p>

      <div className="auth-fields">{children}</div>

      <p id="auth-error" className={success && !error ? "auth-error ok" : "auth-error"} role={error ? "alert" : undefined} aria-live="polite">
        {error || success}
      </p>
      <button className="auth-submit" type="submit" disabled={loading} aria-busy={loading || undefined}>
        {loading ? (
          <>
            <Loader2 className="auth-spin" size={18} aria-hidden /> {loadingLabel ?? action}
          </>
        ) : (
          action
        )}
      </button>
      {note && <p className="auth-note">{note}</p>}
      {after}
    </form>

    {other && (
      <p className="auth-other">
        {other.question}{" "}
        {other.to ? (
          <Link to={other.to}>{other.label}</Link>
        ) : (
          <button type="button" onClick={other.onClick}>
            {other.label}
          </button>
        )}
      </p>
    )}
  </div>
);

export default AuthCard;
