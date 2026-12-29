/** "quem leva mais": ranking dos motoristas para um dia, com quem não pode e por quê */
import { AlertTriangle, Check } from "lucide-react";
import Chip from "@/components/app/Chip";
import type { DriverSuggestion } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { cnhText, fmtT, vehicleLabel } from "./shared";

interface Props {
  suggestions: DriverSuggestion[];
  value?: string;
  onChange: (driverId?: string) => void;
  /** toneladas pedidas: marca quem não leva tudo numa viagem */
  tons?: number;
}

const DriverSuggestions = ({ suggestions, value, onChange, tons }: Props) => (
  <ul role="radiogroup" aria-label="Motorista" className="divide-y divide-primary/25 overflow-hidden rounded-md border border-primary/40">
    {suggestions.map((s, i) => {
      const on = s.driver.id === value;
      const soonCnh = s.available && s.cnhDaysLeft >= 0 && s.cnhDaysLeft < 30;
      const tooSmall = s.available && tons !== undefined && tons > s.driver.vehicle.capacityT;
      return (
        <li key={s.driver.id}>
          <button
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!s.available}
            onClick={() => onChange(on ? undefined : s.driver.id)}
            className={cn(
              "flex w-full items-center gap-2.5 px-2.5 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              s.available ? "hover:bg-primary/[0.04]" : "cursor-not-allowed opacity-50",
              on && "bg-primary/[0.08]",
            )}
          >
            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums", on ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{on ? <Check className="h-3 w-3" aria-hidden /> : i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <span className="truncate">{s.driver.name}</span>
                {s.loadsThatDay.length > 0 && s.available && <Chip tone="slate">{s.loadsThatDay.length} nesse dia</Chip>}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {vehicleLabel(s.driver)} · {s.driver.vehicle.capacityT} t · {s.reason}
              </span>
              {soonCnh && (
                <span className="flex items-center gap-1 text-xs font-medium text-[#6b4a00]">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden /> CNH {cnhText(s.cnhDaysLeft)}
                </span>
              )}
              {tooSmall && (
                <span className="flex items-center gap-1 text-xs font-medium text-[#6b4a00]">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden /> {fmtT(tons)} t não cabem numa viagem
                </span>
              )}
            </span>
            <span className="shrink-0 text-right">
              <span className={cn("block text-sm font-semibold tabular-nums", !s.available && "text-muted-foreground")}>{s.available ? `${fmtT(s.tonsPossible)} t` : "—"}</span>
              <span className="block text-[11px] text-muted-foreground">{s.available ? "no dia" : "não pode"}</span>
            </span>
          </button>
        </li>
      );
    })}
    {suggestions.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">Nenhum motorista cadastrado.</li>}
  </ul>
);

export default DriverSuggestions;
