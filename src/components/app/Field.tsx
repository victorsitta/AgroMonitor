import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}

/** campo de formulário: nome em cima, dica ou erro embaixo */
const Field = ({ label, htmlFor, hint, error, children, className }: Props) => (
  <div className={cn("space-y-1 text-sm", className)}>
    <label htmlFor={htmlFor} className="block text-xs font-medium text-muted-foreground">
      {label}
    </label>
    {children}
    {error ? <p className="text-xs font-medium text-destructive">{error}</p> : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

export default Field;
