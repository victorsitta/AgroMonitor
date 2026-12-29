/** saldo de cada contrato: o que já foi, o que está marcado e o que ainda falta marcar antes do prazo */
import { CheckCircle2, FileText, Pencil, Plus } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import Panel from "@/components/silo/Panel";
import { GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Contract, Load } from "@/data/farm";
import { contractProgress, type ContractProgress } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { fmtDayYear, fmtT, plural } from "./shared";

interface Props {
  contracts: Contract[];
  loads: Load[];
  onPlan: (contract: Contract) => void;
  onEdit: (contract: Contract) => void;
  onNew: () => void;
}

function Deadline({ p }: { p: ContractProgress }) {
  const { daysLeft, remainingT, unscheduledT, contract } = p;
  const title = `Prazo ${fmtDayYear(contract.deadline)}`;
  if (remainingT <= 0) return <Chip tone="green" icon={CheckCircle2} title={title}>Concluído</Chip>;
  if (daysLeft < 0) return <Chip tone="red" title={title}>Venceu há {plural(-daysLeft, "dia", "dias")}</Chip>;
  if (daysLeft < 7 && unscheduledT > 0) return <Chip tone="amber" title={title}>{daysLeft === 0 ? "Vence hoje" : `Em ${plural(daysLeft, "dia", "dias")}`}</Chip>;
  return <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground" title={title}>{daysLeft === 0 ? "vence hoje" : `em ${plural(daysLeft, "dia", "dias")}`}</span>;
}

function ContractRow({ p, onPlan, onEdit }: { p: ContractProgress; onPlan: () => void; onEdit: () => void }) {
  const { contract, deliveredT, scheduledT, unscheduledT, remainingT, pct } = p;
  const scheduledPct = Math.min(100 - pct, (scheduledT / contract.totalT) * 100);
  return (
    <li className="px-3 py-2">
      <div className="flex items-center gap-2">
        <GrainChip grain={contract.grain} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{contract.buyer}</p>
          <p className="truncate text-xs text-muted-foreground">
            {contract.city} · <span className="tabular-nums">{fmtT(contract.totalT)} t</span> de {contract.grain}
          </p>
        </div>
        <div className="flex items-center gap-1.5 border-l-2 border-primary/35 pl-2">
          {remainingT > 0 && (
            <Button size="sm" variant="outline" className={cn("h-8 px-2 text-xs", SOFT_HOVER)} onClick={onPlan}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> Planejar carga
            </Button>
          )}
          <MoreMenu title={contract.buyer} items={[{ label: "Editar contrato", icon: Pencil, onSelect: onEdit }]} />
        </div>
      </div>
      <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`${Math.round(pct)}% entregue`}>
        <span className="h-full bg-primary" style={{ width: `${pct}%` }} />
        <span className="h-full bg-primary/35" style={{ width: `${scheduledPct}%` }} />
      </div>
      <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
        <span>
          entregue <b className="font-semibold text-foreground">{fmtT(deliveredT)} t</b> · marcado {fmtT(scheduledT)} t ·{" "}
          {unscheduledT > 0 ? <span className={cn(p.daysLeft < 7 && "font-semibold text-[#6b4a00]")}>falta marcar {fmtT(unscheduledT)} t</span> : remainingT > 0 ? "tudo marcado" : "contrato fechado"}
        </span>
        <Deadline p={p} />
      </p>
    </li>
  );
}

const ContractsPanel = ({ contracts, loads, onPlan, onEdit, onNew }: Props) => {
  const rows = contracts.map((c) => contractProgress(c, loads)).sort((a, b) => Number(a.remainingT <= 0) - Number(b.remainingT <= 0) || a.daysLeft - b.daysLeft);
  const open = rows.filter((r) => r.remainingT > 0).length;
  return (
    <Panel icon={FileText} title="Contratos: saldo a carregar" side={<span className="text-xs text-muted-foreground">{plural(open, "aberto", "abertos")}</span>} className="border-primary/40" bodyClassName="">
      {rows.length === 0 ? (
        <Empty icon={FileText} title="Nenhum contrato" text="Registre a venda para acompanhar o saldo." action={<Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>Novo contrato</Button>} />
      ) : (
        <ul className="divide-y divide-primary/25">
          {rows.map((p) => (
            <ContractRow key={p.contract.id} p={p} onPlan={() => onPlan(p.contract)} onEdit={() => onEdit(p.contract)} />
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default ContractsPanel;
