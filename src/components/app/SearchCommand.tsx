/**
 * A busca geral: Ctrl+K (⌘K no Mac) ou a lupa da barra de cima. Acha silo, aviso, carga,
 * motorista, contrato, evento e tela; Enter abre.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Search } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fold, GROUP_META, GROUP_ORDER, useSearchIndex, type SearchEntry, type SearchGroup } from "@/lib/search";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  now: number;
  /** o que a pessoa já tinha digitado na barra de cima */
  initialQuery?: string;
}

type Filter = SearchGroup | "tudo";

/** sem busca digitada: só o essencial, para não encher a caixa */
const IDLE_LIMIT = 4;

const SearchCommand = ({ open, onOpenChange, now, initialQuery = "" }: Props) => {
  const navigate = useNavigate();
  const entries = useSearchIndex(now);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("tudo");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setFilter("tudo");
    } else {
      setQuery("");
    }
  }, [open, initialQuery]);

  const groups = useMemo(() => {
    const tokens = fold(query.trim()).split(/\s+/).filter(Boolean);
    const matches = tokens.length ? entries.filter((e) => tokens.every((t) => e.value.includes(t))) : entries;
    const groupsToShow = filter === "tudo" ? GROUP_ORDER : [filter];
    return groupsToShow
      .map((g) => {
        const list = matches.filter((e) => e.group === g);
        const limit = filter !== "tudo" ? 40 : tokens.length ? 12 : IDLE_LIMIT;
        return { group: g, items: list.slice(0, limit) };
      })
      .filter((g) => g.items.length > 0);
  }, [entries, query, filter]);

  /** quantos resultados cada tipo tem para a busca atual (mostra nos filtros) */
  const counts = useMemo(() => {
    const tokens = fold(query.trim()).split(/\s+/).filter(Boolean);
    const matches = tokens.length ? entries.filter((e) => tokens.every((t) => e.value.includes(t))) : entries;
    const c: Partial<Record<SearchGroup, number>> = {};
    matches.forEach((e) => {
      c[e.group] = (c[e.group] ?? 0) + 1;
    });
    return c;
  }, [entries, query]);

  const go = (e: SearchEntry) => {
    onOpenChange(false);
    navigate(e.to);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-xl translate-y-0 overflow-hidden p-0 shadow-lg">
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <Command shouldFilter={false} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]]:px-1.5 [&_[cmdk-group]:not(:first-child)]:border-t [&_[cmdk-group]:not(:first-child)]:border-primary/25 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-1.5 [&_[cmdk-item][data-selected=true]]:bg-primary/10">
          <CommandInput value={query} onValueChange={setQuery} placeholder="Buscar silo, aviso, carga, motorista, evento ou tela…" className="h-11" />
          <div role="group" aria-label="Filtrar por tipo" className="flex gap-1 overflow-x-auto border-b border-primary/25 px-2 py-1.5 [scrollbar-width:none]">
            {(["tudo", ...GROUP_ORDER] as Filter[]).map((f) => {
              const n = f === "tudo" ? entries.length : (counts[f] ?? 0);
              const Icon = f === "tudo" ? Search : GROUP_META[f].icon;
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-card text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                    !active && n === 0 && "opacity-50",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {f === "tudo" ? "Tudo" : GROUP_META[f].label}
                  <span className={cn("rounded-full px-1 text-[10px] tabular-nums", active ? "bg-white/20" : "bg-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
          <CommandList className="max-h-[min(60vh,26rem)]">
            <CommandEmpty>
              <span className="flex flex-col items-center gap-1 text-sm">
                <Search className="h-5 w-5 text-muted-foreground" aria-hidden />
                <b>Nada encontrado</b>
                <span className="text-xs text-muted-foreground">Tente o nome do silo, do motorista ou da tela.</span>
              </span>
            </CommandEmpty>
            {groups.map(({ group, items }) => {
              const meta = GROUP_META[group];
              return (
                <CommandGroup key={group} heading={meta.label}>
                  {items.map((e) => {
                    const Icon = e.icon ?? meta.icon;
                    return (
                      <CommandItem key={e.id} value={e.id} onSelect={() => go(e)} className="gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium leading-tight">{e.title}</span>
                          {e.subtitle && <span className="block truncate text-xs text-muted-foreground">{e.subtitle}</span>}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              );
            })}
          </CommandList>
          <footer className="flex items-center gap-3 border-t-2 border-primary/35 px-3 py-1.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <kbd className="rounded border bg-muted px-1 font-sans">↑</kbd>
              <kbd className="rounded border bg-muted px-1 font-sans">↓</kbd> escolher
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border bg-muted px-1 font-sans">
                <CornerDownLeft className="inline h-3 w-3" aria-label="Enter" />
              </kbd>{" "}
              abrir
            </span>
            <span className="ml-auto hidden sm:inline">
              <kbd className="rounded border bg-muted px-1 font-sans">Ctrl</kbd> + <kbd className="rounded border bg-muted px-1 font-sans">K</kbd> abre daqui de qualquer tela
            </span>
          </footer>
        </Command>
      </DialogContent>
    </Dialog>
  );
};

export default SearchCommand;
