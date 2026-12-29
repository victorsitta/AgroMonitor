/**
 * Relatórios: o resumo do mês (números, por silo e a máxima semanal) e o registro
 * semanal de segunda-feira às 7 h. É o que o produtor imprime para o agrônomo.
 */
import { useMemo, useState } from "react";
import { CalendarRange, Copy, Download, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import ViewSwitch from "@/components/app/ViewSwitch";
import MonthBySilo, { type SiloMonthRow } from "@/components/reports/MonthBySilo";
import MonthSummary, { type MonthTotals } from "@/components/reports/MonthSummary";
import PrintHeader from "@/components/reports/PrintHeader";
import { aerationHours, alertCount, hours, inRange, lastMonths, mondaysAt7, monthRange, monthShort, siloMaxAt, siloTemps, temp, tons } from "@/components/reports/reportUtils";
import WeeklyLog, { type WeekRow } from "@/components/reports/WeeklyLog";
import WeeklyMaxChart from "@/components/reports/WeeklyMaxChart";
import { BarDivider, BarSpacer, FilterBar, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { seedPastAlerts } from "@/data/farm";
import { downloadCsv } from "@/lib/csv";
import { dayKey, fmtDay, fmtMonth, parseDay } from "@/lib/dates";
import { useJournal } from "@/lib/journal";
import { useLogistics } from "@/lib/logisticsStore";
import { useSettings } from "@/lib/settingsStore";
import { limitsFor, tonsAt, useSiloItems } from "@/lib/siloStore";
import { SILO_OPTIONS, useStock } from "@/lib/stockStore";
import { usePageTitle } from "@/lib/usePageTitle";

type Mode = "mensal" | "semanal";
const MODE_LABEL: Record<Mode, string> = { mensal: "Mensal", semanal: "Semanal" };

const ReportsPage = () => {
  usePageTitle("Relatórios");
  const [now] = useState(() => Date.now());
  const [past] = useState(seedPastAlerts);
  const { farm } = useSettings();
  const allItems = useSiloItems(now);
  const { movements } = useStock();
  const { loads } = useLogistics();
  const journal = useJournal();

  const months = useMemo(() => lastMonths(now), [now]);
  const [month, setMonth] = useState(months[months.length - 1]);
  const [siloId, setSiloId] = useState("todos");
  const [mode, setMode] = useState<Mode>("mensal");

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
          alerts: alertCount(journal, past, range, item.silo.id),
          aerationH: aerationHours(now, item.silo, range),
          outT: movements.filter((m) => m.siloId === item.silo.id && m.type === "saida" && inRange(m.at, range)).reduce((s, m) => s + m.tons, 0),
          hot: temps !== undefined && temps.max > limitsFor(item.silo.grain).attention,
        };
      }),
    [picked, now, range, journal, past, movements],
  );
  const totals: MonthTotals = {
    silos: picked.filter((i) => i.evaluation.measuring).length,
    alerts: rows.reduce((s, r) => s + r.alerts, 0),
    aerationH: rows.reduce((s, r) => s + r.aerationH, 0),
    inT: movements.filter((m) => m.type === "entrada" && inRange(m.at, range) && (siloId === "todos" || m.siloId === siloId)).reduce((s, m) => s + m.tons, 0),
    outT: rows.reduce((s, r) => s + r.outT, 0),
    delivered: loads.filter((l) => l.status === "entregue" && inRange(parseDay(l.day).getTime(), range) && (siloId === "todos" || l.siloId === siloId)).length,
  };
  // no "Todos", o gráfico mostra o silo mais quente agora
  const chartItem = siloId === "todos" ? [...picked].sort((a, b) => (b.evaluation.hottest?.value ?? -1) - (a.evaluation.hottest?.value ?? -1))[0] : picked[0];

  // ---- semanal ----
  const mondays = useMemo(() => mondaysAt7(now), [now]);
  const weekRows = useMemo((): WeekRow[] => mondays.map((at) => ({ at, values: picked.map((i) => siloMaxAt(now, i, at)) })), [mondays, picked, now]);

  const period = mode === "mensal" ? fmtMonth(month) : `${fmtDay(dayKey(mondays[0]))} a ${fmtDay(dayKey(mondays[mondays.length - 1]))}, segundas às 7 h`;

  const download = () => {
    if (mode === "mensal") {
      downloadCsv(
        `relatorio-${month}`,
        ["Silo", "Grão", "Armazenado (t)", "Média (°C)", "Máxima (°C)", "Avisos", "Aeração (h)", "Saídas (t)"],
        rows.map((r) => [r.name, r.grain, r.storedT, r.avg === undefined ? "sem dado" : Math.round(r.avg * 10) / 10, r.max === undefined ? "sem dado" : r.max, r.alerts, Math.round(r.aerationH * 10) / 10, r.outT]),
      );
    } else {
      downloadCsv(
        `registro-semanal-${dayKey(now)}`,
        ["Segunda-feira 7 h", ...picked.map((i) => `${i.silo.name} (°C)`)],
        weekRows.map((r) => [fmtDay(dayKey(r.at)), ...r.values.map((v) => v ?? "—")]),
      );
    }
  };

  const copySummary = async () => {
    const lines =
      mode === "mensal"
        ? [
            `${farm.name} · ${fmtMonth(month)}`,
            `${totals.silos} silos monitorados · ${totals.alerts} avisos · ${hours(totals.aerationH)} h de aeração`,
            `Entradas ${tons(totals.inT)} t · Saídas ${tons(totals.outT)} t · ${totals.delivered} cargas entregues`,
            ...rows.map((r) => `${r.name} (${r.grain}): ${tons(r.storedT)} t, máx. ${r.max === undefined ? "sem dado" : `${temp(r.max)} °C`}, ${r.alerts} avisos, ${hours(r.aerationH)} h de aeração`),
          ]
        : [`${farm.name} · registro semanal (segunda-feira às 7 h), máxima em °C`, `Semana; ${picked.map((i) => i.silo.name).join("; ")}`, ...weekRows.map((r) => `${fmtDay(dayKey(r.at))}; ${r.values.map((v) => (v === undefined ? "—" : temp(v))).join("; ")}`)];
    try {
      await navigator.clipboard.writeText([...lines, "(dados de exemplo)"].join("\n"));
      toast.success("Resumo copiado", { description: "Cole na conversa com o agrônomo." });
    } catch {
      toast.error("O navegador não deixou copiar.");
    }
  };

  return (
    <div className="space-y-3 print:space-y-2 print:text-[11px]">
      <PageHeader
        title="Relatórios"
        description={`${farm.name} · ${period}`}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden /> Imprimir
            </Button>
            <Button variant="outline" size="sm" className={`h-8 ${SOFT_HOVER}`} onClick={download}>
              <Download className="h-4 w-4" aria-hidden /> Baixar planilha
            </Button>
            <MoreMenu items={[{ label: "Copiar resumo", icon: Copy, onSelect: copySummary }]} />
          </>
        }
      />

      <PrintHeader farm={farm.name} city={`${farm.city}, ${farm.state}`} period={period} now={now} />

      <FilterBar>
        {mode === "mensal" && (
          <>
            <Segmented<string> label="Mês" value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: monthShort(m) }))} />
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
        <BarSpacer />
        <ViewSwitch<Mode>
          label="Tipo de relatório"
          value={mode}
          onChange={setMode}
          options={[
            { value: "mensal", label: MODE_LABEL.mensal, icon: FileText },
            { value: "semanal", label: MODE_LABEL.semanal, icon: CalendarRange },
          ]}
        />
      </FilterBar>

      {mode === "mensal" ? (
        <>
          <MonthSummary totals={totals} title={`Resumo do mês · ${fmtMonth(month)}`} />
          <MonthBySilo rows={rows} />
          {chartItem && <WeeklyMaxChart item={chartItem} now={now} pickedAll={siloId === "todos"} />}
        </>
      ) : (
        <WeeklyLog items={picked} rows={weekRows} />
      )}

      <p className="text-xs text-muted-foreground">
        {mode === "mensal"
          ? "Média e máxima dos sensores dentro do grão, uma amostra por dia. O histórico de exemplo guarda 90 dias: antes disso aparece \"sem dado\"."
          : "A leitura mais próxima de segunda-feira às 7 h, como o agrônomo pede. Semana sem leitura aparece com —."}{" "}
        Limites por grão a validar com um agrônomo.
      </p>
    </div>
  );
};

export default ReportsPage;
