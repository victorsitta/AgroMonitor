/** trocar a senha de um usuário pela central (ele não precisa do e-mail de recuperação) */
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminCall, ADMIN_PASSWORD_MIN } from "@/lib/backend/admin";
import { runAdmin } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: { id: string; email: string };
}

const PasswordDialog = ({ open, onOpenChange, user }: Props) => {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword("");
      setAgain("");
      setTried(false);
    }
  }, [open]);

  const errors = {
    password: password.length >= ADMIN_PASSWORD_MIN ? undefined : `Pelo menos ${ADMIN_PASSWORD_MIN} caracteres`,
    again: again === password ? undefined : "As duas senhas precisam ser iguais",
  };

  const save = async () => {
    setTried(true);
    if (!user || errors.password || errors.again) return;
    setSaving(true);
    const ok = await runAdmin(() => adminCall("reset_password", { user_id: user.id, password }), { title: "Senha trocada", description: `${user.email} entra com a nova senha a partir de agora.` }, "Não deu para trocar a senha");
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Trocar a senha</DialogTitle>
          <DialogDescription>{user ? `Nova senha para ${user.email}. Avise a pessoa por um canal seguro.` : ""}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Nova senha" htmlFor="pw-admin-new" error={tried ? errors.password : undefined}>
            <Input id="pw-admin-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-9" autoFocus />
          </Field>
          <Field label="Repita a nova senha" htmlFor="pw-admin-again" error={tried ? errors.again : undefined}>
            <Input id="pw-admin-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className="h-9" onKeyDown={(e) => e.key === "Enter" && void save()} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void save()} disabled={saving}>
            <KeyRound /> {saving ? "Trocando…" : "Trocar senha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PasswordDialog;
