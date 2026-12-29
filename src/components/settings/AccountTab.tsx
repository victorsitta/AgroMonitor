/** conta, senha, dados de exemplo e sobre */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, Database, Info, KeyRound, LogOut, RotateCcw, UserRound } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Field from "@/components/app/Field";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useBackendStatus } from "@/lib/backend/status";
import { isLive, supabase } from "@/lib/backend/supabase";
import { resetDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

const MIN = 6;

function PasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    password: password.length >= MIN ? undefined : `Pelo menos ${MIN} caracteres`,
    again: again === password ? undefined : "As duas senhas precisam ser iguais",
  };

  const save = async () => {
    setTried(true);
    if (errors.password || errors.again || !supabase) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error("Não deu para trocar a senha", { description: "Saia, entre de novo e tente outra vez." });
      return;
    }
    onOpenChange(false);
    setPassword("");
    setAgain("");
    setTried(false);
    toast.success("Senha trocada", { description: "Use a nova senha na próxima vez que entrar." });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Trocar senha</DialogTitle>
          <DialogDescription>Vale para todos os aparelhos em que você entra.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Nova senha" htmlFor="pw-new" error={tried ? errors.password : undefined}>
            <Input id="pw-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-9" autoFocus />
          </Field>
          <Field label="Repita a nova senha" htmlFor="pw-again" error={tried ? errors.again : undefined}>
            <Input id="pw-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className="h-9" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={save} disabled={saving}>
            <Check /> {saving ? "Salvando…" : "Trocar senha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const AccountTab = () => {
  const { user, signOutUser } = useAuth();
  const backend = useBackendStatus();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [changing, setChanging] = useState(false);
  const live = isLive();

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
      <Panel icon={UserRound} title="Sua conta" side={<Chip tone={live ? "green" : "slate"}>{live ? "Conta no banco" : "Conta de demonstração"}</Chip>} bodyClassName="">
        <div className="flex flex-wrap items-center gap-3 p-3">
          <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold uppercase text-primary">
            {(user?.email ?? "?").slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="text-xs text-muted-foreground">Você entra com</p>
            <p className="truncate font-medium">{user?.email ?? "—"}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {live && (
              <Button size="sm" className="h-8" onClick={() => setChanging(true)}>
                <KeyRound /> Trocar senha
              </Button>
            )}
            <Button size="sm" variant={live ? "outline" : "default"} className={cn("h-8", live && SOFT_HOVER)} onClick={logout}>
              <LogOut /> Sair
            </Button>
          </div>
        </div>
        <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          {live
            ? `Sua conta vale para toda a equipe${backend.farmName ? ` da fazenda ${backend.farmName}` : ""}. Troque a senha aqui sempre que precisar; vale na hora.`
            : "Conta de demonstração: qualquer e-mail entra e a senha não é guardada. Com o banco ligado, aqui dá para trocar a senha de verdade."}
        </p>
      </Panel>

      <Panel icon={Database} title="Dados de exemplo" bodyClassName="">
        <div className="flex flex-wrap items-center gap-3 p-3">
          <p className="min-w-0 flex-1 basis-64 text-sm text-muted-foreground">
            {live
              ? "Restaurar apaga o que você mudou nesta fazenda (silos, contatos, cargas, agenda) e volta ao exemplo, também no banco. As leituras dos sensores não mudam."
              : "Tudo o que você vê é de exemplo e fica só neste navegador. Restaurar apaga o que você mudou e volta ao começo."}
          </p>
          <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => setConfirming(true)}>
            <RotateCcw /> Restaurar dados de exemplo
          </Button>
        </div>
      </Panel>

      <Panel icon={Info} title="Sobre" bodyClassName="">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm">
          <span className="font-semibold">AgroMonitor</span>
          <Chip tone={live ? "green" : "slate"}>{live ? "ao vivo" : "demonstração"}</Chip>
          <span className="text-muted-foreground">versão de dezembro de 2026</span>
          <span className="ml-auto flex flex-wrap items-center gap-x-3">
            <Link to="/" className="inline-flex items-center gap-1 text-primary hover:underline">
              Página inicial <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
            <Link to="/legal#privacidade" className="inline-flex items-center gap-1 text-primary hover:underline">
              Privacidade e termos <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </span>
        </div>
      </Panel>

      <PasswordDialog open={changing} onOpenChange={setChanging} />

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar os dados de exemplo?</AlertDialogTitle>
            <AlertDialogDescription>
              Contatos, limites, nível dos silos, cargas, estoque e agenda voltam ao exemplo original{live ? ", também no banco, para toda a equipe" : ""}. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Restaurar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AccountTab;
