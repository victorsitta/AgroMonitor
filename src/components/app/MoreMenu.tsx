/** o menu de 3 pontinhos padrão: tudo que não é a ação principal nem a secundária mora aqui */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { MoreVertical, type LucideIcon } from "lucide-react";
import { SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface MenuItem {
  label: ReactNode;
  icon?: LucideIcon;
  onSelect?: () => void;
  /** rota interna */
  to?: string;
  /** link externo (abre em nova aba) */
  href?: string;
  danger?: boolean;
  disabled?: boolean;
}

interface Props {
  items: (MenuItem | "sep")[];
  /** cabeçalho do menu, opcional ("Silo D") */
  title?: string;
  label?: string;
  className?: string;
  align?: "start" | "end";
}

const MoreMenu = ({ items, title, label = "Mais ações", className, align = "end" }: Props) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="icon" className={cn("h-8 w-8 shrink-0", SOFT_HOVER, className)} aria-label={label} title={label}>
        <MoreVertical />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align={align} className={cn("min-w-48", SOFT_ITEMS)}>
      {title && (
        <>
          <DropdownMenuLabel className="text-xs text-muted-foreground">{title}</DropdownMenuLabel>
          <DropdownMenuSeparator />
        </>
      )}
      {items.map((it, i) => {
        if (it === "sep") return <DropdownMenuSeparator key={`sep-${i}`} />;
        const Icon = it.icon;
        const inner = (
          <>
            {Icon && <Icon className="h-4 w-4" aria-hidden />} {it.label}
          </>
        );
        const cls = cn("gap-2", it.danger && "text-destructive focus:text-destructive");
        if (it.to)
          return (
            <DropdownMenuItem key={i} asChild className={cls} disabled={it.disabled}>
              <Link to={it.to}>{inner}</Link>
            </DropdownMenuItem>
          );
        if (it.href)
          return (
            <DropdownMenuItem key={i} asChild className={cls} disabled={it.disabled}>
              <a href={it.href} target="_blank" rel="noreferrer">
                {inner}
              </a>
            </DropdownMenuItem>
          );
        return (
          <DropdownMenuItem key={i} className={cls} onSelect={it.onSelect} disabled={it.disabled}>
            {inner}
          </DropdownMenuItem>
        );
      })}
    </DropdownMenuContent>
  </DropdownMenu>
);

export default MoreMenu;
