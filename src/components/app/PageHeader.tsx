import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  title: ReactNode;
  description?: ReactNode;
  /** botões: um principal, um secundário e o resto nos 3 pontinhos */
  actions?: ReactNode;
  /** o que fica embaixo do título, dentro do mesmo bloco */
  children?: ReactNode;
  className?: string;
}

/** título de toda tela, com o traço verde que marca o começo */
const PageHeader = ({ title, description, actions, children, className }: Props) => (
  <div className={cn("border-b-2 border-primary pb-2.5 print:border-black", className)}>
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold leading-tight tracking-tight lg:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div
          // no celular os botões apertam e o segundo perde o desenho: assim os 3 pontinhos ficam na mesma linha
          className="flex min-w-0 flex-wrap items-center gap-1.5 print:hidden max-sm:gap-1 max-sm:[&>*:not([aria-label])]:px-2 max-sm:[&>*:nth-child(2):not([aria-label])>svg]:hidden sm:shrink-0"
        >{actions}</div>}
    </div>
    {children}
  </div>
);

export default PageHeader;
