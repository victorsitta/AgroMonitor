import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
// captura cedo o pedido de instalação do navegador (beforeinstallprompt), antes de a plataforma carregar
import "@/lib/pwa";
import { lazyRetry } from "@/lib/lazyRetry";
import { ErrorBoundary } from "@/components/app/ErrorScreen";
import PageSkeleton from "@/components/app/PageSkeleton";
import Index from "./pages/Index";
import Legal from "./pages/Legal";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AuthLayout from "./components/auth/AuthLayout";
import NotFound from "./pages/NotFound";

// o painel só é baixado quando alguém entra nele: a landing abre mais leve e um erro do painel não derruba o site.
// `lazyRetry` recarrega a página uma vez se um pedaço sumiu do servidor (deploy novo no meio do uso).
const AppShell = lazyRetry(() => import("./components/app/AppShell"), "app");
const DashboardHome = lazyRetry(() => import("./pages/DashboardHome"), "app");
const SiloPage = lazyRetry(() => import("./pages/SiloPage"), "app");
const AlertsPage = lazyRetry(() => import("./pages/AlertsPage"), "app");
const StockPage = lazyRetry(() => import("./pages/StockPage"), "app");
const ShippingPage = lazyRetry(() => import("./pages/ShippingPage"), "app");
const CalendarPage = lazyRetry(() => import("./pages/CalendarPage"), "app");
const ReportsPage = lazyRetry(() => import("./pages/ReportsPage"), "app");
const EquipmentPage = lazyRetry(() => import("./pages/EquipmentPage"), "app");
const SettingsPage = lazyRetry(() => import("./pages/SettingsPage"), "app");
// a página do motorista: pública, sem login e fora da casca da plataforma
const DriverPage = lazyRetry(() => import("./pages/DriverPage"));
// a central de admin: só o dono da AgroMonitor entra; casca própria com o mesmo visual
const AdminShell = lazyRetry(() => import("./components/admin/AdminShell"), "admin");
const AdminOverview = lazyRetry(() => import("./pages/admin/AdminOverview"), "admin");
const AdminFarms = lazyRetry(() => import("./pages/admin/AdminFarms"), "admin");
const AdminFarm = lazyRetry(() => import("./pages/admin/AdminFarm"), "admin");
const AdminGateways = lazyRetry(() => import("./pages/admin/AdminGateways"), "admin");
const AdminAlerts = lazyRetry(() => import("./pages/admin/AdminAlerts"), "admin");
const AdminEmails = lazyRetry(() => import("./pages/admin/AdminEmails"), "admin");
const AdminUsers = lazyRetry(() => import("./pages/admin/AdminUsers"), "admin");
const AdminSystem = lazyRetry(() => import("./pages/admin/AdminSystem"), "admin");
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

/** enquanto a casca da plataforma baixa: o mesmo esqueleto das telas, já no tema da plataforma */
const ShellSkeleton = () => (
  <div className="app min-h-screen bg-background p-4 text-foreground md:p-6 lg:pl-[16.5rem]">
    <PageSkeleton />
  </div>
);

const App = () => (
  <ErrorBoundary full>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          {/* AuthProvider envolve todas as rotas para que useAuth() funcione em qualquer lugar */}
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/legal" element={<Legal />} />
              <Route
                path="/carga/:token"
                element={
                  <Suspense fallback={<div className="app min-h-screen bg-background" />}>
                    <DriverPage />
                  </Suspense>
                }
              />
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<ShellSkeleton />}>
                      <AppShell />
                    </Suspense>
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardHome />} />
                <Route path="silos/:siloId" element={<SiloPage />} />
                <Route path="alerts" element={<AlertsPage />} />
                <Route path="stock" element={<StockPage />} />
                <Route path="shipping" element={<ShippingPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="equipment" element={<EquipmentPage />} />
                <Route path="settings" element={<SettingsPage />} />
                {/* endereços antigos */}
                <Route path="sensors" element={<Navigate to="/dashboard/equipment" replace />} />
                <Route path="grains" element={<Navigate to="/dashboard/stock" replace />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <ProtectedRoute admin>
                    <Suspense fallback={<ShellSkeleton />}>
                      <AdminShell />
                    </Suspense>
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="fazendas" element={<AdminFarms />} />
                <Route path="fazendas/:id" element={<AdminFarm />} />
                <Route path="centrais" element={<AdminGateways />} />
                <Route path="avisos" element={<AdminAlerts />} />
                <Route path="emails" element={<AdminEmails />} />
                <Route path="usuarios" element={<AdminUsers />} />
                <Route path="sistema" element={<AdminSystem />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
