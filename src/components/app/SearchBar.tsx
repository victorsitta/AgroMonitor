/**
 * A busca da barra de cima: digitar já pesquisa ali mesmo, com os resultados e os filtros por tipo
 * numa caixa embaixo do campo. O Ctrl+K abre a janela de atalho (SearchCommand), que é outra coisa.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Search, X } from "lucide-react";
import { fold, GROUP_META, GROUP_ORDER, useSearchIndex, type SearchEntry, type SearchGroup } from "@/lib/search";
import { cn } from "@/lib/utils";

type Filter = SearchGroup | "tudo";

interface Props {
  now: number;
  className?: string;
}

const LIMIT_ALL = 5;
const LIMIT_ONE = 30;

const SearchBar = ({ now, className }: Props) => {
  const navigate = useNavigate();
  const entries = useSearchIndex(now);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("tudo");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = "busca-resultados";

  const tokens = useMemo(() => fold(query.trim()).split(/\s+/).filter(Boolean), [query]);
  const matches = useMemo(() => (tokens.length ? entries.filter((e) => tokens.every((t) => e.value.includes(t))) : entries), [entries, tokens]);

  const counts = useMemo(() => {
    const c: Partial<Record<SearchGroup, number>> = {};
    matches.forEach((e) => {
      c[e.group] = (c[e.group] ?? 0) + 1;
    });
    return c;
  }, [matches]);

  const groups = useMemo(() => {
    const show = filter === "tudo" ? GROUP_ORDER : [filter];
    return show
      .map((g) => ({ group: g, items: matches.filter((e) => e.group === g).slice(0, filter === "tudo" ? LIMIT_ALL : LIMIT_ONE) }))
      .filter((g) => g.items.length > 0);
  }, [matches, filter]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => setActive(0), [query, filter]);

  // clicar fora fecha
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const go = (e: SearchEntry) => {
    setOpen(false);
    setQuery("");
    input.current?.blur();
    navigate(e.to);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") return; // o atalho é da janela
    if (e.key === "Escape") {
      if (query) setQuery("");
      else input.current?.blur();
      setOpen(false);
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) go(flat[active]);
    } else if (e.key === "Tab" && open && flat.length) {
      // Tab passeia pelos filtros sem sair do campo
      e.preventDefault();
      const all: Filter[] = ["tudo", ...GROUP_ORDER];
      const i = all.indexOf(filter);
      setFilter(all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length]);
    }
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      <label className="relative flex h-8 items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Buscar silo, aviso, carga, motorista, evento ou tela…"
          aria-label="Buscar"
          className="h-8 w-full rounded-md border border-input bg-muted/40 pl-8 pr-16 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:bg-primary/10 focus:bg-card focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
            aria-label="Limpar busca"
            className="absolute right-2 grid h-5 w-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2 rounded border bg-card px-1 font-sans text-[10px] text-muted-foreground">Ctrl K</kbd>
        )}
      </label>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border border-primary/40 bg-card shadow-xl">
          <div role="group" aria-label="Filtrar por tipo" className="flex gap-1 overflow-x-auto border-b-2 border-primary/35 px-2 py-1.5 [scrollbar-width:none]">
            {(["tudo", ...GROUP_ORDER] as Filter[]).map((f) => {
              const n = f === "tudo" ? matches.length : (counts[f] ?? 0);
              const Icon = f === "tudo" ? Search : GROUP_META[f].icon;
              const on = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  tabIndex={-1}
                  aria-pressed={on}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[11px] font-medium transition-colors",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-card text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                    !on && n === 0 && "opacity-50",
                  )}
                >
                  <Icon className="h-3 w-3" aria-hidden />
                  {f === "tudo" ? "Tudo" : GROUP_META[f].label}
                  <span className={cn("rounded-full px-1 text-[10px] tabular-nums", on ? "bg-white/20" : "bg-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
          <ul id={listId} role="listbox" className="max-h-[min(60vh,24rem)] overflow-y-auto py-1">
            {flat.length === 0 && (
              <li className="px-3 py-4 text-center text-sm">
                <b className="block">Nada encontrado</b>
                <span className="text-xs text-muted-foreground">Tente o nome do silo, do motorista ou da tela.</span>
              </li>
            )}
            {groups.map(({ group, items }) => {
              const meta = GROUP_META[group];
              return (
                <li key={group} className="[&:not(:first-child)]:border-t [&:not(:first-child)]:border-primary/25">
                  <p className="px-3 pb-0.5 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{meta.label}</p>
                  <ul>
                    {items.map((e) => {
                      const i = flat.indexOf(e);
                      const Icon = e.icon ?? meta.icon;
                      return (
                        <li
                          key={e.id}
                          role="option"
                          aria-selected={i === active}
                          onMouseEnter={() => setActive(i)}
                          onMouseDown={(ev) => ev.preventDefault()}
                          onClick={() => go(e)}
                          className={cn("flex cursor-pointer items-center gap-2.5 px-3 py-1.5", i === active && "bg-primary/10")}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium leading-tight">{e.title}</span>
                            {e.subtitle && <span className="block truncate text-xs text-muted-foreground">{e.subtitle}</span>}
                          </span>
                          {i === active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="Enter abre" />}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
          <footer className="flex items-center gap-3 border-t-2 border-primary/35 px-3 py-1 text-[11px] text-muted-foreground">
            <span><kbd className="rounded border bg-muted px-1 font-sans">↑↓</kbd> escolher</span>
            <span><kbd className="rounded border bg-muted px-1 font-sans">Enter</kbd> abrir</span>
            <span><kbd className="rounded border bg-muted px-1 font-sans">Tab</kbd> trocar filtro</span>
            <span className="ml-auto"><kbd className="rounded border bg-muted px-1 font-sans">Ctrl K</kbd> janela de atalho</span>
          </footer>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
