/** novo evento ou edição: o título se escreve sozinho pelo tipo e pelo silo; expurgo pede o fim da carência */
import { useEffect, useState } from "react";
import { Ban, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import FormDialog from "@/components/shipping/FormDialog";
import { Segmented, SOFT_ITEMS } from "@/components/silo/ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CalEvent, EventKind } from "@/data/farm";
import { siloName, silos } from "@/data/siloData";
import { addEvent, EVENT_KIND_LABEL, updateEvent } from "@/lib/calendarStore";
import { addDays, fmtDay, relativeDay, todayKey } from "@/lib/dates";
import { defaultTitle } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: CalEvent;
  /** dia pré-escolhido (clicou num dia da grade) */
  presetDay?: string;
}

const FARM = "fazenda";
const KINDS = Object.keys(EVENT_KIND_LABEL) as EventKind[];

interface Draft {
  kind: EventKind;
  title: string;
  siloId: string;
  day: string;
  time: string;
  note: string;
  untilDay: string;
}

const blank = (day: string): Draft => ({ kind: "vistoria", title: defaultTitle("vistoria"), siloId: FARM, day, time: "", note: "", untilDay: addDays(day, 5) });

const EventDialog = ({ open, onOpenChange, event, presetDay }: Props) => {
  const [draft, setDraft] = useState<Draft>(() => blank(todayKey()));
  /** o título só se reescreve sozinho enquanto o produtor não digitou nele */
  const [titleTouched, setTitleTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (event) {
      setDraft({ kind: event.kind, title: event.title, siloId: event.siloId ?? FARM, day: event.day, time: event.time ?? "", note: event.note ?? "", untilDay: event.untilDay ?? addDays(event.day, 5) });
      setTitleTouched(true);
    } else {
      setDraft(blank(presetDay ?? todayKey()));
      setTitleTouched(false);
    }
  }, [open, event, presetDay]);

  const siloLabel = draft.siloId === FARM ? undefined : siloName(draft.siloId);
  const retitle = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch };
    const silo = next.siloId === FARM ? undefined : siloName(next.siloId);
    setDraft(titleTouched ? next : { ...next, title: defaultTitle(next.kind, silo) });
  };
  const isFumigation = draft.kind === "expurgo";
  const valid = draft.title.trim().length > 0 && draft.day.length === 10 && (!isFumigation || (draft.untilDay.length === 10 && draft.untilDay >= draft.day));

  const save = () => {
    const data: Omit<CalEvent, "id"> = {
      kind: draft.kind,
      title: draft.title.trim(),
      siloId: draft.siloId === FARM ? undefined : draft.siloId,
      day: draft.day,
      time: draft.time || undefined,
      note: draft.note.trim() || undefined,
      untilDay: isFumigation ? draft.untilDay : undefined,
      done: event?.done,
    };
    const when = `${relativeDay(draft.day)}${draft.time ? ` às ${draft.time}` : ""} · ${siloLabel ?? "Fazenda toda"}`;
    if (event) {
      updateEvent(event.id, data);
      toast.success(`${data.title} atualizado`, { description: when });
    } else {
      addEvent(data);
      toast.success(`${data.title} marcado`, { description: isFumigation ? `${when} · carência até ${fmtDay(draft.untilDay)}` : when });
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={event ? "Editar evento" : "Novo evento"}
      description="Entra na agenda e no diário. Expurgo trava a expedição do silo durante a carência."
      onSave={save}
      saveDisabled={!valid}
      saveLabel={event ? "Salvar evento" : "Marcar na agenda"}
      saveIcon={CalendarPlus}
      footer={
        isFumigation && (
          <span className="flex items-center gap-1.5 font-semibold text-[#a01f20] dark:text-[#f28b8b]">
            <Ban className="h-4 w-4 shrink-0" aria-hidden /> Até {draft.untilDay ? fmtDay(draft.untilDay) : "essa data"} não se expede nem se entra no silo.
          </span>
        )
      }
    >
      <Field label="Tipo">
        <Segmented<EventKind> label="Tipo de evento" value={draft.kind} onChange={(kind) => retitle({ kind })} options={KINDS.map((k) => ({ value: k, label: EVENT_KIND_LABEL[k] }))} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Título" htmlFor="ev-title" className="sm:col-span-2" hint={titleTouched ? undefined : "Se escreve sozinho pelo tipo e pelo silo; pode mudar"}>
          <Input
            id="ev-title"
            className="h-9"
            value={draft.title}
            onChange={(e) => {
              setTitleTouched(true);
              setDraft({ ...draft, title: e.target.value });
            }}
            placeholder="O que vai ser feito"
          />
        </Field>
        <Field label="Silo">
          <Select value={draft.siloId} onValueChange={(siloId) => retitle({ siloId })}>
            <SelectTrigger aria-label="Silo" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={SOFT_ITEMS}>
              <SelectItem value={FARM}>Fazenda toda</SelectItem>
              {silos.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} · {s.grain}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dia" htmlFor="ev-day">
            <Input id="ev-day" className="h-9 tabular-nums" type="date" value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value, untilDay: isFumigation && draft.untilDay < e.target.value ? addDays(e.target.value, 5) : draft.untilDay })} />
          </Field>
          <Field label="Hora" htmlFor="ev-time" hint="Opcional">
            <Input id="ev-time" className="h-9 tabular-nums" type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
          </Field>
        </div>
        {isFumigation && (
          <Field label="Fim da carência" htmlFor="ev-until" hint="Até essa data não se expede nem se entra no silo." error={draft.untilDay && draft.untilDay < draft.day ? "A carência termina depois do expurgo." : undefined}>
            <Input id="ev-until" className="h-9 tabular-nums" type="date" min={draft.day} value={draft.untilDay} onChange={(e) => setDraft({ ...draft, untilDay: e.target.value })} />
          </Field>
        )}
        <Field label="Observação" htmlFor="ev-note" hint="Opcional" className={isFumigation ? undefined : "sm:col-span-2"}>
          <Textarea id="ev-note" rows={2} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Ex.: todos os silos: cheiro, crosta, insetos" className="min-h-0 resize-none" />
        </Field>
      </div>
    </FormDialog>
  );
};

export default EventDialog;
