import { Wheat } from "lucide-react";
import Panel from "@/components/silo/Panel";
import { GrainChip } from "@/components/silo/ui";
import type { SiloItem } from "@/lib/siloStore";
import { stockByGrain } from "@/lib/stockStore";
import { tons } from "./stockUtils";

/** quanto tem de cada grão: o trilho é a capacidade, a parte cheia é o estoque */
const GrainBars = ({ items }: { items: SiloItem[] }) => {
  const rows = stockByGrain(items);
  const widest = Math.max(1, ...rows.map((r) => r.capacityT));
  return (
    <Panel icon={Wheat} title="Por grão" side={<span className="text-xs text-muted-foreground">barra cheia = capacidade dos silos</span>} bodyClassName="px-3 py-1">
      <ul className="divide-y divide-primary/25">
        {rows.map((r) => {
          const full = Math.round((r.tons / r.capacityT) * 100);
          return (
            <li key={r.grain} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-2 gap-y-0.5 py-2 text-sm sm:grid-cols-[1.5rem_6rem_1fr_auto]">
              <GrainChip grain={r.grain} />
              <span className="min-w-0 truncate font-medium">
                {r.grain}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">{r.silos.join(", ")}</span>
              </span>
              <span className="col-span-full flex items-center gap-2 sm:col-span-1">
                <span aria-hidden className="block h-2.5 rounded border border-primary/40 bg-muted" style={{ width: `${(r.capacityT / widest) * 100}%` }}>
                  <span className="block h-full rounded bg-primary/70" style={{ width: `${Math.min(100, (r.tons / r.capacityT) * 100)}%` }} />
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{full}%</span>
              </span>
              <span className="col-start-3 row-start-1 whitespace-nowrap text-right font-semibold tabular-nums sm:col-start-4">
                {tons(r.tons)} <span className="text-xs font-normal text-muted-foreground">de {tons(r.capacityT)} t</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};

export default GrainBars;
