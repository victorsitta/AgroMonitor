/**
 * "Quem leva mais": ranking dos motoristas para um dia. Quem está livre vem primeiro, com a posição,
 * o motivo em uma linha e as toneladas que ainda consegue levar; quem não pode fica embaixo, apagado.
 */
import { AlertTriangle, Check, UserRoundX } from "lucide-react";
import type { DriverSuggestion } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { AMBER_TEXT, cnhText, fmtT, vehicleLabel } from "./shared";

interface Props {
  suggestions: DriverSuggestion[];
  value?: string;
  onChange: (driverId?: string) => void;
  /** toneladas pedidas: marca quem não leva tudo numa viagem */
  tons?: number;
  className?: string;
}

const DriverSuggestions = ({ suggestions, value, onChange, tons, className }: Props) => {
  const free = suggestions.filter((s) => s.available);
  const busy = suggestions.filter((s) => !s.available);

  const row = (s: DriverSuggestion, i: number) => {
    const on = s.driver.id === value;
    const soonCnh = s.available && s.cnhDaysLeft >= 0 && s.cnhDaysLeft < 30;
    const tooSmall = s.available && tons !== undefined && tons > s.driver.vehicle.capacityT;
    const warning = soonCnh ? `CNH ${cnhText(s.cnhDaysLeft)}` : tooSmall ? `${fmtT(tons)} t não cabem numa viagem` : undefined;
    return (
      <li key={s.driver.id}>
        <button
          type="button"
          role="radio"
          aria-checked={on}
          disabled={!s.available}
          onClick={() => onChange(on ? undefined : s.driver.id)}
          className={cn(
            "relative flex w-full items-center gap-2.5 py-2 pl-3 pr-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            s.available ? "cursor-pointer hover:bg-primary/[0.04]" : "cursor-not-allowed opacity-60",
            on && "bg-primary/[0.06]",
          )}
        >
          {on && <span aria-hidden className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-primary" />}
          <span
            className={cn(
              "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums",
              on ? "bg-primary text-primary-foreground" : s.available && i === 0 ? "bg-[#0aac23]/15 text-[#0a6b1a] dark:text-[#5fd97a]" : "bg-muted text-muted-foreground",
            )}
          >
            {on ? <Check className="h-3.5 w-3.5" aria-hidden /> : s.available ? i + 1 : <UserRoundX className="h-3.5 w-3.5" aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-sm", s.available ? "font-semibold" : "font-medium")}>{s.driver.name}</span>
            <span className="block truncate text-xs text-muted-foreground" title={s.reason}>
              {s.available ? s.reason : `${vehicleLabel(s.driver)} · ${s.reason}`}
            </span>
            {warning && (
              <span className={cn("flex items-center gap-1 text-xs font-medium", AMBER_TEXT)}>
                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden /> {warning}
              </span>
            )}
          </span>
          <span className="shrink-0 text-right">
            {s.available ? (
              <>
                <span className="block whitespace-nowrap text-sm font-semibold tabular-nums">
                  {fmtT(s.tonsPossible)} <span className="text-xs font-normal text-muted-foreground">t</span>
                </span>
                <span className="block text-[11px] leading-tight text-muted-foreground">{s.loadsThatDay.length ? `${s.loadsThatDay.length} já marcada${s.loadsThatDay.length > 1 ? "s" : ""}` : "no dia"}</span>
              </>
            ) : (
              <span className="block text-xs text-muted-foreground">não pode</span>
            )}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div role="radiogroup" aria-label="Motorista" className={cn("overflow-hidden rounded-md border border-primary/40 bg-card", className)}>
      {suggestions.length === 0 ? (
        <p className="px-3 py-3 text-sm text-muted-foreground">Nenhum motorista cadastrado.</p>
      ) : (
        <>
          <ul className="divide-y divide-primary/25">{free.map(row)}</ul>
          {free.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">Ninguém livre nesse dia.</p>}
          {busy.length > 0 && (
            <>
              <p className="border-t-2 border-primary/35 bg-muted/40 px-3 py-1 text-[11px] font-semibold text-muted-foreground">Não podem nesse dia</p>
              <ul className="divide-y divide-primary/25 border-t border-primary/25">{busy.map(row)}</ul>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default DriverSuggestions;
