/** Aba Diário: tudo o que aconteceu no silo, em ordem, e um campo para anotar */
import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { JournalKind } from "@/data/farm";
import { dayKey, fmtDayLong, fmtTime, relativeDay, todayKey } from "@/lib/dates";
import { JOURNAL_KIND_LABEL, log, useJournal } from "@/lib/journal";
import Panel from "./Panel";

const TONE: Record<JournalKind, Tone> = { estado: "slate", nivel: "slate", aeracao: "green", alerta: "amber", carga: "blue", estoque: "teal", evento: "teal", equipamento: "red", nota: "slate" };

export function JournalList({ siloId, limit }: { siloId?: string; limit?: number }) {
  const all = useJournal();
  const entries = (siloId ? all.filter((j) => j.siloId === siloId) : all).slice(0, limit ?? all.length);
  const today = todayKey();
  if (!entries.length) return <Empty icon={BookOpen} title="Nada registrado ainda" text="Mudanças de estado, aeração, avisos e cargas aparecem aqui." />;
  const days = [...new Set(entries.map((j) => dayKey(j.at)))];
  return (
    <ol className="text-sm">
      {days.map((day) => (
        <li key={day} className="border-b border-primary/40 last:border-0">
          <h3 className="sticky top-12 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
            {day === today ? "Hoje" : relativeDay(day, today) === "Ontem" ? "Ontem" : fmtDayLong(day)}
          </h3>
          <ul className="divide-y divide-primary/35">
            {entries
              .filter((j) => dayKey(j.at) === day)
              .map((j) => (
                <li key={j.id} className="grid grid-cols-[2.75rem_1fr_auto] items-start gap-2 px-3 py-1.5">
                  <span className="pt-0.5 text-xs tabular-nums text-muted-foreground">{fmtTime(j.at)}</span>
                  <span className="min-w-0">
                    {j.text}
                    <span className="block text-xs text-muted-foreground">{j.by}</span>
                  </span>
                  <Chip tone={TONE[j.kind]}>{JOURNAL_KIND_LABEL[j.kind]}</Chip>
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

const SiloJournal = ({ siloId }: { siloId: string }) => {
  const [text, setText] = useState("");
  const add = () => {
    const note = text.trim();
    if (!note) return;
    log({ siloId, kind: "nota", text: note });
    setText("");
    toast.success("Nota registrada no diário");
  };
  return (
    <Panel icon={BookOpen} title="Diário do silo" bodyClassName="">
      <form
        className="flex gap-2 border-b-2 border-primary/35 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Anotar algo: cheiro, crosta, inseto, visita do agrônomo…" aria-label="Nova nota" className="h-9" />
        <Button type="submit" size="sm" className="h-9" disabled={!text.trim()}>
          <Plus /> Anotar
        </Button>
      </form>
      <JournalList siloId={siloId} />
    </Panel>
  );
};

export default SiloJournal;
