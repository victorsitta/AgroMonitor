/** cadastro de quem recebe os avisos: nome, papel, telefone, canais e horário */
import { useEffect, useState } from "react";
import { Check, Mail, MessageCircle, Phone, Smartphone } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Channel, Contact } from "@/data/farm";
import { saveContact } from "@/lib/settingsStore";

export const CHANNEL: Record<Channel, { label: string; icon: typeof Phone }> = {
  whatsapp: { label: "WhatsApp", icon: MessageCircle },
  sms: { label: "SMS", icon: Smartphone },
  ligacao: { label: "Ligação", icon: Phone },
  email: { label: "E-mail", icon: Mail },
};

export const CHANNELS = Object.keys(CHANNEL) as Channel[];

type Hours = Contact["hours"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** sem contato = novo */
  contact?: Contact;
}

const blank = (): Omit<Contact, "id"> => ({ name: "", role: "", phone: "", channels: ["whatsapp"], hours: "sempre" });

const ContactDialog = ({ open, onOpenChange, contact }: Props) => {
  const [draft, setDraft] = useState<Omit<Contact, "id">>(blank);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(contact ? { name: contact.name, role: contact.role, phone: contact.phone, channels: contact.channels, hours: contact.hours } : blank());
      setTried(false);
    }
  }, [open, contact]);

  const errors = {
    name: draft.name.trim() ? undefined : "Diga quem é",
    phone: draft.phone.trim().length >= 8 ? undefined : "Telefone com DDD, por exemplo (16) 99999-0000",
    channels: draft.channels.length ? undefined : "Escolha pelo menos um jeito de avisar",
  };
  const invalid = Boolean(errors.name || errors.phone || errors.channels);

  const toggle = (ch: Channel, on: boolean) => setDraft({ ...draft, channels: on ? [...CHANNELS.filter((c) => c === ch || draft.channels.includes(c))] : draft.channels.filter((c) => c !== ch) });

  const save = () => {
    setTried(true);
    if (invalid) return;
    saveContact({ ...draft, id: contact?.id, name: draft.name.trim(), role: draft.role.trim(), phone: draft.phone.trim() });
    onOpenChange(false);
    toast.success(contact ? "Contato atualizado" : "Contato adicionado", { description: contact ? draft.name.trim() : `${draft.name.trim()} entra no fim da ordem de aviso.` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{contact ? "Editar contato" : "Adicionar contato"}</DialogTitle>
          <DialogDescription>Quem recebe os avisos dos silos e por onde.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome" htmlFor="contact-name" error={tried ? errors.name : undefined}>
              <Input id="contact-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-9" autoFocus />
            </Field>
            <Field label="Papel" htmlFor="contact-role" hint="Por exemplo: operador, agrônomo">
              <Input id="contact-role" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="Operador" className="h-9" />
            </Field>
          </div>
          <Field label="Telefone" htmlFor="contact-phone" hint="Com DDD: é para onde vão o WhatsApp, o SMS e a ligação" error={tried ? errors.phone : undefined}>
            <Input id="contact-phone" type="tel" inputMode="tel" placeholder="(00) 90000-0000" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="h-9 tabular-nums" />
          </Field>
          <Field label="Como avisar" error={tried ? errors.channels : undefined}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {CHANNELS.map((ch) => {
                const Icon = CHANNEL[ch].icon;
                const id = `contact-ch-${ch}`;
                return (
                  <label key={ch} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox id={id} checked={draft.channels.includes(ch)} onCheckedChange={(v) => toggle(ch, v === true)} />
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {CHANNEL[ch].label}
                  </label>
                );
              })}
            </div>
          </Field>
          <Field label="Quando avisar" hint={'Avisos críticos vão sempre; "só de dia" vale para os de atenção.'}>
            <Segmented<Hours>
              label="Horário"
              value={draft.hours}
              onChange={(hours) => setDraft({ ...draft, hours })}
              options={[
                { value: "sempre", label: "A qualquer hora" },
                { value: "dia", label: "Só de dia" },
              ]}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={save}>
            <Check /> {contact ? "Salvar" : "Adicionar contato"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ContactDialog;
