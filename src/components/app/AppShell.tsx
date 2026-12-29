/**
 * A casca da plataforma: menu lateral no computador, barra embaixo no celular,
 * barra de cima com busca, situação do banco, sino e conta. Igual em todas as telas.
 * Uma tela que quebra vira a tela de erro, não uma página branca; uma tela carregando mostra o esqueleto.
 * As peças visuais que a central de admin também usa moram em `shellParts.tsx`.
 */
import { Suspense, useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, Boxes, CalendarDays, Cpu, Download, FileText, LayoutGrid, LifeBuoy, LogOut, MoreHorizontal, Radio, Search, Settings, ShieldCheck, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { gateway } from "@/data/equipment";
import { LAST_AGE_MIN } from "@/data/siloData";
import { useAlerts, type AlertItem } from "@/lib/alerts";
import { setJournalUser } from "@/lib/journal";
import { hasLive, subscribeLive } from "@/lib/backend/live";
import { useBackendStatus } from "@/lib/backend/status";
import { isViewingAsAdmin, subscribeFarm, viewFarmAsAdmin } from "@/lib/backend/sync";
import { fmtDayShort, todayKey } from "@/lib/dates";
import { useEmailNotifications } from "@/lib/emailNotify";
import { useAlertNotifications } from "@/lib/notify";
import { useInstallPrompt } from "@/lib/pwa";
import { useSettings } from "@/lib/settingsStore";
import { activateTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { ago, SOFT_ITEMS } from "@/components/silo/ui";
import AlertBell from "./AlertBell";
import { ErrorBoundary } from "./ErrorScreen";
import { preloadScreens } from "@/lib/lazyRetry";
import PageSkeleton from "./PageSkeleton";
import SearchBar from "./SearchBar";
import SearchCommand from "./SearchCommand";
import {
  AVATAR_TRIGGER_CLASS,
  BackendBadge,
  Badge,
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
} from "./shellParts";
import SupportButton, { SupportSheet } from "./SupportButton";
import UpdatePrompt from "./UpdatePrompt";

const GROUPS: { title: string; items: ShellItem[] }[] = [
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

function Sidebar({ open, farm, collapsed, onToggle }: { open: number; farm: string; collapsed: boolean; onToggle: () => void }) {
  const isActive = useIsActive();
  const backend = useBackendStatus();
  const connected = backend.mode === "ao-vivo" ? !backend.error : LAST_AGE_MIN <= gateway.intervalMin;
  const lastMin = backend.mode === "ao-vivo" && backend.lastSyncAt ? (Date.now() - backend.lastSyncAt) / 60_000 : LAST_AGE_MIN;
  return (
    <aside data-collapsed={collapsed || undefined} className={sidebarClass(collapsed)}>
      <SidebarBrand to="/dashboard" name="AgroMonitor" sub={farm} collapsed={collapsed} />
      <nav aria-label="Principal" className={cn("flex-1 space-y-4 overflow-y-auto", collapsed ? "px-2" : "px-3")}>
        {GROUPS.map((group) => (
          <SidebarGroup key={group.title} title={group.title} items={group.items} collapsed={collapsed} isActive={isActive} open={open} />
        ))}
      </nav>
      <div className={cn("border-t border-white/10 py-2", collapsed ? "px-2" : "px-3")}>
        <SupportButton className={cn("text-white/75 hover:text-white", collapsed && "justify-center px-0")} iconOnly={collapsed} />
      </div>
      <div className={cn("border-t border-white/10 py-3 text-xs text-white/70", collapsed ? "px-2" : "px-4")} title={collapsed ? `Central ${connected ? "em contato" : "sem contato"} · última leitura ${ago(lastMin)}` : undefined}>
        <p className={cn("flex items-center gap-2", collapsed && "justify-center")}>
          <Radio className={cn("h-3.5 w-3.5", connected ? "text-[#4ade80]" : "text-[#fbb315]")} aria-hidden />
          {!collapsed && <>Central {connected ? "em contato" : "sem contato"}</>}
        </p>
        {!collapsed && <p className="mt-0.5 pl-[22px] text-white/50">Última leitura {ago(lastMin)}</p>}
      </div>
      <SidebarCollapse collapsed={collapsed} onToggle={onToggle} />
    </aside>
  );
}

/** faixa fina para o admin que entrou numa fazenda de cliente: lembra onde está e deixa sair */
function AdminBanner({ farm }: { farm: string }) {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const viewing = useSyncExternalStore(subscribeFarm, isViewingAsAdmin);
  const [leaving, setLeaving] = useState(false);
  if (!isAdmin || !viewing) return null;
  const leave = async () => {
    setLeaving(true);
    await viewFarmAsAdmin(undefined);
    navigate("/admin");
  };
  return (
    <div role="status" className="flex items-center gap-2 border-b border-primary/40 bg-primary/10 px-4 py-1 text-xs md:px-6">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 truncate">
        Você está vendo a <b className="font-semibold">{farm}</b> como admin
      </span>
      <span aria-hidden className="text-muted-foreground">·</span>
      <button type="button" onClick={() => void leave()} disabled={leaving} className="inline-flex shrink-0 items-center gap-1 rounded font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
        <X className="h-3 w-3" aria-hidden /> {leaving ? "Saindo…" : "Sair da fazenda"}
      </button>
    </div>
  );
}

interface BarProps {
  alerts: AlertItem[];
  farm: string;
  onSearch: (text?: string) => void;
  now: number;
  onSupport: () => void;
}

function TopBar({ alerts, farm, now, onSearch, onSupport }: BarProps) {
  const navigate = useNavigate();
  const { user, isAdmin, signOutUser } = useAuth();
  const { canInstall, install } = useInstallPrompt();
  const initials = user?.email.slice(0, 2).toUpperCase();
  const logout = async () => {
    await signOutUser();
    navigate("/login");
  };
  const onInstall = async () => {
    if (await install()) toast.success("AgroMonitor instalado", { description: "Procure o ícone na tela inicial." });
  };
  return (
    <div className="sticky top-0 z-30 print:hidden">
      <header className={TOPBAR_CLASS}>
        <MobileBrand to="/dashboard" />
        <p className="hidden shrink-0 whitespace-nowrap text-sm text-muted-foreground lg:block">
          <span className="font-medium text-foreground">{farm}</span>
          <span className="hidden xl:inline"> · {fmtDayShort(todayKey())}</span>
        </p>
        <span className="ml-auto" />
        <SearchBar now={now} className="hidden w-64 min-w-0 shrink lg:block xl:w-96" />
        <BackendBadge />
        <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden" aria-label="Buscar" onClick={() => onSearch()}>
          <Search className="h-[18px] w-[18px]" />
        </Button>
        <AlertBell alerts={alerts} />
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Minha conta" className={AVATAR_TRIGGER_CLASS}>
            {initials}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={cn("w-64", SOFT_ITEMS)}>
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2.5" onSelect={() => navigate("/dashboard/settings")}>
              <Settings className="h-4 w-4 text-muted-foreground" /> Configurações
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem className="gap-2.5" onSelect={() => navigate("/admin")}>
                <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Central de admin
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <ThemeMenu />
            <DropdownMenuSeparator />
            {canInstall && (
              <DropdownMenuItem className="gap-2.5" onSelect={() => void onInstall()}>
                <Download className="h-4 w-4 text-muted-foreground" /> Instalar no celular
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="gap-2.5" onSelect={onSupport}>
              <LifeBuoy className="h-4 w-4 text-muted-foreground" /> Suporte
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2.5" onSelect={logout}>
              <LogOut className="h-4 w-4 text-muted-foreground" /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <AdminBanner farm={farm} />
      <OfflineBanner />
    </div>
  );
}

function BottomNav({ open, onSearch, onSupport }: { open: number; onSearch: () => void; onSupport: () => void }) {
  const isActive = useIsActive();
  const navigate = useNavigate();
  const moreActive = MORE.some((i) => isActive(i.to));
  return (
    <nav aria-label="Principal" className={BOTTOM_NAV_CLASS}>
      {BOTTOM.map((item) => (
        <BottomItem key={item.to} item={item} active={isActive(item.to)} badge={item.badge ? <Badge count={open} className="absolute -right-2 -top-1.5" /> : undefined} />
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
          <DropdownMenuItem className="gap-2.5" onSelect={() => onSearch()}>
            <Search className="h-4 w-4 text-muted-foreground" /> Buscar
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2.5" onSelect={onSupport}>
            <LifeBuoy className="h-4 w-4 text-muted-foreground" /> Suporte
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}

/** a plataforma com os dados no lugar */
const LiveShell = () => {
  const [now] = useState(() => Date.now());
  const { user } = useAuth();
  // quem está logado assina o que fizer no diário
  useEffect(() => setJournalUser(user?.email), [user?.email]);
  const alerts = useAlerts(now);
  const open = alerts.filter((a) => a.status === "aberto").length;
  const { farm } = useSettings();
  const backend = useBackendStatus();
  const farmName = backend.farmName ?? farm.name;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState<{ open: boolean; text: string }>({ open: false, text: "" });
  const openSearch = useCallback((text = "") => setSearch({ open: true, text }), []);
  const [support, setSupport] = useState(false);
  const sidebar = useSidebarCollapsed();

  const openAlert = useCallback((url: string) => navigate(url), [navigate]);
  useAlertNotifications(alerts, openAlert);
  useEmailNotifications(now);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar open={open} farm={farmName} collapsed={sidebar.collapsed} onToggle={sidebar.toggle} />
      <div className={cn("transition-[padding] duration-200 motion-reduce:transition-none", sidebar.collapsed ? "lg:pl-16" : "lg:pl-60")}>
        <TopBar alerts={alerts} farm={farmName} now={now} onSearch={openSearch} onSupport={() => setSupport(true)} />
        <main className="mx-auto w-full max-w-[1500px] p-4 pb-24 md:p-6 lg:pb-8 print:p-0">
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <BottomNav open={open} onSearch={() => openSearch()} onSupport={() => setSupport(true)} />
      <SearchCommand open={search.open} initialQuery={search.text} onOpenChange={(open) => setSearch((s) => ({ ...s, open }))} now={now} />
      <SupportSheet open={support} onOpenChange={setSupport} />
      <UpdatePrompt />
    </div>
  );
};

/**
 * Com o banco ligado, nada aparece antes da primeira leitura: nem número de exemplo, nem aviso falso.
 * Se o banco não responder, diz isso e deixa tentar de novo.
 */
const AppShell = () => {
  const live = useSyncExternalStore(subscribeLive, hasLive);
  const { mode, error } = useBackendStatus();
  // as outras telas já ficam baixadas: trocar de tela não espera a rede
  useEffect(() => preloadScreens("app"), []);

  // o tema da plataforma fica no <body>: vale para a página e para modais, menus e avisos
  useLayoutEffect(() => {
    document.body.classList.add("app");
    const off = activateTheme();
    return () => {
      off();
      document.body.classList.remove("app");
    };
  }, []);

  if (mode !== "ao-vivo" || live) return <LiveShell />;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 hidden w-60 bg-[linear-gradient(180deg,hsl(var(--sidebar-background)),hsl(var(--sidebar-background-2)))] lg:block" aria-hidden />
      <main className="mx-auto w-full max-w-[1500px] p-4 pt-16 md:p-6 md:pt-16 lg:pl-[16.5rem]">
        {error ? (
          <div role="alert" className="mx-auto mt-16 max-w-md rounded-lg border border-primary/40 bg-card p-6 text-center">
            <h1 className="text-lg font-semibold">Não deu para abrir a fazenda</h1>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <Button className="mt-4" onClick={() => window.location.reload()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <PageSkeleton />
        )}
      </main>
    </div>
  );
};

export default AppShell;
