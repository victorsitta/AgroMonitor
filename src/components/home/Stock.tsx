import { Link } from "react-router-dom";
import { ArrowUpRight, Boxes } from "lucide-react";
import Panel from "@/components/silo/Panel";
import { GrainChip } from "@/components/silo/ui";
import type { SiloItem } from "@/lib/siloStore";
import { stockByGrain } from "@/lib/stockStore";

const tons = (n: number) => n.toLocaleString("pt-BR");

/** quanto tem de cada grão e quanto ainda cabe */
const Stock = ({ items }: { items: SiloItem[] }) => {
  const rows = stockByGrain(items);
  const filled = rows.reduce((s, r) => s + r.tons, 0);
  const capacity = rows.reduce((s, r) => s + r.capacityT, 0);
  const widest = Math.max(...rows.map((r) => r.capacityT));
  return (
    <Panel
      icon={Boxes}
      title="Estoque"
      side={
        <Link to="/dashboard/stock" className="flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline">
          Ver estoque <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      }
      bodyClassName="px-3 py-1"
    >
      <p className="flex items-baseline gap-1 border-b border-primary/40 py-1 text-xs text-muted-foreground">
        <b className="text-base text-foreground tabular-nums">{tons(filled)} t</b> de {tons(capacity)} t · {Math.round((filled / capacity) * 100)} % cheio
      </p>
      <ul className="divide-y divide-primary/25">
        {rows.map((r) => (
          <li key={r.grain} className="grid grid-cols-[1.5rem_3.5rem_1fr_3.5rem] items-center gap-2 py-1.5 text-sm" title={`${r.grain}: ${tons(r.tons)} de ${tons(r.capacityT)} t em ${r.silos.join(", ")}`}>
            <GrainChip grain={r.grain} className="h-5 w-5 text-[9px]" />
            {r.grain}
            {/* o trilho é a capacidade; a parte cheia é o que tem */}
            <span aria-hidden className="block h-2 rounded bg-muted" style={{ width: `${(r.capacityT / widest) * 100}%` }}>
              <span className="block h-full rounded bg-primary/70" style={{ width: `${(r.tons / r.capacityT) * 100}%` }} />
            </span>
            <span className="whitespace-nowrap text-right font-semibold tabular-nums">{tons(r.tons)} <span className="text-xs font-medium text-muted-foreground">t</span></span>
          </li>
        ))}
      </ul>
    </Panel>
  );
};

export default Stock;
