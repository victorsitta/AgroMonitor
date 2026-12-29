/**
 * Calendário: vistorias, expurgo, manutenção, aeração, amostragem e cargas num lugar só.
 * Mês e semana para enxergar; lista para fazer; o detalhe do dia tem os botões.
 */
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarCheck, CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Download, List, Plus, Truck } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import ViewSwitch from "@/components/app/ViewSwitch";
import AgendaList from "@/components/calendar/AgendaList";
import DayDetail from "@/components/calendar/DayDetail";
import DoneDialog, { markDone } from "@/components/calendar/DoneDialog";
import EventDialog from "@/components/calendar/EventDialog";
import MonthGrid from "@/components/calendar/MonthGrid";
import { cap, fmtWeekRange, shiftMonth, weekStart } from "@/components/calendar/shared";
import WeekView from "@/components/calendar/WeekView";
import { BarDivider, BarSpacer, FilterBar, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CalEvent } from "@/data/farm";
import { downloadCsv } from "@/lib/csv";
import { addDays, fmtDay, fmtMonth, monthKey, todayKey } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/logisticsStore";
import { useSilos } from "@/lib/siloStore";
import { AGENDA_KIND_LABEL, useAgenda, type AgendaKind } from "@/lib/useAgenda";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type View = "mes" | "semana" | "lista";
const KINDS = Object.keys(AGENDA_KIND_LABEL) as AgendaKind[];

/** `?dia=2026-01-15` abre o calendário já nesse dia (link da busca e de outras telas) */
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const CalendarPage = () => {
  usePageTitle("Calendário");
  const agenda = useAgenda();
  const silos = useSilos();
  const today = todayKey();
  const [params] = useSearchParams();
  const linked = params.get("dia");
  const start = linked && DAY_RE.test(linked) ? linked : today;
  const [view, setView] = useState<View>("mes");
  const [month, setMonth] = useState(() => monthKey(start));
  const [week, setWeek] = useState(() => weekStart(start));
  const [day, setDay] = useState(start);
  const [kind, setKind] = useState<"todos" | AgendaKind>("todos");
  const [siloId, setSiloId] = useState("todos");
  const [eventDialog, setEventDialog] = useState<{ open: boolean; event?: CalEvent; day?: string }>({ open: false });
  const [doing, setDoing] = useState<CalEvent | undefined>();

  const items = useMemo(() => agenda.filter((a) => (kind === "todos" || a.kind === kind) && (siloId === "todos" || a.siloId === siloId || a.siloId === undefined)), [agenda, kind, siloId]);

  const goToday = () => {
    setMonth(monthKey(today));
    setWeek(weekStart(today));
    setDay(today);
  };
  const shift = (n: number) => {
    if (view === "mes") {
      const next = shiftMonth(month, n);
      setMonth(next);
      setDay(next === monthKey(today) ? today : `${next}-01`);
    } else {
      const next = addDays(week, 7 * n);
      setWeek(next);
      setDay(next === weekStart(today) ? today : next);
    }
  };
  /** clicar num dia de outro mês muda o mês junto */
  const pickDay = (d: string) => {
    setDay(d);
    setMonth(monthKey(d));
    setWeek(weekStart(d));
  };
  const onDone = (event: CalEvent) => (event.kind === "vistoria" ? setDoing(event) : markDone(event));
  const onEdit = (event: CalEvent) => setEventDialog({ open: true, event });
  const onNew = (d?: string) => setEventDialog({ open: true, day: d });

  const exportCsv = () =>
    downloadCsv(
      `agenda-${today}`,
      ["Dia", "Hora", "Tipo", "Título", "Silo", "Situação", "Carência até", "Observação"],
      items.map((a) => [fmtDay(a.day), a.time, AGENDA_KIND_LABEL[a.kind], a.title, a.siloLabel, a.load ? STATUS_LABEL[a.load.status] : a.done ? "Feito" : "Pendente", a.untilDay ? fmtDay(a.untilDay) : undefined, a.event?.note]),
    );

  const periodLabel = view === "mes" ? cap(fmtMonth(`${month}-01`)) : fmtWeekRange(week);
  const pending = agenda.filter((a) => !a.done && a.day >= today).length;
  const late = agenda.filter((a) => !a.done && a.day < today && a.kind !== "expurgo").length;
  const onToday = view === "mes" ? month === monthKey(today) : week === weekStart(today);

  return (
    <div className="space-y-3">
      <PageHeader
        title="Calendário"
        description={`${pending} por fazer daqui em diante${late ? ` · ${late} ${late === 1 ? "atrasado" : "atrasados"}` : ""} · vistorias, expurgo, manutenção, aeração, amostragem e cargas`}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => onNew(day)}>
              <Plus /> Novo evento
            </Button>
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={goToday} disabled={onToday && day === today}>
              <CalendarCheck /> Hoje
            </Button>
            <MoreMenu
              items={[
                { label: "Ver cargas na expedição", icon: Truck, to: "/dashboard/shipping" },
                "sep",
                { label: "Baixar agenda (planilha)", icon: Download, onSelect: exportCsv },
              ]}
            />
          </>
        }
      />

      <FilterBar>
        {view !== "lista" && (
          <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="icon" className={cn("h-8 w-8", SOFT_HOVER)} onClick={() => shift(-1)} aria-label={view === "mes" ? "Mês anterior" : "Semana anterior"}>
              <ChevronLeft />
            </Button>
            <span className="min-w-[9rem] text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {periodLabel}
            </span>
            <Button variant="ghost" size="icon" className={cn("h-8 w-8", SOFT_HOVER)} onClick={() => shift(1)} aria-label={view === "mes" ? "Próximo mês" : "Próxima semana"}>
              <ChevronRight />
            </Button>
          </div>
        )}
        {view !== "lista" && <BarDivider />}
        <Select value={kind} onValueChange={(v) => setKind(v as "todos" | AgendaKind)}>
          <SelectTrigger aria-label="Tipo" className="h-8 w-full text-xs sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            <SelectItem value="todos">Todos os tipos</SelectItem>
            {KINDS.map((k) => (
              <SelectItem key={k} value={k}>
                {AGENDA_KIND_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={siloId} onValueChange={setSiloId}>
          <SelectTrigger aria-label="Silo" className="h-8 w-full text-xs sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            <SelectItem value="todos">Todos os silos</SelectItem>
            {silos.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name} · {s.grain}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <BarSpacer />
        <ViewSwitch<View>
          label="Visualização"
          value={view}
          onChange={setView}
          options={[
            { value: "mes", label: "Mês", icon: CalendarDays },
            { value: "semana", label: "Semana", icon: CalendarRange },
            { value: "lista", label: "Lista", icon: List },
          ]}
        />
      </FilterBar>

      {view === "lista" ? (
        <AgendaList items={items} onEdit={onEdit} onDone={onDone} onNew={() => onNew()} />
      ) : (
        <div className={cn("grid gap-3", view === "mes" && "xl:grid-cols-[1fr_22rem]")}>
          {view === "mes" ? <MonthGrid month={month} items={items} selected={day} onSelect={pickDay} /> : <WeekView start={week} items={items} selected={day} onSelect={setDay} />}
          {/* ao lado da grade (celular e telão): duas linhas por item; embaixo da grade, na largura toda: uma linha */}
          <DayDetail day={day} items={items} onEdit={onEdit} onDone={onDone} onNew={onNew} compact className={cn("xl:self-start", view === "mes" && "lg:hidden xl:block")} />
          {view === "mes" && <DayDetail day={day} items={items} onEdit={onEdit} onDone={onDone} onNew={onNew} compact={false} className="hidden lg:block xl:hidden" />}
        </div>
      )}

      <p className="text-xs text-muted-foreground">As cargas vêm da Expedição; o expurgo trava a saída do silo até o fim da carência. Agenda de exemplo.</p>

      <EventDialog open={eventDialog.open} onOpenChange={(open) => setEventDialog((s) => ({ ...s, open }))} event={eventDialog.event} presetDay={eventDialog.day} />
      <DoneDialog event={doing} onClose={() => setDoing(undefined)} />
    </div>
  );
};

export default CalendarPage;
