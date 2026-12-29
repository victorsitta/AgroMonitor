/** a agenda em lista, agrupada por dia, de hoje em diante; o que já passou fica atrás de um botão */
import { useState } from "react";
import { CalendarDays, History } from "lucide-react";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { CalEvent } from "@/data/farm";
import { fmtDayLong, relativeDay, todayKey } from "@/lib/dates";
import type { AgendaItem } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";
import AgendaRow from "./AgendaRow";
import { cap, sortItems } from "./shared";

interface Props {
  items: AgendaItem[];
  onEdit: (event: CalEvent) => void;
  onDone: (event: CalEvent) => void;
  onNew: () => void;
}

function groupByDay(items: AgendaItem[]) {
  const map = new Map<string, AgendaItem[]>();
  [...items].sort(sortItems).forEach((a) => map.set(a.day, [...(map.get(a.day) ?? []), a]));
  return [...map.entries()];
}

const AgendaList = ({ items, onEdit, onDone, onNew }: Props) => {
  const today = todayKey();
  const [showPast, setShowPast] = useState(false);
  const past = items.filter((a) => a.day < today);
  const ahead = items.filter((a) => a.day >= today);
  const groups = groupByDay(showPast ? items : ahead);
  return (
    <div className="space-y-3">
      {past.length > 0 && (
        <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => setShowPast((v) => !v)} aria-pressed={showPast}>
          <History /> {showPast ? "Esconder passados" : `Mostrar passados (${past.length})`}
        </Button>
      )}
      {groups.length === 0 ? (
        <Panel icon={CalendarDays} title="Agenda" className="border-primary/40" bodyClassName="">
          <Empty icon={CalendarDays} title="Nada marcado daqui em diante" text="Marque a próxima vistoria para não perder o ritmo." action={<Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>Novo evento</Button>} />
        </Panel>
      ) : (
        groups.map(([day, list]) => {
          const late = day < today && list.some((a) => !a.done && a.kind !== "expurgo");
          return (
            <Panel
              key={day}
              icon={CalendarDays}
              title={
                <>
                  {relativeDay(day)} <span className="font-normal text-muted-foreground">· {cap(fmtDayLong(day))}</span>
                </>
              }
              side={late ? <span className="text-xs font-semibold text-[#a01f20]">Atrasado</span> : <span className="text-xs tabular-nums text-muted-foreground">{list.length} {list.length === 1 ? "item" : "itens"}</span>}
              className={cn("border-primary/40", day < today && "opacity-80")}
              bodyClassName=""
            >
              <ul className="divide-y divide-primary/25">
                {list.map((a) => (
                  <AgendaRow key={a.id} item={a} onEdit={onEdit} onDone={onDone} />
                ))}
              </ul>
            </Panel>
          );
        })
      )}
    </div>
  );
};

export default AgendaList;
