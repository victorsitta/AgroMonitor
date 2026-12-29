import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  icon: LucideIcon;
  title: ReactNode;
  /** o que fica na ponta direita do cabeçalho */
  side?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** todo bloco da plataforma: cabeçalho marcado, traço verde forte e o conteúdo embaixo */
const Panel = ({ icon: Icon, title, side, children, className, bodyClassName = "p-3" }: Props) => (
  <section className={cn("surface flex min-w-0 flex-col overflow-hidden rounded-lg border border-primary/40 bg-card", className)}>
    <header className="flex min-h-10 items-center gap-2 border-b-2 border-primary bg-primary/[0.05] px-3 py-1.5 dark:bg-primary/[0.08]">
      <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground shadow-sm">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h2 className="min-w-0 flex-1 truncate text-sm font-semibold leading-tight">{title}</h2>
      {side}
    </header>
    <div className={cn("min-w-0 flex-1", bodyClassName)}>{children}</div>
  </section>
);

export default Panel;
