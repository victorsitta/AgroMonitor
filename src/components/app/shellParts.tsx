/**
 * Peças da casca que a plataforma (AppShell) e a central de admin (AdminShell) dividem:
 * a barra lateral verde-escura, o estado recolhido, o selo do banco, a faixa de sem rede,
 * o menu de aparência e a barra de baixo do celular. Mudar aqui muda nas duas casca.
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { AlertTriangle, ChevronsLeft, ChevronsRight, Leaf, Moon, Sun, SunMoon, WifiOff, type LucideIcon } from "lucide-react";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { LAST_AGE_MIN } from "@/data/siloData";
import { useBackendStatus } from "@/lib/backend/status";
import { fmtTime } from "@/lib/dates";
import { useOnline } from "@/lib/pwa";
import { setTheme, THEME_LABEL, useTheme, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { ago } from "@/components/silo/ui";

export const THEME_ICON: Record<ThemePref, LucideIcon> = { claro: Sun, escuro: Moon, auto: SunMoon };
export const THEME_ORDER: ThemePref[] = ["claro", "escuro", "auto"];

/** faz o componente renderizar de novo a cada minuto ("sync há 3 min") */
export function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}

export function Badge({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={cn("grid h-4 min-w-4 place-items-center rounded-full bg-[#dc3c3d] px-1 text-[10px] font-bold leading-none text-white", className)} aria-label={`${count} abertos`}>
      {count}
    </span>
  );
}

const SIDEBAR_KEY = "agromonitor_sidebar";
const readCollapsed = () => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "recolhida";
  } catch {
    return false;
  }
};

/** a barra lateral recolhida (só ícones) ou aberta; a escolha fica no navegador */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggle = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, c ? "aberta" : "recolhida");
      } catch {
        // sem localStorage: vale só nesta visita
      }
      return !c;
    });
  }, []);
  return { collapsed, toggle };
}

/* ---------- barra lateral ---------- */

/** o <aside> verde-escuro, fixo à esquerda no computador */
export const sidebarClass = (collapsed: boolean) =>
  cn(
    "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/10 bg-[linear-gradient(180deg,hsl(var(--sidebar-background)),hsl(var(--sidebar-background-2)))] text-[hsl(var(--sidebar-foreground))] shadow-[inset_-1px_0_0_rgba(255,255,255,0.04)] transition-[width] duration-200 motion-reduce:transition-none lg:flex print:hidden",
    collapsed ? "w-16" : "w-60",
  );

/** o item do menu lateral: verde cheio quando ativo */
export const sidebarItemClass = (active: boolean, collapsed: boolean) =>
  cn(
    "relative flex h-9 items-center gap-2.5 rounded-md text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/60",
    collapsed ? "justify-center px-0" : "px-2.5",
    active ? "bg-[hsl(var(--sidebar-active))] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(0,0,0,0.25)]" : "text-white/80 hover:bg-white/10 hover:text-white",
  );

/** a marca no alto da barra lateral: folha, nome e a linha de baixo (fazenda ou "Central") */
export function SidebarBrand({ to, name, sub, collapsed }: { to: string; name: string; sub: string; collapsed: boolean }) {
  return (
    <Link to={to} title={collapsed ? `${name} · ${sub}` : undefined} className={cn("flex items-center gap-2.5 pb-4 pt-5 outline-none focus-visible:ring-2 focus-visible:ring-white/60", collapsed ? "justify-center px-2" : "px-4")}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[hsl(var(--sidebar-active))] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
        <Leaf className="h-4.5 w-4.5" aria-hidden />
      </span>
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight">{name}</span>
          <span className="block truncate text-xs text-white/60">{sub}</span>
        </span>
      )}
    </Link>
  );
}

export interface ShellItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** mostra o número de avisos abertos */
  badge?: boolean;
}

/** um grupo do menu lateral (título pequeno + itens) */
export function SidebarGroup({ title, items, collapsed, isActive, open = 0 }: { title: string; items: ShellItem[]; collapsed: boolean; isActive: (to: string) => boolean; open?: number }) {
  return (
    <div>
      {collapsed ? <span aria-hidden className="mx-2 mb-1 block border-t border-white/15 first:hidden" /> : <p className="px-2 pb-1 text-[11px] font-medium text-white/55">{title}</p>}
      <ul className="space-y-0.5">
        {items.map((item) => {
          const active = isActive(item.to);
          return (
            <li key={item.to}>
              <NavLink to={item.to} aria-current={active ? "page" : undefined} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} className={sidebarItemClass(active, collapsed)}>
                <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                {!collapsed && <span className="flex-1">{item.label}</span>}
                {item.badge && <Badge count={open} className={cn(collapsed && "absolute right-1 top-1 h-3.5 min-w-3.5 px-0.5 text-[9px]")} />}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** o botão de recolher/abrir no pé da barra lateral */
export function SidebarCollapse({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Abrir o menu" : "Recolher o menu"}
      title={collapsed ? "Abrir o menu" : "Recolher o menu"}
      className={cn(
        "flex h-9 items-center gap-2 border-t border-white/10 text-xs text-white/60 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60",
        collapsed ? "justify-center" : "px-4",
      )}
    >
      {collapsed ? <ChevronsRight className="h-4 w-4" aria-hidden /> : <ChevronsLeft className="h-4 w-4" aria-hidden />}
      {!collapsed && "Recolher"}
    </button>
  );
}

/* ---------- barra de cima ---------- */

export const TOPBAR_CLASS = "flex h-12 items-center gap-2 border-b border-primary/25 bg-card/90 px-4 shadow-[0_1px_2px_hsl(var(--foreground)/0.05)] backdrop-blur md:gap-3 md:px-6";

/** a marca na barra de cima, só no celular e tablet (no computador ela está na lateral) */
export function MobileBrand({ to, label = "AgroMonitor" }: { to: string; label?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 lg:hidden">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-white">
        <Leaf className="h-4 w-4" aria-hidden />
      </span>
      <span className="text-[15px] font-semibold tracking-tight max-[360px]:hidden">{label}</span>
    </Link>
  );
}

export const AVATAR_TRIGGER_CLASS = "grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** o selo da barra de cima: exemplo, ao vivo (com a idade do sync) ou erro */
export function BackendBadge() {
  const status = useBackendStatus();
  useMinuteTick();
  if (status.error) {
    return (
      <span className="flex min-w-0 items-center gap-1 rounded bg-[#fbb315]/20 px-1.5 py-0.5 text-[11px] font-medium text-[#6b4a00] dark:text-[#fcd270]" title={status.error}>
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
        <span className="max-w-[9rem] truncate sm:max-w-[16rem]">{status.error}</span>
      </span>
    );
  }
  if (status.mode === "ao-vivo") {
    const min = status.lastSyncAt ? (Date.now() - status.lastSyncAt) / 60_000 : undefined;
    return (
      <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[#0aac23]/10 px-1.5 py-0.5 text-[11px] font-medium text-[#0a6b1a] dark:text-[#5fd97a]">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0aac23]" />
        Ao vivo{min !== undefined && <span className="hidden sm:inline"> · sync {ago(min)}</span>}
      </span>
    );
  }
  return <span className="shrink-0 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Dados de exemplo</span>;
}

/** faixa amarela quando o aparelho avisa que está sem rede */
export function OfflineBanner() {
  const online = useOnline();
  const { lastSyncAt } = useBackendStatus();
  if (online) return null;
  const at = lastSyncAt ?? Date.now() - LAST_AGE_MIN * 60_000;
  return (
    <div role="status" className="flex items-center gap-2 border-b border-[#fbb315]/50 bg-[#fbb315]/20 px-4 py-1 text-xs font-medium md:px-6">
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        Sem conexão: mostrando a última leitura salva <span className="font-normal text-muted-foreground">(das {fmtTime(at)})</span>
      </span>
    </div>
  );
}

/** o bloco "Aparência" do menu da conta: claro, escuro, automático */
export function ThemeMenu() {
  const theme = useTheme();
  return (
    <>
      <DropdownMenuLabel className="pb-0.5 text-[11px] font-medium text-muted-foreground">Aparência</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePref)}>
        {THEME_ORDER.map((t) => {
          const Icon = THEME_ICON[t];
          return (
            <DropdownMenuRadioItem key={t} value={t} className="gap-2.5">
              <Icon className="h-4 w-4 text-muted-foreground" /> {THEME_LABEL[t]}
              {t === "auto" && <span className="ml-auto text-[11px] text-muted-foreground">segue o aparelho</span>}
            </DropdownMenuRadioItem>
          );
        })}
      </DropdownMenuRadioGroup>
    </>
  );
}

/* ---------- barra de baixo (celular) ---------- */

export const BOTTOM_NAV_CLASS = "fixed inset-x-0 bottom-0 z-40 flex border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden";

export const bottomItemClass = (active: boolean) =>
  cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "text-primary" : "text-muted-foreground");

/** o tracinho verde em cima do item ativo da barra de baixo */
export const BottomActiveMark = () => <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-b bg-primary" />;

/** um item da barra de baixo */
export function BottomItem({ item, active, badge }: { item: ShellItem; active: boolean; badge?: ReactNode }) {
  return (
    <NavLink to={item.to} aria-current={active ? "page" : undefined} className={bottomItemClass(active)}>
      <span className="relative">
        <item.icon className="h-5 w-5" aria-hidden />
        {badge}
      </span>
      {item.label}
      {active && <BottomActiveMark />}
    </NavLink>
  );
}
