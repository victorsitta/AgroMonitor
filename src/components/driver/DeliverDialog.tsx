/** "Entreguei": o motorista informa o ticket da balança e o peso líquido; a fazenda baixa o estoque com isso */
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import Field from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plannedT: number;
  busy?: boolean;
  onConfirm: (data: { ticketNo: string; netT: number; note?: string }) => void;
}

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const DeliverDialog = ({ open, onOpenChange, plannedT, busy, onConfirm }: Props) => {
  const [ticketNo, setTicketNo] = useState("");
  const [net, setNet] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setTicketNo("");
      setNet("");
      setNote("");
    }
  }, [open]);

  const netT = Number(net.replace(",", "."));
  const netOk = net !== "" && Number.isFinite(netT) && netT > 0 && netT <= 100;
  const ticketOk = ticketNo.trim().length >= 2;
  const farOff = netOk && Math.abs(netT - plannedT) > plannedT * 0.25;
  const valid = netOk && ticketOk;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95dvh] w-[calc(100%-1.5rem)] max-w-md gap-0 overflow-y-auto rounded-lg p-0">
        <div className="border-b-2 border-primary px-4 pb-2.5 pr-10 pt-4">
          <DialogTitle className="text-lg">Confirmar entrega</DialogTitle>
          <DialogDescription className="text-base">Copie do ticket da balança. Eram {fmtT(plannedT)} t marcadas.</DialogDescription>
        </div>
        <form
          className="flex flex-col gap-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && !busy) onConfirm({ ticketNo: ticketNo.trim(), netT, note: note.trim() || undefined });
          }}
        >
          <Field label="Número do ticket" htmlFor="dv-ticket" className="text-base [&_label]:text-sm" error={ticketNo !== "" && !ticketOk ? "Confira o número no ticket." : undefined}>
            <Input id="dv-ticket" className="h-14 text-lg tabular-nums" inputMode="numeric" autoComplete="off" value={ticketNo} onChange={(e) => setTicketNo(e.target.value)} placeholder="48260" autoFocus />
          </Field>
          <Field label="Peso líquido (t)" htmlFor="dv-net" className="text-base [&_label]:text-sm" hint={farOff ? `Bem diferente das ${fmtT(plannedT)} t marcadas. Confira antes de confirmar.` : "Ex.: 36,8"} error={net !== "" && !netOk ? "Informe um peso entre 0 e 100 t." : undefined}>
            <Input id="dv-net" className="h-14 text-lg tabular-nums" type="number" min={0.1} max={100} step={0.01} inputMode="decimal" value={net} onChange={(e) => setNet(e.target.value)} placeholder={String(plannedT)} />
          </Field>
          <Field label="Observação" htmlFor="dv-note" className="text-base [&_label]:text-sm" hint="Opcional">
            <Textarea id="dv-note" rows={2} className="text-base" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: fila na balança, desconto por umidade" />
          </Field>
          <div className="grid gap-2 border-t-2 border-primary/35 pt-3">
            <Button type="submit" size="lg" className="h-14 text-lg font-semibold [&_svg]:size-6" disabled={!valid || busy}>
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />}
              Confirmar entrega
            </Button>
            <Button type="button" variant="ghost" size="lg" className="h-12 text-base" onClick={() => onOpenChange(false)}>
              Voltar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DeliverDialog;
