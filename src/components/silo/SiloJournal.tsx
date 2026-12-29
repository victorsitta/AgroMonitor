/** Aba Diário: tudo o que aconteceu no silo, em ordem, e um campo para anotar */
import { useMemo, useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { JournalKind } from "@/data/farm";
import { dayKey, fmtDayLong, fmtTime, relativeDay, todayKey } from "@/lib/dates";
import { JOURNAL_KIND_LABEL, log, useJournal } from "@/lib/journal";
import Panel from "./Panel";

const TONE: Record<JournalKind, Tone> = { estado: "slate", nivel: "slate", aeracao: "green", alerta: "amber", carga: "blue", estoque: "teal", evento: "teal", equipamento: "red", nota: "slate" };

export function JournalList({ siloId, limit }: { siloId?: string; limit?: number }) {
  const all = useJournal();
  const filtered = useMemo(() => (siloId ? all.filter((j) => j.siloId === siloId) : all).slice(0, limit ?? all.length), [all, siloId, limit]);
  // com `limit` a lista já vem curta: sem páginas
  const pager = usePager(filtered, limit ? Math.max(1, limit) : 20, siloId);
  const entries = pager.slice;
  const today = todayKey();
  if (!filtered.length) return <Empty icon={BookOpen} title="Nada registrado ainda" text="Mudanças de estado, aeração, avisos e cargas aparecem aqui, na ordem em que acontecem." />;
  const days = [...new Set(entries.map((j) => dayKey(j.at)))];
  return (
    <>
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
                <li key={j.id} className="grid grid-cols-[2.75rem_1fr_auto] items-start gap-2 px-3 py-1.5 transition-colors hover:bg-primary/[0.03]">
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
    <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="registros" />
    </>
  );
}

const SiloJournal = ({ siloId }: { siloId: string }) => {
  const [text, setText] = useState("");
  const add = () => {
    const note = text.trim();
    if (!note) return;
    log({ siloId, kind: "nota", text: note });
    setText("");
    toast.success("Nota registrada", { description: note });
  };
  return (
    <Panel icon={BookOpen} title="Diário do silo" side={<span className="hidden text-xs text-muted-foreground sm:inline">tudo o que aconteceu, na ordem</span>} bodyClassName="">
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
