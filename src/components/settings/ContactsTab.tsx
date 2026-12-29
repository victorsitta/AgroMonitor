/** quem é avisado e em que ordem, mais as preferências de aviso */
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Bell, Mail, Pencil, Plus, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import { sendTestAlert } from "@/components/equipment/testAlert";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Contact, Settings } from "@/data/farm";
import { moveContact, removeContact, updateSettings, useSettings } from "@/lib/settingsStore";
import { cn } from "@/lib/utils";
import ContactDialog, { CHANNEL } from "./ContactDialog";

type Notify = Settings["notify"];

function ContactRow({ contact, index, total, onEdit, onRemove }: { contact: Contact; index: number; total: number; onEdit: () => void; onRemove: () => void }) {
  const move = (dir: -1 | 1) => {
    moveContact(contact.id, dir);
    toast(`${contact.name} agora é o ${index + 1 + dir}º`, { description: "A ordem de aviso já mudou." });
  };
  const arrow = "grid h-7 w-7 place-items-center text-muted-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <li className="flex items-center gap-2.5 px-3 py-2">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary tabular-nums">{index + 1}</span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="font-semibold">{contact.name}</span>
          {contact.role && <span className="text-muted-foreground">{contact.role}</span>}
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">{contact.phone}</span>
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {contact.channels.map((ch) => {
            const Icon = CHANNEL[ch].icon;
            return (
              <span key={ch} className="flex items-center gap-0.5">
                <Icon className="h-3 w-3" aria-hidden /> {CHANNEL[ch].label}
              </span>
            );
          })}
          <Chip tone={contact.hours === "sempre" ? "green" : "slate"}>{contact.hours === "sempre" ? "a qualquer hora" : "só de dia"}</Chip>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {/* um controle só para a ordem: subir e descer juntos */}
        <span role="group" aria-label={`Ordem de ${contact.name}`} className="inline-flex overflow-hidden rounded-md border border-input bg-background divide-x divide-input">
          <button type="button" className={cn(arrow, SOFT_HOVER)} aria-label={`Subir ${contact.name} na ordem`} title="Subir" disabled={index === 0} onClick={() => move(-1)}>
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={cn(arrow, SOFT_HOVER)} aria-label={`Descer ${contact.name} na ordem`} title="Descer" disabled={index === total - 1} onClick={() => move(1)}>
            <ArrowDown className="h-4 w-4" aria-hidden />
          </button>
        </span>
        <MoreMenu
          title={contact.name}
          label={`Mais ações de ${contact.name}`}
          className="h-7 w-7"
          items={[
            { label: "Editar", icon: Pencil, onSelect: onEdit },
            "sep",
            { label: "Remover", icon: Trash2, danger: true, onSelect: onRemove },
          ]}
        />
      </div>
    </li>
  );
}

function Pref({ id, label, hint, checked, onChange, children }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </label>
      {children}
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-label={label} />
    </li>
  );
}

const ContactsTab = () => {
  const { contacts, notify } = useSettings();
  const [editing, setEditing] = useState<Contact | undefined>();
  const [dialog, setDialog] = useState(false);
  const [removing, setRemoving] = useState<Contact | undefined>();

  const openNew = () => {
    setEditing(undefined);
    setDialog(true);
  };
  const openEdit = (c: Contact) => {
    setEditing(c);
    setDialog(true);
  };
  const confirmRemove = () => {
    if (!removing) return;
    removeContact(removing.id);
    toast.success("Contato removido", { description: `${removing.name} não recebe mais avisos.` });
    setRemoving(undefined);
  };

  const setNotify = (patch: Partial<Notify>, message: string) => {
    updateSettings({ notify: { ...notify, ...patch } });
    toast(message);
  };

  return (
    <div className="space-y-3">
      <Panel
        icon={Users}
        title="Quem é avisado, nesta ordem"
        side={
          <div className="flex items-center gap-1.5">
            <Button size="sm" className="h-7 text-xs" onClick={openNew}>
              <Plus /> Adicionar contato
            </Button>
            <MoreMenu
              title="Avisos"
              className="h-7 w-7"
              items={[
                { label: "Testar aviso", icon: Send, onSelect: () => sendTestAlert(contacts) },
                "sep",
                { label: "E-mails da fazenda", icon: Mail, to: "/dashboard/settings?aba=emails" },
              ]}
            />
          </div>
        }
        bodyClassName=""
      >
        {contacts.length === 0 ? (
          <Empty
            icon={Users}
            title="Ninguém cadastrado"
            text="Sem contato, o aviso não chega a ninguém."
            action={
              <Button size="sm" className="h-8" onClick={openNew}>
                <Plus /> Adicionar contato
              </Button>
            }
          />
        ) : (
          <ol className="divide-y divide-primary/25">
            {contacts.map((c, i) => (
              <ContactRow key={c.id} contact={c} index={i} total={contacts.length} onEdit={() => openEdit(c)} onRemove={() => setRemoving(c)} />
            ))}
          </ol>
        )}
        <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          O aviso crítico vai para o 1º; se ninguém marca "Vi" ou "Vou cuidar" em 10 minutos, passa para o próximo e liga.
        </p>
      </Panel>

      <Panel icon={Bell} title="Preferências de aviso" bodyClassName="">
        <ul className="divide-y divide-primary/25">
          <Pref id="pref-daily" label="Resumo diário" hint="Uma mensagem por dia com a situação de todos os silos" checked={notify.dailySummary} onChange={(v) => setNotify({ dailySummary: v }, v ? `Resumo diário ligado, às ${notify.dailyAt}` : "Resumo diário desligado")}>
            <Input
              type="time"
              aria-label="Horário do resumo"
              value={notify.dailyAt}
              disabled={!notify.dailySummary}
              onChange={(e) => e.target.value && setNotify({ dailyAt: e.target.value }, `Resumo diário às ${e.target.value}`)}
              className="h-8 w-28 text-xs tabular-nums"
            />
          </Pref>
          <Pref id="pref-night" label="Avisos de atenção também à noite" hint="Os críticos vão sempre, a qualquer hora" checked={notify.attentionAtNight} onChange={(v) => setNotify({ attentionAtNight: v }, v ? "Avisos de atenção também à noite" : "Avisos de atenção só de dia")} />
          <Pref id="pref-sound" label="Som no celular" hint="Toca mesmo no silencioso para avisos críticos" checked={notify.sound} onChange={(v) => setNotify({ sound: v }, v ? "Som ligado" : "Som desligado")} />
        </ul>
      </Panel>

      <ContactDialog open={dialog} onOpenChange={setDialog} contact={editing} />
      <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Esse contato deixa de receber avisos. Dá para cadastrar de novo depois.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <Trash2 className="h-4 w-4" aria-hidden /> Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ContactsTab;
