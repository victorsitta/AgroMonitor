/**
 * Paginação das tabelas e listas: "1 2 3 4" com setinhas, igual em toda a plataforma.
 * `usePager` corta a lista; `<Pager>` desenha o rodapé. Até `pageSize` itens não aparece nada.
 */
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function usePager<T>(items: T[], pageSize = 10, resetKey?: unknown) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  // filtro mudou ou a lista encolheu: volta para a primeira página
  useEffect(() => setPage(1), [resetKey]);
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  const slice = useMemo(() => items.slice((page - 1) * pageSize, page * pageSize), [items, page, pageSize]);
  return { page, pages, setPage, slice, total: items.length, pageSize, from: items.length ? (page - 1) * pageSize + 1 : 0, to: Math.min(page * pageSize, items.length) };
}

interface Props {
  page: number;
  pages: number;
  onPage: (page: number) => void;
  /** "12 cargas" etc.: aparece à esquerda com o intervalo mostrado */
  total?: number;
  from?: number;
  to?: number;
  label?: string;
  className?: string;
}

/** quais números mostrar: sempre primeira, última e a vizinhança da atual */
function range(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set<number>([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => set.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => set.add(n));
  const list = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

const btn = "grid h-7 min-w-7 place-items-center rounded-md border px-1.5 text-xs font-medium tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40";

const Pager = ({ page, pages, onPage, total, from, to, label, className }: Props) => {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Páginas" className={cn("flex flex-wrap items-center justify-between gap-2 border-t-2 border-primary/35 px-3 py-1.5", className)}>
      <p className="text-xs text-muted-foreground tabular-nums">
        {total !== undefined && from !== undefined && to !== undefined ? (
          <>
            <b className="font-semibold text-foreground">{from}–{to}</b> de {total.toLocaleString("pt-BR")}
            {label && ` ${label}`}
          </>
        ) : (
          `Página ${page} de ${pages}`
        )}
      </p>
      <ul className="flex items-center gap-1">
        <li>
          <button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPage(page - 1)} className={cn(btn, "border-primary/30 bg-card text-muted-foreground hover:bg-primary/10 hover:text-foreground")}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
        </li>
        {range(page, pages).map((n, i) =>
          n === "…" ? (
            <li key={`e${i}`} className="px-1 text-xs text-muted-foreground" aria-hidden>
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                aria-label={`Página ${n}`}
                aria-current={n === page ? "page" : undefined}
                onClick={() => onPage(n)}
                className={cn(btn, n === page ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-card text-muted-foreground hover:bg-primary/10 hover:text-foreground")}
              >
                {n}
              </button>
            </li>
          ),
        )}
        <li>
          <button type="button" aria-label="Próxima página" disabled={page >= pages} onClick={() => onPage(page + 1)} className={cn(btn, "border-primary/30 bg-card text-muted-foreground hover:bg-primary/10 hover:text-foreground")}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Pager;
