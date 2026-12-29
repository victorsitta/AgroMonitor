/** marcar feito: a vistoria pergunta o que se viu (opcional); os outros tipos marcam direto */
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import FormDialog from "@/components/shipping/FormDialog";
import { Textarea } from "@/components/ui/textarea";
import type { CalEvent } from "@/data/farm";
import { eventSiloName, toggleDone } from "@/lib/calendarStore";

interface Props {
  event?: CalEvent;
  onClose: () => void;
}

/** chamada direta para os tipos que não pedem nota */
export function markDone(event: CalEvent) {
  toggleDone(event.id);
  toast.success(`${event.title} feito`, { description: `${eventSiloName(event)} · fica no diário.` });
}

const DoneDialog = ({ event, onClose }: Props) => {
  const [note, setNote] = useState("");
  useEffect(() => setNote(""), [event]);
  const save = () => {
    if (!event) return;
    toggleDone(event.id, note.trim() || undefined);
    onClose();
    toast.success(`${event.title} feita`, { description: note.trim() || `${eventSiloName(event)} · sem observação` });
  };
  return (
    <FormDialog open={Boolean(event)} onOpenChange={(o) => !o && onClose()} title={event ? `${event.title}: feita` : "Vistoria feita"} description={event ? `${eventSiloName(event)}. O que você viu fica no diário e no relatório.` : undefined} saveLabel="Marcar como feita" saveIcon={Check} onSave={save}>
      <Field label="O que viu" htmlFor="done-note" hint="Ex.: sem cheiro, sem crosta, sem inseto na superfície.">
        <Textarea id="done-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opcional" autoFocus />
      </Field>
    </FormDialog>
  );
};

export default DoneDialog;
