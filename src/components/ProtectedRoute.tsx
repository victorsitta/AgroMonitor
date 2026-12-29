import { useSyncExternalStore, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { currentFarmPhase, subscribeFarm } from "@/lib/backend/sync";

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

/**
 * Só quem entrou passa. `admin`: só o admin da plataforma (os outros vão para a plataforma).
 * Sem `admin`: o admin que não tem fazenda aberta vai para a central em vez de uma plataforma vazia.
 */
export default function ProtectedRoute({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, loading, isAdmin, adminLoading } = useAuth();
  const phase = useSyncExternalStore(subscribeFarm, currentFarmPhase);

  if (loading || (user && adminLoading)) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && !isAdmin) return <Navigate to="/dashboard" replace />;
  if (!admin && isAdmin) {
    if (phase === "parado" || phase === "abrindo") return <Spinner />;
    if (phase === "sem-fazenda") return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}
