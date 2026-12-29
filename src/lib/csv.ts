/** baixa uma planilha CSV que o Excel em português abre direto (ponto e vírgula, BOM) */
export function downloadCsv(name: string, header: string[], rows: (string | number | undefined)[][]) {
  const cell = (v: string | number | undefined) => {
    if (v === undefined) return "";
    const text = typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v;
    return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const text = [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name.endsWith(".csv") ? name : `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
