/** página que não existe: diz o que houve e dá o caminho de volta */
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Compass, LayoutDashboard } from "lucide-react";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/lib/usePageTitle";

const NotFound = () => {
  usePageTitle("Página não encontrada");
  const { pathname } = useLocation();
  const inApp = pathname.startsWith("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section className="w-full max-w-md overflow-hidden rounded-lg border border-primary/40 bg-card">
        <header className="flex items-center gap-2 border-b-2 border-primary px-4 py-2.5">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-primary/10 text-primary">
            <Compass className="h-4 w-4" />
          </span>
          <h1 className="text-sm font-semibold">Página não encontrada</h1>
        </header>
        <div className="space-y-3 p-4 text-sm">
          <p className="text-muted-foreground">
            O endereço <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{pathname}</code> não existe ou mudou de lugar.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 border-t-2 border-primary/35 pt-3">
            <Button asChild size="sm" className="h-8">
              <Link to={inApp ? "/dashboard" : "/"}>
                {inApp ? <LayoutDashboard /> : <ArrowLeft />} {inApp ? "Voltar ao início" : "Voltar ao site"}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`}>
              <Link to={inApp ? "/" : "/dashboard"}>{inApp ? "Ir para o site" : "Entrar na plataforma"}</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default NotFound;
