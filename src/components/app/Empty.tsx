import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  icon: LucideIcon;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** tela vazia que diz o que fazer, em vez de um espaço em branco */
const Empty = ({ icon: Icon, title, text, action, className }: Props) => (
  <div className={cn("m-3 flex items-center gap-3 rounded-md border border-dashed border-primary/35 bg-muted/30 px-4 py-4 text-sm", className)}>
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
      <Icon className="h-5 w-5" aria-hidden />
    </span>
    <div className="min-w-0 flex-1">
      <b className="block">{title}</b>
      {text && <span className="text-muted-foreground">{text}</span>}
    </div>
    {action}
  </div>
);

export default Empty;
