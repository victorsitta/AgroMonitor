import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

/** o que os dois formulários têm igual: conferir, enviar, mostrar o erro e ir para o painel */
export function useAuthForm<T extends Record<string, string>>(
  initial: T,
  check: (values: T) => [field: keyof T, message: string] | null,
  send: (values: T) => Promise<{ error: string | null }>,
) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<{ field?: keyof T; message: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const bind = (name: keyof T & string) => ({
    name,
    value: values[name],
    "aria-invalid": error?.field === name || undefined,
    "aria-describedby": error?.field === name ? "auth-error" : undefined,
    onChange: (e: { target: { value: string } }) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      setError(null);
    },
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const problem = check(values);
    if (problem) {
      const [field, message] = problem;
      setError({ field, message });
      (form.elements.namedItem(field as string) as HTMLInputElement | null)?.focus();
      return;
    }

    await run(() => send(values));
  };

  /** envia qualquer ação de entrada (o formulário ou o botão de exemplo) e vai para o painel se der certo */
  const run = async (action: () => Promise<{ error: string | null }>) => {
    setLoading(true);
    const result = await action();
    setLoading(false);
    if (result.error) setError({ message: result.error });
    else navigate("/dashboard");
  };

  return { values, bind, submit, run, loading, error: error?.message ?? "" };
}

export const validEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email);
