import { useId, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** o que fica à direita do nome do campo (ex.: "Esqueci a senha") */
  aside?: ReactNode;
};

/** campo com o nome em cima; senha ganha o botão de mostrar e avisa do Caps Lock */
const Field = ({ label, aside, type = "text", onKeyUp, ...input }: Props) => {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const id = useId();
  const password = type === "password";
  const keyUp = (e: KeyboardEvent<HTMLInputElement>) => {
    if (password) setCaps(e.getModifierState("CapsLock"));
    onKeyUp?.(e);
  };

  return (
    <div className={`auth-field${password ? " password" : ""}${input["aria-invalid"] ? " bad" : ""}`}>
      <div className="auth-field-top">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div>
        <input {...input} id={id} type={password && show ? "text" : type} onKeyUp={keyUp} onBlur={(e) => { setCaps(false); input.onBlur?.(e); }} />
        {password && (
          <button type="button" className="auth-eye" onClick={() => setShow(!show)} aria-label={show ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`} aria-pressed={show}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {caps && (
        <p className="auth-caps" role="status">
          Caps Lock ligado
        </p>
      )}
    </div>
  );
};

export default Field;
