/** conta, dados de exemplo e sobre */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Database, Info, LogOut, RotateCcw, UserRound } from "lucide-react";
import { toast } from "sonner";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { resetDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

const AccountTab = () => {
  const { user, signOutUser } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);

  const logout = async () => {
    await signOutUser();
    navigate("/login");
  };

  const reset = () => {
    resetDemo();
    setConfirming(false);
    toast.success("Dados de exemplo restaurados", { description: "Silos, contatos, limites, cargas e agenda voltaram ao início." });
  };

  return (
    <div className="space-y-3">
      <Panel icon={UserRound} title="Sua conta">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 text-sm">
            <p className="text-xs text-muted-foreground">E-mail</p>
            <p className="truncate font-medium">{user?.email ?? "—"}</p>
          </div>
          <Button size="sm" className="h-8" onClick={logout}>
            <LogOut /> Sair
          </Button>
        </div>
      </Panel>

      <Panel icon={Database} title="Dados de exemplo">
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">Tudo o que você vê é de exemplo e fica só neste navegador. Restaurar apaga o que você mudou e volta ao começo.</p>
          <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => setConfirming(true)}>
            <RotateCcw /> Restaurar dados de exemplo
          </Button>
        </div>
      </Panel>

      <Panel icon={Info} title="Sobre">
        <p className="text-sm">
          AgroMonitor · demonstração · dezembro de 2026 ·{" "}
          <Link to="/" className="text-primary hover:underline">
            Página inicial
          </Link>
        </p>
      </Panel>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar os dados de exemplo?</AlertDialogTitle>
            <AlertDialogDescription>Contatos, limites, nível dos silos, cargas, estoque e agenda voltam ao exemplo original. Não dá para desfazer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={reset}>Restaurar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AccountTab;
