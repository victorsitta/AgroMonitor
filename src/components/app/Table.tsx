import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** tabela compacta com as divisórias da plataforma; rola de lado no celular */
export const DataTable = ({ children, className, dense }: { children: ReactNode; className?: string; dense?: boolean }) => (
  <div className={cn("relative overflow-x-auto", className)}>
    <table className={cn("w-full text-sm", dense ? "[&_td]:py-1 [&_th]:py-1" : "[&_td]:py-1.5 [&_th]:py-1.5")}>{children}</table>
  </div>
);

export const Th = ({ className, right, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { right?: boolean }) => (
  <th scope="col" className={cn("whitespace-nowrap px-2 text-left text-[11px] font-semibold leading-tight tracking-wide text-muted-foreground first:pl-3 last:pr-3", right && "text-right", className)} {...props} />
);

export const Td = ({ className, right, num, ...props }: TdHTMLAttributes<HTMLTableCellElement> & { right?: boolean; num?: boolean }) => (
  <td className={cn("px-2 align-middle first:pl-3 last:pr-3", (right || num) && "text-right", num && "tabular-nums", className)} {...props} />
);

export const THead = ({ children }: { children: ReactNode }) => <thead className="border-b-2 border-primary/50 bg-muted/60 dark:bg-muted/30">{children}</thead>;

export const Tr = ({ children, className, onClick, selected }: { children: ReactNode; className?: string; onClick?: () => void; selected?: boolean }) => (
  <tr
    onClick={onClick}
    className={cn("border-b border-primary/40 last:border-0", "transition-colors", onClick && "cursor-pointer hover:bg-primary/[0.05]", selected && "bg-primary/[0.07] shadow-[inset_3px_0_0_hsl(var(--primary))]", className)}
  >
    {children}
  </tr>
);
