/** trocar o nome de uma fazenda */
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminRenameFarm } from "@/lib/backend/admin";
import { runAdmin } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farm?: { id: string; name: string };
  onSaved?: () => void;
}

const RenameFarmDialog = ({ open, onOpenChange, farm, onSaved }: Props) => {
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      setName(farm?.name ?? "");
      setTried(false);
    }
  }, [open, farm]);
  const problem = name.trim() ? undefined : "Dê um nome para a fazenda";

  const save = async () => {
    setTried(true);
    if (!farm || problem) return;
    setSaving(true);
    const ok = await runAdmin(() => adminRenameFarm(farm.id, name), { title: "Fazenda renomeada", description: `${farm.name} agora se chama ${name.trim()}.` }, "Não deu para renomear");
    setSaving(false);
    if (ok) {
      onSaved?.();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Renomear fazenda</DialogTitle>
          <DialogDescription>O nome aparece para o cliente na plataforma e nos e-mails.</DialogDescription>
        </DialogHeader>
        <Field label="Nome" htmlFor="rf-name" error={tried ? problem : undefined}>
          <Input id="rf-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void save()} className="h-9" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void save()} disabled={saving}>
            <Check /> {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RenameFarmDialog;
