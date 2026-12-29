/** manda um e-mail de teste pelo servidor, para conferir que o envio está de pé */
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminCall } from "@/lib/backend/admin";
import { runAdmin, validEmail } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTo?: string;
  onSent?: () => void;
}

const SendTestEmailDialog = ({ open, onOpenChange, defaultTo = "", onSent }: Props) => {
  const [to, setTo] = useState(defaultTo);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (open) {
      setTo(defaultTo);
      setTried(false);
    }
  }, [open, defaultTo]);
  const problem = validEmail(to) ? undefined : "Digite um e-mail válido";

  const send = async () => {
    setTried(true);
    if (problem) return;
    setSending(true);
    const ok = await runAdmin(
      async () => {
        const out = await adminCall("send_test_email", { to: to.trim().toLowerCase() });
        if (out.error) throw new Error(out.error);
        if (out.status === "simulado") throw new Error("O servidor não tem a chave do Resend: o e-mail ficou só registrado como simulado.");
      },
      { title: "E-mail de teste enviado", description: `Confira a caixa de ${to.trim().toLowerCase()} (e o spam).` },
      "O e-mail de teste não saiu",
    );
    setSending(false);
    onSent?.();
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enviar e-mail de teste</DialogTitle>
          <DialogDescription>Usa o mesmo caminho dos avisos de silo. Se chegar, os e-mails dos clientes também chegam.</DialogDescription>
        </DialogHeader>
        <Field label="Para" htmlFor="te-to" error={tried ? problem : undefined}>
          <Input id="te-to" type="email" inputMode="email" autoComplete="off" placeholder="voce@agromonitor.com.br" value={to} onChange={(e) => setTo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void send()} className="h-9" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void send()} disabled={sending}>
            <Send /> {sending ? "Enviando…" : "Enviar teste"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SendTestEmailDialog;
