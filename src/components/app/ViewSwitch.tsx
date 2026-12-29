/** troca de visualização (diagrama · gráfico · tabela · mês · lista…): ícone em cima, nome embaixo */
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ViewOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: ViewOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

function ViewSwitch<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("surface inline-flex overflow-hidden rounded-md border border-primary/40 bg-card divide-x divide-primary/35", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex min-w-[3.75rem] flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] font-medium leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/[0.06] hover:text-foreground",
            )}
          >
            <o.icon className="h-4 w-4" aria-hidden />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default ViewSwitch;
