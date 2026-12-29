import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "green" | "amber" | "red" | "blue" | "teal" | "slate" | "gray";

/** cores de estado para selos (carga, evento, equipamento): sempre com ícone ou palavra junto */
const TONES: Record<Tone, string> = {
  green: "bg-[#0aac23]/10 text-[#0a6b1a] dark:bg-[#0aac23]/20 dark:text-[#5fd97a]",
  amber: "bg-[#fbb315]/20 text-[#6b4a00] dark:bg-[#fbb315]/25 dark:text-[#fcd270]",
  red: "bg-[#dc3c3d]/10 text-[#a01f20] dark:bg-[#dc3c3d]/20 dark:text-[#f28b8b]",
  blue: "bg-[#257de0]/10 text-[#1a5aa8] dark:bg-[#257de0]/20 dark:text-[#8ec0f5]",
  teal: "bg-[#0d9488]/10 text-[#0b6b63] dark:bg-[#0d9488]/20 dark:text-[#6fd3c9]",
  slate: "bg-secondary text-secondary-foreground",
  gray: "bg-muted text-muted-foreground line-through",
};

interface Props {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  title?: string;
}

const Chip = ({ tone = "slate", icon: Icon, children, className, title }: Props) => (
  <span title={title} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]", TONES[tone], className)}>
    {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
    {children}
  </span>
);

export default Chip;
