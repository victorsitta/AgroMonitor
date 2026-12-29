/**
 * Relatórios: o resumo do mês (números, por silo e a máxima semanal), o registro
 * semanal de segunda-feira às 7 h e o registro de atividades (tudo o que ficou no diário).
 * É o que o produtor manda em PDF para o agrônomo.
 */
import { useMemo, useState } from "react";
import { CalendarRange, Copy, Download, FileDown, FileText, ListChecks, Printer } from "lucide-react";
import { toast } from "sonner";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import ViewSwitch from "@/components/app/ViewSwitch";
import ActivityLog, { activityRow } from "@/components/reports/ActivityLog";
import MonthBySilo, { type SiloMonthRow } from "@/components/reports/MonthBySilo";
import MonthSummary, { type MonthTotals } from "@/components/reports/MonthSummary";
import PrintHeader from "@/components/reports/PrintHeader";
import { aerationHours, alertCount, hours, inRange, lastMonths, mondaysAt7, monthRange, monthShort, siloMaxAt, siloTemps, temp, tons } from "@/components/reports/reportUtils";
import WeeklyLog, { type WeekRow } from "@/components/reports/WeeklyLog";
import WeeklyMaxChart from "@/components/reports/WeeklyMaxChart";
import { BarDivider, BarSpacer, FilterBar, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { JournalKind } from "@/data/farm";
import { useAlerts } from "@/lib/alerts";
import { HOUR } from "@/data/siloData";
import { hasLive } from "@/lib/backend/live";
import { downloadCsv } from "@/lib/csv";
import { dayKey, fmtDay, fmtMonth, parseDay } from "@/lib/dates";
import { JOURNAL_KIND_LABEL, JOURNAL_KINDS, useJournal } from "@/lib/journal";
import { useLogistics } from "@/lib/logisticsStore";
import { useSettings } from "@/lib/settingsStore";
import { limitsFor, tonsAt, useSiloItems } from "@/lib/siloStore";
import { SILO_OPTIONS, useStock } from "@/lib/stockStore";
import { usePageTitle } from "@/lib/usePageTitle";

type Mode = "mensal" | "semanal" | "atividades";
const MODE_LABEL: Record<Mode, string> = { mensal: "Mensal", semanal: "Semanal", atividades: "Atividades" };

const PERIODS = [
  { value: "7", label: "7 dias", days: 7 },
  { value: "30", label: "30 dias", days: 30 },
  { value: "90", label: "90 dias", days: 90 },
  { value: "tudo", label: "Tudo", days: undefined },
];

const ReportsPage = () => {
  usePageTitle("Relatórios");
  const [now] = useState(() => Date.now());
  const alerts = useAlerts(now);
  const { farm } = useSettings();
  const allItems = useSiloItems(now);
  const { movements } = useStock();
  const { loads } = useLogistics();
  const journal = useJournal();

  const months = useMemo(() => lastMonths(now), [now]);
  const [month, setMonth] = useState(months[months.length - 1]);
  const [siloId, setSiloId] = useState("todos");
  const [mode, setMode] = useState<Mode>("mensal");
  const [kind, setKind] = useState<JournalKind | "todos">("todos");
  const [periodKey, setPeriodKey] = useState("30");

  const items = useMemo(() => [...allItems].sort((a, b) => a.silo.name.localeCompare(b.silo.name, "pt-BR")), [allItems]);
  const picked = siloId === "todos" ? items : items.filter((i) => i.silo.id === siloId);
  const range = useMemo(() => monthRange(month, now), [month, now]);

  // ---- mensal ----
  const rows = useMemo(
    (): SiloMonthRow[] =>
      picked.map((item) => {
        const temps = siloTemps(now, item, range);
        return {
          siloId: item.silo.id,
          name: item.silo.name,
          grain: item.silo.grain,
          storedT: tonsAt(item.silo, item.settings),
          avg: temps?.avg,
          max: temps?.max,
          alerts: alertCount(alerts, range, item.silo.id),
          aerationH: aerationHours(now, item.silo.id, journal, range),
          outT: movements.filter((m) => m.siloId === item.silo.id && m.type === "saida" && inRange(m.at, range)).reduce((s, m) => s + m.tons, 0),
          hot: temps !== undefined && temps.max > limitsFor(item.silo.grain).attention,
        };
      }),
    [picked, now, range, journal, alerts, movements],
  );
  // o silo que mais esquentou no mês é o número forte do resumo
  const hottestRow = rows.filter((r) => r.max !== undefined).sort((a, b) => (b.max ?? 0) - (a.max ?? 0))[0];
  const totals: MonthTotals = {
    silos: picked.filter((i) => i.evaluation.measuring).length,
    alerts: rows.reduce((s, r) => s + r.alerts, 0),
    aerationH: rows.reduce((s, r) => s + r.aerationH, 0),
    inT: movements.filter((m) => m.type === "entrada" && inRange(m.at, range) && (siloId === "todos" || m.siloId === siloId)).reduce((s, m) => s + m.tons, 0),
    outT: rows.reduce((s, r) => s + r.outT, 0),
    delivered: loads.filter((l) => l.status === "entregue" && inRange(parseDay(l.day).getTime(), range) && (siloId === "todos" || l.siloId === siloId)).length,
    maxTemp: hottestRow?.max,
    hottestName: hottestRow?.name,
    hot: hottestRow?.hot ?? false,
  };
  // no "Todos", o gráfico mostra o silo mais quente agora
  const chartItem = siloId === "todos" ? [...picked].sort((a, b) => (b.evaluation.hottest?.value ?? -1) - (a.evaluation.hottest?.value ?? -1))[0] : picked[0];

  // ---- semanal ----
  const mondays = useMemo(() => mondaysAt7(now), [now]);
  const weekRows = useMemo((): WeekRow[] => mondays.map((at) => ({ at, values: picked.map((i) => siloMaxAt(now, i, at)) })), [mondays, picked, now]);

  // ---- atividades ----
  const period = PERIODS.find((p) => p.value === periodKey) ?? PERIODS[1];
  const activities = useMemo(() => {
    const since = period.days === undefined ? -Infinity : now - period.days * 24 * HOUR;
    return journal.filter((e) => e.at >= since && (siloId === "todos" || e.siloId === siloId) && (kind === "todos" || e.kind === kind));
  }, [journal, now, period.days, siloId, kind]);

  const periodLabel =
    mode === "mensal"
      ? fmtMonth(month)
      : mode === "semanal"
        ? `${fmtDay(dayKey(mondays[0]))} a ${fmtDay(dayKey(mondays[mondays.length - 1]))}, segundas às 7 h`
        : period.days === undefined
          ? "todo o diário"
          : `últimos ${period.days} dias`;

  const download = () => {
    if (mode === "mensal") {
      downloadCsv(
        `relatorio-${month}`,
        ["Silo", "Grão", "Armazenado (t)", "Média (°C)", "Máxima (°C)", "Avisos", "Aeração (h)", "Saídas (t)"],
        rows.map((r) => [r.name, r.grain, r.storedT, r.avg === undefined ? "sem dado" : Math.round(r.avg * 10) / 10, r.max === undefined ? "sem dado" : r.max, r.alerts, Math.round(r.aerationH * 10) / 10, r.outT]),
      );
    } else if (mode === "semanal") {
      downloadCsv(
        `registro-semanal-${dayKey(now)}`,
        ["Segunda-feira 7 h", ...picked.map((i) => `${i.silo.name} (°C)`)],
        weekRows.map((r) => [fmtDay(dayKey(r.at)), ...r.values.map((v) => v ?? "—")]),
      );
    } else {
      downloadCsv(`atividades-${dayKey(now)}`, ["Quando", "Silo", "Tipo", "Quem", "O que aconteceu"], activities.map(activityRow));
    }
  };

  const pdf = async () => {
    // o gerador de PDF é pesado: só baixa quando alguém pede
    const { downloadMonthlyPdf } = await import("@/components/reports/pdf");
    downloadMonthlyPdf({
      farm,
      month,
      monthLabel: fmtMonth(month),
      totals,
      rows,
      weekSilos: picked.map((i) => i.silo.name),
      weekRows,
      now,
      example: !hasLive(),
    });
    toast.success("PDF pronto", { description: "Mande para o agrônomo pelo WhatsApp ou por e-mail." });
  };

  const copySummary = async () => {
    const lines =
      mode === "mensal"
        ? [
            `${farm.name} · ${fmtMonth(month)}`,
            `Máxima do mês: ${totals.maxTemp === undefined ? "sem dado" : `${temp(totals.maxTemp)} °C (${totals.hottestName})`}`,
            `${totals.silos} silos monitorados · ${totals.alerts} avisos · ${hours(totals.aerationH)} h de aeração`,
            `Entradas ${tons(totals.inT)} t · Saídas ${tons(totals.outT)} t · ${totals.delivered} cargas entregues`,
            ...rows.map((r) => `${r.name} (${r.grain}): ${tons(r.storedT)} t, máx. ${r.max === undefined ? "sem dado" : `${temp(r.max)} °C`}, ${r.alerts} avisos, ${hours(r.aerationH)} h de aeração`),
          ]
        : mode === "semanal"
          ? [`${farm.name} · registro semanal (segunda-feira às 7 h), máxima em °C`, `Semana; ${picked.map((i) => i.silo.name).join("; ")}`, ...weekRows.map((r) => `${fmtDay(dayKey(r.at))}; ${r.values.map((v) => (v === undefined ? "—" : temp(v))).join("; ")}`)]
          : [`${farm.name} · atividades (${periodLabel})`, ...activities.map((e) => activityRow(e).join(" · "))];
    try {
      await navigator.clipboard.writeText([...lines, ...(hasLive() ? [] : ["(dados de exemplo)"])].join("\n"));
      toast.success("Resumo copiado", { description: "Cole na conversa com o agrônomo." });
    } catch {
      toast.error("Não deu para copiar", { description: "Selecione o texto na tela e copie à mão." });
    }
  };

  return (
    <div className="space-y-3 print:space-y-2 print:text-[11px]">
      <PageHeader
        title="Relatórios"
        description={`${farm.name} · ${periodLabel}. O que o agrônomo pede, pronto para mandar.`}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={pdf}>
              <FileDown className="h-4 w-4" aria-hidden /> Baixar PDF
            </Button>
            <Button variant="outline" size="sm" className={`h-8 ${SOFT_HOVER}`} onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden /> Imprimir
            </Button>
            <MoreMenu
              items={[
                { label: mode === "atividades" ? "Baixar CSV das atividades" : "Baixar planilha (CSV)", icon: Download, onSelect: download },
                { label: "Copiar resumo", icon: Copy, onSelect: copySummary },
              ]}
            />
          </>
        }
      />

      <PrintHeader farm={farm.name} city={`${farm.city}, ${farm.state}`} period={periodLabel} now={now} />

      <FilterBar>
        {mode === "mensal" && (
          <>
            <Segmented<string> label="Mês" value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: monthShort(m) }))} />
            <BarDivider />
          </>
        )}
        {mode === "atividades" && (
          <>
            <Segmented<string> label="Período" value={period.value} onChange={setPeriodKey} options={PERIODS.map((p) => ({ value: p.value, label: p.label }))} />
            <BarDivider />
          </>
        )}
        <Select value={siloId} onValueChange={setSiloId}>
          <SelectTrigger aria-label="Silo" className="h-8 flex-1 text-xs sm:w-44 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            <SelectItem value="todos">Todos os silos</SelectItem>
            {SILO_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {mode === "atividades" && (
          <Select value={kind} onValueChange={(v) => setKind(v as JournalKind | "todos")}>
            <SelectTrigger aria-label="Tipo" className="h-8 flex-1 text-xs sm:w-36 sm:flex-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={SOFT_ITEMS}>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              {JOURNAL_KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {JOURNAL_KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <BarSpacer />
        <ViewSwitch<Mode>
          label="Tipo de relatório"
          value={mode}
          onChange={setMode}
          options={[
            { value: "mensal", label: MODE_LABEL.mensal, icon: FileText },
            { value: "semanal", label: MODE_LABEL.semanal, icon: CalendarRange },
            { value: "atividades", label: MODE_LABEL.atividades, icon: ListChecks },
          ]}
        />
      </FilterBar>

      {mode === "mensal" && (
        <>
          <MonthSummary totals={totals} title={`Resumo do mês · ${fmtMonth(month)}`} />
          <MonthBySilo rows={rows} />
          {chartItem && <WeeklyMaxChart item={chartItem} now={now} pickedAll={siloId === "todos"} />}
        </>
      )}
      {mode === "semanal" && <WeeklyLog items={picked} rows={weekRows} />}
      {mode === "atividades" && <ActivityLog entries={activities} total={journal.length} />}

      <p className="text-xs text-muted-foreground">
        {mode === "mensal"
          ? "Média e máxima dos sensores dentro do grão, uma amostra por dia. O histórico guarda 90 dias: antes disso aparece \"sem dado\". O PDF traz o mês e o registro semanal juntos."
          : mode === "semanal"
            ? "A leitura mais próxima de segunda-feira às 7 h, como o agrônomo pede. Semana sem leitura aparece com —."
            : "Tudo o que ficou no diário dos silos: estado, nível, aeração, avisos, cargas, estoque, agenda, equipamento e notas. O diário guarda os últimos 500 registros."}{" "}
        Limites por grão são proposta, a validar com um agrônomo.{!hasLive() && " Dados de exemplo."}
      </p>
    </div>
  );
};

export default ReportsPage;
