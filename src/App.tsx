import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Legal from "./pages/Legal";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AuthLayout from "./components/auth/AuthLayout";
import NotFound from "./pages/NotFound";

// o painel só é baixado quando alguém entra nele: a landing abre mais leve e um erro do painel não derruba o site
const AppShell = lazy(() => import("./components/app/AppShell"));
const DashboardHome = lazy(() => import("./pages/DashboardHome"));
const SiloPage = lazy(() => import("./pages/SiloPage"));
const AlertsPage = lazy(() => import("./pages/AlertsPage"));
const StockPage = lazy(() => import("./pages/StockPage"));
const ShippingPage = lazy(() => import("./pages/ShippingPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const EquipmentPage = lazy(() => import("./pages/EquipmentPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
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
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Suspense fallback={null}>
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

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
