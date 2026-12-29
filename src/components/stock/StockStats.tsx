import { ArrowDownToLine, ArrowUpFromLine, PackageOpen, Scale, Warehouse } from "lucide-react";
import Stat from "@/components/app/Stat";
import { LEVEL_COLOR } from "@/components/silo/ui";
import type { SiloStock } from "@/lib/stockStore";
import { pct, SHRINK_WARN_PCT, tons } from "./stockUtils";

/** os cinco números do estoque, somando todos os silos */
const StockStats = ({ rows }: { rows: SiloStock[] }) => {
  const stored = rows.reduce((s, r) => s + r.tons, 0);
  const capacity = rows.reduce((s, r) => s + r.item.silo.capacityT, 0);
  const free = Math.max(0, capacity - stored);
  const inT = rows.reduce((s, r) => s + r.inT, 0);
  const outT = rows.reduce((s, r) => s + r.outT, 0);
  const expected = rows.reduce((s, r) => s + r.expectedT, 0);
  const shrink = rows.reduce((s, r) => s + r.shrinkT, 0);
  const shrinkPct = expected > 0 ? (shrink / expected) * 100 : 0;
  const full = capacity ? Math.round((stored / capacity) * 100) : 0;
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
      <Stat icon={Warehouse} label="Armazenado" value={tons(stored)} unit="t" hint={`${full}% da capacidade`} />
      <Stat icon={PackageOpen} label="Espaço livre" value={tons(free)} unit="t" hint={`de ${tons(capacity)} t no total`} />
      <Stat icon={ArrowDownToLine} label="Entradas na safra" value={tons(inT)} unit="t" hint="colheita que entrou nos silos" />
      <Stat icon={ArrowUpFromLine} label="Saídas na safra" value={tons(outT)} unit="t" hint="cargas que saíram" />
      <Stat
        icon={Scale}
        label="Quebra estimada"
        value={tons(shrink)}
        unit="t"
        hint={`${pct(shrinkPct)} do que entrou${shrinkPct > SHRINK_WARN_PCT ? " · acima do comum" : ""}`}
        color={shrinkPct > SHRINK_WARN_PCT ? LEVEL_COLOR.atencao : undefined}
        className="max-md:col-span-2"
      />
    </div>
  );
};

export default StockStats;
