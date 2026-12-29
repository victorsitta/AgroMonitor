/**
 * O relatório mensal em PDF de verdade (jspdf + autotable): cabeçalho com a fazenda e o período,
 * resumo do mês, tabela por silo, registro semanal e o aviso de dados de exemplo.
 * Fonte padrão do jspdf; cores sóbrias, o verde do tema só nas linhas de cabeçalho.
 */
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { fmtDateTime, fmtDay, dayKey } from "@/lib/dates";
import type { SiloMonthRow } from "./MonthBySilo";
import type { MonthTotals } from "./MonthSummary";
import { hours, temp, tons } from "./reportUtils";
import type { WeekRow } from "./WeeklyLog";

const GREEN: [number, number, number] = [22, 128, 58];
const INK: [number, number, number] = [30, 30, 30];
const MUTED: [number, number, number] = [110, 110, 110];
const RULE: [number, number, number] = [200, 210, 200];
/** zebra discreta das tabelas */
const STRIPE: [number, number, number] = [245, 248, 245];

export interface MonthlyPdfInput {
  farm: { name: string; city: string; state: string };
  /** AAAA-MM */
  month: string;
  /** "dezembro de 2026" */
  monthLabel: string;
  totals: MonthTotals;
  rows: SiloMonthRow[];
  /** nome dos silos na ordem das colunas do registro semanal */
  weekSilos: string[];
  weekRows: WeekRow[];
  now: number;
  /** dados de exemplo: imprime o rodapé que pede validação com agrônomo */
  example: boolean;
}

/** jspdf não traz subscrito: "CO₂" e afins viram texto simples */
const plain = (s: string) => s.replace("₂", "2").replace("°C", "°C");

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "fazenda";

export const monthlyPdfName = (farm: string, month: string) => `relatorio-${slug(farm)}-${month}.pdf`;

/** monta o documento; separado do download para os testes */
export function buildMonthlyPdf(input: MonthlyPdfInput) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  let y = 16;

  // cabeçalho: fazenda e período
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...INK);
  doc.text(input.farm.name, M, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  const where = [input.farm.city, input.farm.state].filter(Boolean).join(", ");
  doc.text(`${where ? `${where} · ` : ""}Relatório mensal · ${input.monthLabel}`, M, y + 6);
  doc.text(`Gerado em ${fmtDateTime(input.now)} · AgroMonitor`, W - M, y, { align: "right" });
  y += 10;
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.8);
  doc.line(M, y, W - M, y);
  y += 7;

  // resumo do mês: sete números em duas linhas, a máxima primeiro
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...INK);
  doc.text("Resumo do mês", M, y);
  y += 2;
  const t = input.totals;
  const maxText = t.maxTemp === undefined ? "sem dado" : `${temp(t.maxTemp)} °C · ${t.hottestName}${t.hot ? " (acima do limite de atenção)" : ""}`;
  const summary: [string, string][] = [
    ["Máxima do mês", maxText],
    ["Silos monitorados", String(t.silos)],
    ["Avisos no mês", String(t.alerts)],
    ["Aeração", `${hours(t.aerationH)} h`],
    ["Entradas", `${tons(t.inT)} t`],
    ["Saídas", `${tons(t.outT)} t`],
    ["Cargas entregues", String(t.delivered)],
  ];
  const cell = ([k, v]: [string, string]) => `${v}\n${k}`;
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.8, textColor: INK, lineColor: RULE, lineWidth: 0.2 },
    body: [
      [{ content: cell(summary[0]), colSpan: 2, styles: { fontStyle: "bold" } }, cell(summary[1]), cell(summary[2])],
      [cell(summary[3]), cell(summary[4]), cell(summary[5]), cell(summary[6])],
    ],
  });
  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;
  y += 8;

  // por silo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Por silo", M, y);
  y += 2;
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: "grid",
    headStyles: { fillColor: GREEN, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: RULE, lineWidth: 0.2 },
    alternateRowStyles: { fillColor: STRIPE },
    columnStyles: { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" } },
    head: [["Silo", "Grão", "Armazenado (t)", "Média (°C)", "Máxima (°C)", "Avisos", "Aeração (h)", "Saídas (t)"]],
    body: input.rows.map((r) => [r.name, r.grain, tons(r.storedT), r.avg === undefined ? "sem dado" : temp(r.avg), r.max === undefined ? "sem dado" : temp(r.max), String(r.alerts), hours(r.aerationH), tons(r.outT)]),
    didParseCell: (d) => {
      // máxima acima do limite de atenção fica em negrito, sem cor: a palavra está na coluna
      if (d.section === "body" && d.column.index === 4 && input.rows[d.row.index]?.hot) d.cell.styles.fontStyle = "bold";
    },
  });
  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
  y += 8;

  // registro semanal
  if (y > 230) {
    doc.addPage();
    y = 16;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Registro semanal · segunda-feira às 7 h · máxima do grão (°C)", M, y);
  y += 2;
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: "grid",
    headStyles: { fillColor: GREEN, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 1.4, textColor: INK, lineColor: RULE, lineWidth: 0.2, halign: "right" },
    alternateRowStyles: { fillColor: STRIPE },
    columnStyles: { 0: { halign: "left" } },
    head: [["Semana", ...input.weekSilos.map(plain)]],
    body: input.weekRows.map((r) => [fmtDay(dayKey(r.at)), ...r.values.map((v) => (v === undefined ? "—" : temp(v)))]),
  });

  // rodapé em todas as páginas
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(M, h - 12, W - M, h - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(input.example ? "Dados de exemplo, a validar com agrônomo. Limites por grão são proposta." : "Limites por grão a validar com agrônomo.", M, h - 7);
    doc.text(`${p} / ${pages}`, W - M, h - 7, { align: "right" });
  }
  return doc;
}

export function downloadMonthlyPdf(input: MonthlyPdfInput) {
  buildMonthlyPdf(input).save(monthlyPdfName(input.farm.name, input.month));
}
