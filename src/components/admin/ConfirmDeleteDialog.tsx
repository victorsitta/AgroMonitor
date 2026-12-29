/** apagar algo que não volta: a pessoa digita o nome para confirmar */
import { useEffect, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  /** o que a pessoa precisa digitar igual */
  name: string;
  verb?: string;
  onConfirm: () => Promise<void> | void;
}

const ConfirmDeleteDialog = ({ open, onOpenChange, title, description, name, verb = "Apagar", onConfirm }: Props) => {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setTyped("");
  }, [open]);
  const matches = typed.trim() === name.trim();

  const go = async () => {
    if (!matches) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Field
          label={
            <>
              Digite <b className="text-foreground">{name}</b> para confirmar
            </>
          }
          htmlFor="confirm-name"
          hint="Isso não tem volta."
        >
          <Input id="confirm-name" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void go()} className="h-9" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" className="h-9" onClick={() => void go()} disabled={!matches || busy}>
            <Trash2 /> {busy ? "Apagando…" : verb}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDeleteDialog;
