/**
 * A casca da central de admin: o mesmo visual da plataforma (lateral verde-escura, barra de cima,
 * barra de baixo no celular), com a marca "AgroMonitor · Central" e as telas do dono da AgroMonitor.
 * "Ir para a plataforma" volta para a fazenda que o admin estiver vendo.
 */
import { Suspense, useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Bell, LayoutGrid, LogOut, Mail, MoreHorizontal, Radio, Settings2, ShieldCheck, Users, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { ErrorBoundary } from "@/components/app/ErrorScreen";
import PageSkeleton from "@/components/app/PageSkeleton";
import { preloadScreens } from "@/lib/lazyRetry";
import {
  AVATAR_TRIGGER_CLASS,
  BackendBadge,
  BOTTOM_NAV_CLASS,
  BottomActiveMark,
  BottomItem,
  bottomItemClass,
  MobileBrand,
  OfflineBanner,
  SidebarBrand,
  SidebarCollapse,
  SidebarGroup,
  sidebarClass,
  ThemeMenu,
  TOPBAR_CLASS,
  useSidebarCollapsed,
  type ShellItem,
} from "@/components/app/shellParts";
import { SOFT_ITEMS } from "@/components/silo/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { currentFarm, subscribeFarm } from "@/lib/backend/sync";
import { fmtDayShort, todayKey } from "@/lib/dates";
import { activateTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const GROUPS: { title: string; items: ShellItem[] }[] = [
  { title: "Clientes", items: [{ to: "/admin", label: "Visão geral", icon: LayoutGrid }, { to: "/admin/fazendas", label: "Fazendas", icon: Warehouse }, { to: "/admin/centrais", label: "Centrais", icon: Radio }] },
  { title: "Comunicação", items: [{ to: "/admin/avisos", label: "Avisos", icon: Bell }, { to: "/admin/emails", label: "E-mails", icon: Mail }] },
  { title: "Plataforma", items: [{ to: "/admin/usuarios", label: "Usuários", icon: Users }, { to: "/admin/sistema", label: "Sistema", icon: Settings2 }] },
];
const ALL = GROUPS.flatMap((g) => g.items);
const BOTTOM = [ALL[0], ALL[1], ALL[2], ALL[5]];
const MORE = ALL.filter((i) => !BOTTOM.includes(i));

const useIsActive = () => {
  const { pathname } = useLocation();
  return (to: string) => (to === "/admin" ? pathname === "/admin" : pathname.startsWith(to));
};

/** volta para a plataforma na fazenda aberta; sem fazenda, leva para escolher uma */
function useGoToPlatform() {
  const navigate = useNavigate();
  const farm = useSyncExternalStore(subscribeFarm, currentFarm);
  return {
    farm,
    go: () => {
      if (farm) navigate("/dashboard");
      else {
        navigate("/admin/fazendas");
        toast("Escolha uma fazenda primeiro", { description: "Em Fazendas, use \u201cVer como cliente\u201d na fazenda que quer abrir." });
      }
    },
  };
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const isActive = useIsActive();
  const { farm, go } = useGoToPlatform();
  return (
    <aside data-collapsed={collapsed || undefined} className={sidebarClass(collapsed)}>
      <SidebarBrand to="/admin" name="AgroMonitor" sub="Central de admin" collapsed={collapsed} />
      <nav aria-label="Central" className={cn("flex-1 space-y-4 overflow-y-auto", collapsed ? "px-2" : "px-3")}>
        {GROUPS.map((group) => (
          <SidebarGroup key={group.title} title={group.title} items={group.items} collapsed={collapsed} isActive={isActive} />
        ))}
      </nav>
      <div className={cn("border-t border-white/10 py-2", collapsed ? "px-2" : "px-3")}>
        <button
          type="button"
          onClick={go}
          aria-label={collapsed ? "Ir para a plataforma" : undefined}
          title={collapsed ? `Ir para a plataforma${farm ? ` · ${farm.name}` : ""}` : undefined}
          className={cn("flex h-9 w-full items-center gap-2.5 rounded-md text-sm text-white/75 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60", collapsed ? "justify-center px-0" : "px-2.5")}
        >
          <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden />
          {!collapsed && (
            <span className="min-w-0 flex-1 text-left leading-tight">
              <span className="block">Ir para a plataforma</span>
              <span className="block truncate text-[11px] text-white/50">{farm ? farm.name : "nenhuma fazenda aberta"}</span>
            </span>
          )}
        </button>
      </div>
      <SidebarCollapse collapsed={collapsed} onToggle={onToggle} />
    </aside>
  );
}

function TopBar() {
  const navigate = useNavigate();
  const { user, signOutUser } = useAuth();
  const { farm, go } = useGoToPlatform();
  const initials = user?.email.slice(0, 2).toUpperCase();
  const logout = async () => {
    await signOutUser();
    navigate("/login");
  };
  return (
    <div className="sticky top-0 z-30 print:hidden">
      <header className={TOPBAR_CLASS}>
        <MobileBrand to="/admin" label="Central" />
        <p className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground lg:flex">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
          <span className="font-medium text-foreground">Central de admin</span>
          <span className="hidden xl:inline"> · {fmtDayShort(todayKey())}</span>
        </p>
        <span className="ml-auto" />
        {farm && (
          <span className="hidden max-w-[14rem] truncate text-xs text-muted-foreground md:inline" title={`Fazenda aberta na plataforma: ${farm.name}`}>
            vendo <b className="font-medium text-foreground">{farm.name}</b>
          </span>
        )}
        <BackendBadge />
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Minha conta" className={AVATAR_TRIGGER_CLASS}>
            {initials}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={cn("w-64", SOFT_ITEMS)}>
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email}</DropdownMenuLabel>
            <DropdownMenuLabel className="-mt-2 flex items-center gap-1.5 pb-1.5 text-[11px] font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Admin da plataforma
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2.5" onSelect={go}>
              <ArrowLeftRight className="h-4 w-4 text-muted-foreground" /> Ir para a plataforma
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <ThemeMenu />
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2.5" onSelect={logout}>
              <LogOut className="h-4 w-4 text-muted-foreground" /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <OfflineBanner />
    </div>
  );
}

function BottomNav() {
  const isActive = useIsActive();
  const navigate = useNavigate();
  const { go } = useGoToPlatform();
  const moreActive = MORE.some((i) => isActive(i.to));
  return (
    <nav aria-label="Central" className={BOTTOM_NAV_CLASS}>
      {BOTTOM.map((item) => (
        <BottomItem key={item.to} item={item} active={isActive(item.to)} />
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger className={bottomItemClass(moreActive)} aria-label="Mais telas">
          <MoreHorizontal className="h-5 w-5" aria-hidden />
          Mais
          {moreActive && <BottomActiveMark />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className={cn("w-56", SOFT_ITEMS)}>
          {MORE.map((item) => (
            <DropdownMenuItem key={item.to} className="gap-2.5" onSelect={() => navigate(item.to)}>
              <item.icon className="h-4 w-4 text-muted-foreground" /> {item.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2.5" onSelect={go}>
            <ArrowLeftRight className="h-4 w-4 text-muted-foreground" /> Ir para a plataforma
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}

const AdminShell = () => {
  const { pathname } = useLocation();
  const sidebar = useSidebarCollapsed();
  useEffect(() => preloadScreens("admin"), []);

  // o tema da plataforma fica no <body>: vale para a página e para modais, menus e avisos
  useLayoutEffect(() => {
    document.body.classList.add("app");
    const off = activateTheme();
    return () => {
      off();
      document.body.classList.remove("app");
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar collapsed={sidebar.collapsed} onToggle={sidebar.toggle} />
      <div className={cn("transition-[padding] duration-200 motion-reduce:transition-none", sidebar.collapsed ? "lg:pl-16" : "lg:pl-60")}>
        <TopBar />
        <main className="mx-auto w-full max-w-[1500px] p-4 pb-24 md:p-6 lg:pb-8 print:p-0">
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <BottomNav />
    </div>
  );
};

export default AdminShell;
