/**
 * O caminho de um aviso: aberto → visto → em tratamento → resolvido.
 * Um botão principal por etapa; o resto fica discreto.
 */
import { useState } from "react";
import { Check, Eye, Hand } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { AlertItem } from "@/lib/alerts";
import { ago } from "@/components/silo/ui";
import { addPastAlert, removePastAlert } from "@/lib/pastAlerts";
import { setCare } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

/** marca que alguém já olhou o aviso (fica no menu de 3 pontinhos) */
export function markSeen(alert: AlertItem) {
  setCare(alert.item.silo.id, alert.key, "visto");
  toast(`Aviso visto no ${alert.item.silo.name}`, { description: "Os outros contatos veem que alguém já olhou." });
}

/** volta um aviso resolvido para aberto */
export function reopenAlert(alert: AlertItem) {
  setCare(alert.item.silo.id, alert.key, undefined);
  toast(`Aviso reaberto no ${alert.item.silo.name}`);
}

function ResolveDialog({ alert, open, onOpenChange }: { alert: AlertItem; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [note, setNote] = useState("");
  const { item, key, care } = alert;
  const save = () => {
    const before = care;
    const resolvedAt = Date.now();
    setCare(item.silo.id, key, "resolvido", note.trim() || undefined);
    addPastAlert({ key, siloId: item.silo.id, pointId: alert.pointId, level: alert.level === "critico" ? "critico" : "atencao", title: alert.title, detail: alert.detail, openedAt: alert.openedAt, resolvedAt, note: note.trim() });
    onOpenChange(false);
    setNote("");
    toast.success(`Aviso resolvido no ${item.silo.name}`, {
      description: alert.active ? "O sensor ainda marca o problema: se voltar, o aviso reabre em Alertas." : undefined,
      action: { label: "Desfazer", onClick: () => {
        setCare(item.silo.id, key, before?.status, before?.note);
        removePastAlert(key, resolvedAt);
      } },
    });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Marcar como resolvido</DialogTitle>
          <DialogDescription>
            {alert.title} no {item.silo.name}. O que foi feito fica no diário do silo e no relatório.
          </DialogDescription>
        </DialogHeader>
        <Field label="O que foi feito" htmlFor="resolve-note" hint="Ex.: aerado por 8 h; voltou a 24 °C.">
          <Textarea id="resolve-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Opcional" />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={SOFT_HOVER} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>
            <Check /> Resolvido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface Props {
  alert: AlertItem;
  /** só o botão principal, sem o selo da etapa */
  compact?: boolean;
  /** "Vou cuidar" é a ação principal da linha (tela de Alertas) */
  strong?: boolean;
  className?: string;
}

const CareButton = ({ alert, compact, strong, className }: Props) => {
  const [resolving, setResolving] = useState(false);
  const { item, key, status, care } = alert;
  const id = item.silo.id;
  const take = () => {
    setCare(id, key, "cuidando");
    toast.success(`Você está cuidando do ${item.silo.name}`, { description: "Quem mais receber o aviso vai ver o seu nome." });
  };
  const btn = "h-8";
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {status === "aberto" && (
        <>
          <Button size="sm" variant={strong ? "default" : "outline"} className={cn(btn, !strong && SOFT_HOVER)} onClick={take}>
            <Hand /> Vou cuidar
          </Button>
        </>
      )}
      {status === "visto" && (
        <>
          <Button size="sm" variant={strong ? "default" : "outline"} className={cn(btn, !strong && SOFT_HOVER)} onClick={take}>
            <Hand /> Vou cuidar
          </Button>
          {!compact && care && <Chip tone="slate" icon={Eye} title={`Visto ${ago((Date.now() - care.at) / 60_000)}`}>Visto</Chip>}
        </>
      )}
      {status === "cuidando" && (
        <>
          <Button size="sm" className={btn} onClick={() => setResolving(true)}>
            <Check /> Resolvido
          </Button>
          {!compact && care && <Chip tone="blue" icon={Hand} title={`Desde ${ago((Date.now() - care.at) / 60_000)}`}>Você está cuidando</Chip>}
        </>
      )}
      {status === "resolvido" && (
        <>
          {!compact && care && <Chip tone="green" icon={Check} title={care.note}>Resolvido {ago((Date.now() - care.at) / 60_000)}</Chip>}
        </>
      )}
      <ResolveDialog alert={alert} open={resolving} onOpenChange={setResolving} />
    </div>
  );
};

export default CareButton;
