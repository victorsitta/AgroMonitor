import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  icon?: LucideIcon;
  label: ReactNode;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  /** cor do filete da esquerda, para situação (use LEVEL_COLOR) */
  color?: string;
  className?: string;
}

/** número com nome em cima e explicação embaixo: o bloco mínimo de informação */
const Stat = ({ icon: Icon, label, value, unit, hint, color, className }: Props) => (
  <div className={cn("surface relative min-w-0 rounded-lg border border-primary/40 bg-card px-3 py-2", color && "pl-4", className)}>
    {color && <span aria-hidden className="absolute inset-y-2 left-1.5 w-1 rounded-full" style={{ backgroundColor: color }} />}
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
      <span className="leading-tight">{label}</span>
    </div>
    <div
      className={cn(
        "mt-0.5 flex items-baseline gap-1 font-semibold leading-tight tracking-tight tabular-nums",
        // número fica grande e numa linha só; nome comprido diminui e quebra em vez de passar da borda
        typeof value === "string" && value.length > 11 ? "text-base [overflow-wrap:anywhere]" : "whitespace-nowrap text-xl",
      )}
    >
      {value}
      {unit && <span className="text-xs font-medium text-muted-foreground">{unit}</span>}
    </div>
    {hint && <div className="text-xs leading-tight text-muted-foreground">{hint}</div>}
  </div>
);

export default Stat;
