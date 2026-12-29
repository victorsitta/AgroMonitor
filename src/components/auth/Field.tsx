import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

/** campo com o nome em cima; senha ganha o botão de mostrar */
const Field = ({ label, type = "text", ...input }: Props) => {
  const [show, setShow] = useState(false);
  const id = useId();
  const password = type === "password";

  return (
    <div className={`auth-field${password ? " password" : ""}${input["aria-invalid"] ? " bad" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div>
        <input {...input} id={id} type={password && show ? "text" : type} />
        {password && (
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
};

export default Field;
