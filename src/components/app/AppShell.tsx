/**
 * A casca da plataforma: menu lateral no computador, barra embaixo no celular,
 * barra de cima com sino e conta. Igual em todas as telas.
 */
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, Boxes, CalendarDays, Cpu, FileText, LayoutGrid, Leaf, LogOut, MoreHorizontal, Radio, Settings, Truck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { gateway } from "@/data/equipment";
import { LAST_AGE_MIN } from "@/data/siloData";
import { useAlerts, type AlertItem } from "@/lib/alerts";
import AlertBell from "./AlertBell";
import { fmtDayShort, todayKey } from "@/lib/dates";
import { useSettings } from "@/lib/settingsStore";
import { cn } from "@/lib/utils";
import { ago } from "@/components/silo/ui";

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  /** mostra o número de avisos abertos */
  badge?: boolean;
}

const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Monitoramento", items: [{ to: "/dashboard", label: "Início", icon: LayoutGrid }, { to: "/dashboard/alerts", label: "Alertas", icon: Bell, badge: true }] },
  { title: "Operação", items: [{ to: "/dashboard/stock", label: "Estoque", icon: Boxes }, { to: "/dashboard/shipping", label: "Expedição", icon: Truck }, { to: "/dashboard/calendar", label: "Calendário", icon: CalendarDays }] },
  { title: "Gestão", items: [{ to: "/dashboard/reports", label: "Relatórios", icon: FileText }, { to: "/dashboard/equipment", label: "Equipamentos", icon: Cpu }, { to: "/dashboard/settings", label: "Configurações", icon: Settings }] },
];

const ALL = GROUPS.flatMap((g) => g.items);
const BOTTOM = [ALL[0], ALL[1], ALL[3], ALL[4]];
const MORE = ALL.filter((i) => !BOTTOM.includes(i));

/** Início também vale para a tela do silo */
const useIsActive = () => {
  const { pathname } = useLocation();
  return (to: string) => (to === "/dashboard" ? pathname === "/dashboard" || pathname.startsWith("/dashboard/silos") : pathname.startsWith(to));
};

function Badge({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={cn("grid h-4 min-w-4 place-items-center rounded-full bg-[#dc3c3d] px-1 text-[10px] font-bold leading-none text-white", className)} aria-label={`${count} abertos`}>
      {count}
    </span>
  );
}

function Sidebar({ open, farm }: { open: number; farm: string }) {
  const isActive = useIsActive();
  const connected = LAST_AGE_MIN <= gateway.intervalMin;
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] lg:flex print:hidden">
      <Link to="/dashboard" className="flex items-center gap-2.5 px-4 pb-4 pt-5 outline-none focus-visible:ring-2 focus-visible:ring-white/60">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-white">
          <Leaf className="h-4.5 w-4.5" aria-hidden />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight">AgroMonitor</span>
          <span className="block truncate text-xs text-white/60">{farm}</span>
        </span>
      </Link>
      <nav aria-label="Principal" className="flex-1 space-y-4 overflow-y-auto px-3">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-2 pb-1 text-[11px] font-medium text-white/45">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.to);
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/60",
                        active ? "bg-primary font-medium text-white" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1">{item.label}</span>
                      {item.badge && <Badge count={open} />}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 px-4 py-3 text-xs text-white/70">
        <p className="flex items-center gap-2">
          <Radio className={cn("h-3.5 w-3.5", connected ? "text-[#4ade80]" : "text-[#fbb315]")} aria-hidden />
          Central {connected ? "em contato" : "sem contato"}
        </p>
        <p className="mt-0.5 pl-[22px] text-white/50">Última leitura {ago(LAST_AGE_MIN)}</p>
      </div>
    </aside>
  );
}

function TopBar({ alerts, farm }: { alerts: AlertItem[]; farm: string }) {
  const navigate = useNavigate();
  const { user, signOutUser } = useAuth();
  const initials = user?.email.slice(0, 2).toUpperCase();
  const logout = async () => {
    await signOutUser();
    navigate("/login");
  };
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur md:px-6 print:hidden">
      <Link to="/dashboard" className="flex items-center gap-2 lg:hidden">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-white">
          <Leaf className="h-4 w-4" aria-hidden />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">AgroMonitor</span>
      </Link>
      <p className="hidden text-sm text-muted-foreground lg:block">
        <span className="font-medium text-foreground">{farm}</span> · {fmtDayShort(todayKey())}
      </p>
      <span className="ml-auto rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Dados de exemplo</span>
      <AlertBell alerts={alerts} />
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Minha conta" className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          {initials}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2.5" onSelect={() => navigate("/dashboard/settings")}>
            <Settings className="h-4 w-4 text-muted-foreground" /> Configurações
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2.5" onSelect={logout}>
            <LogOut className="h-4 w-4 text-muted-foreground" /> Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function BottomNav({ open }: { open: number }) {
  const isActive = useIsActive();
  const navigate = useNavigate();
  const moreActive = MORE.some((i) => isActive(i.to));
  const itemClass = (active: boolean) =>
    cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "text-primary" : "text-muted-foreground");
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden">
      {BOTTOM.map((item) => {
        const active = isActive(item.to);
        return (
          <NavLink key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={itemClass(active)}>
            <span className="relative">
              <item.icon className="h-5 w-5" aria-hidden />
              {item.badge && <Badge count={open} className="absolute -right-2 -top-1.5" />}
            </span>
            {item.label}
            {active && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-b bg-primary" />}
          </NavLink>
        );
      })}
      <DropdownMenu>
        <DropdownMenuTrigger className={itemClass(moreActive)} aria-label="Mais telas">
          <MoreHorizontal className="h-5 w-5" aria-hidden />
          Mais
          {moreActive && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-b bg-primary" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-52">
          {MORE.map((item) => (
            <DropdownMenuItem key={item.to} className="gap-2.5" onSelect={() => navigate(item.to)}>
              <item.icon className="h-4 w-4 text-muted-foreground" /> {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}

const AppShell = () => {
  const [now] = useState(() => Date.now());
  const alerts = useAlerts(now);
  const open = alerts.filter((a) => a.status === "aberto").length;
  const { farm } = useSettings();

  // o tema da plataforma vale também para modais e avisos, que ficam fora desta árvore
  useEffect(() => {
    document.body.classList.add("app");
    return () => document.body.classList.remove("app");
  }, []);

  return (
    <div className="app min-h-screen bg-background text-foreground">
      <Sidebar open={open} farm={farm.name} />
      <div className="lg:pl-60">
        <TopBar alerts={alerts} farm={farm.name} />
        <main className="mx-auto w-full max-w-[1500px] p-4 pb-24 md:p-6 lg:pb-8 print:p-0">
          <Outlet />
        </main>
      </div>
      <BottomNav open={open} />
    </div>
  );
};

export default AppShell;
