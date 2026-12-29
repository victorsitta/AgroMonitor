import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check } from "lucide-react";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { relativeDay, todayKey } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/logisticsStore";
import { AGENDA_KIND_LABEL, useAgenda, type AgendaKind } from "@/lib/useAgenda";
import { cn } from "@/lib/utils";

export const KIND_TONE: Record<AgendaKind, Tone> = { carga: "blue", vistoria: "teal", expurgo: "red", manutencao: "amber", aeracao: "green", amostragem: "slate", outro: "slate" };

/** o que está marcado para hoje, o que ficou para trás e o que vem logo depois */
const Today = () => {
  const today = todayKey();
  const agenda = useAgenda();
  const pending = agenda.filter((a) => !a.done);
  const late = pending.filter((a) => a.day < today && a.kind !== "expurgo");
  const todayItems = pending.filter((a) => a.day === today || (a.kind === "expurgo" && a.day <= today && (a.untilDay ?? a.day) >= today));
  const soon = pending.filter((a) => a.day > today).slice(0, 3);
  const shown = [...late, ...todayItems, ...soon].slice(0, 6);
  return (
    <Panel
      icon={CalendarDays}
      title="Hoje"
      side={
        <Link to="/dashboard/calendar" className="flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline">
          Agenda <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      }
      bodyClassName={shown.length ? "px-3 py-1" : ""}
    >
      {shown.length === 0 ? (
        <Empty icon={Check} title="Nada marcado" text="Use a agenda para vistorias, expurgo e manutenção." />
      ) : (
        <ul className="divide-y divide-primary/25">
          {shown.map((a) => {
            const isLate = a.day < today && a.kind !== "expurgo";
            const to = a.load ? `/dashboard/shipping?carga=${a.load.id}` : `/dashboard/calendar?dia=${a.day}`;
            return (
              <li key={a.id}>
                <Link to={to} className="-mx-3 flex min-w-0 items-center gap-2 px-3 py-1.5 text-sm outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className={cn("w-16 shrink-0 text-xs tabular-nums", isLate ? "font-semibold text-[#a01f20] dark:text-[#f28b8b]" : "text-muted-foreground")}>
                    {isLate ? "Atrasado" : a.day === today ? (a.time ?? "Hoje") : relativeDay(a.day)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{a.title}</span>
                    <span className="text-muted-foreground"> · {a.siloLabel}</span>
                  </span>
                  <Chip tone={KIND_TONE[a.kind]} className="shrink-0">
                    {a.load ? STATUS_LABEL[a.load.status] : AGENDA_KIND_LABEL[a.kind]}
                  </Chip>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

export default Today;
