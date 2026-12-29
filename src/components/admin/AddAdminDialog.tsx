/** tornar alguém admin da plataforma, pelo e-mail de uma conta que já existe */
import { useEffect, useState } from "react";
import { ShieldPlus } from "lucide-react";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminAdd } from "@/lib/backend/admin";
import { runAdmin, validEmail } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded?: () => void;
}

const AddAdminDialog = ({ open, onOpenChange, onAdded }: Props) => {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      setEmail("");
      setTried(false);
    }
  }, [open]);
  const problem = validEmail(email) ? undefined : "Digite um e-mail válido";

  const save = async () => {
    setTried(true);
    if (problem) return;
    setSaving(true);
    const ok = await runAdmin(() => adminAdd(email), { title: "Novo admin", description: `${email.trim().toLowerCase()} agora vê e mexe em todas as fazendas.` }, "Não deu para tornar admin");
    setSaving(false);
    if (ok) {
      onAdded?.();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Tornar admin da plataforma</DialogTitle>
          <DialogDescription>A conta precisa existir. Um admin vê e mexe em todas as fazendas: dê só para quem é da AgroMonitor.</DialogDescription>
        </DialogHeader>
        <Field label="E-mail da conta" htmlFor="aa-email" error={tried ? problem : undefined}>
          <Input id="aa-email" type="email" inputMode="email" autoComplete="off" placeholder="nome@agromonitor.com.br" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void save()} className="h-9" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void save()} disabled={saving}>
            <ShieldPlus /> {saving ? "Salvando…" : "Tornar admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddAdminDialog;
