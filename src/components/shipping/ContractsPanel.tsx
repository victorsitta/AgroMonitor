/**
 * a venda, e não o caminhão: cada contrato é um cartão com o saldo que falta entregar, quanto já foi e o prazo.
 * Tem desenho próprio para não se confundir com a lista de cargas ao lado
 */
import { useMemo } from "react";
import { CalendarClock, CheckCircle2, FileText, Handshake, Pencil, Plus } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import MoreMenu from "@/components/app/MoreMenu";
import Panel from "@/components/silo/Panel";
import { GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Contract, Load } from "@/data/farm";
import { contractProgress, type ContractProgress } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { AMBER_TEXT, fmtDayYear, fmtT, plural } from "./shared";

interface Props {
  contracts: Contract[];
  loads: Load[];
  onPlan: (contract: Contract) => void;
  onEdit: (contract: Contract) => void;
  onNew: () => void;
}

/** quantos dias faltam: vira selo só quando pede atenção */
function Deadline({ p }: { p: ContractProgress }) {
  const { daysLeft, unscheduledT, contract } = p;
  const late = daysLeft < 0;
  const soon = !late && daysLeft < 7 && unscheduledT > 0;
  const text = late ? `Venceu há ${plural(-daysLeft, "dia", "dias")}` : daysLeft === 0 ? "Vence hoje" : `Vence em ${plural(daysLeft, "dia", "dias")}`;
  return (
    <span className="flex min-w-0 items-center gap-2 text-xs leading-tight">
      <CalendarClock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">
        {late || soon ? (
          <Chip tone={late ? "red" : "amber"} className="px-1.5">
            {text}
          </Chip>
        ) : (
          <span className="block font-semibold">{text}</span>
        )}
        <span className="block tabular-nums text-muted-foreground">{fmtDayYear(contract.deadline)}</span>
      </span>
    </span>
  );
}

const R = 27;
const LEN = 2 * Math.PI * R;

/** o anel do contrato: cheio é o que foi entregue, claro é o que já tem carga marcada */
function Ring({ pct, scheduledPct }: { pct: number; scheduledPct: number }) {
  const arc = (from: number, size: number) => ({ strokeDasharray: `${(Math.max(0, size) / 100) * LEN} ${LEN}`, strokeDashoffset: -(from / 100) * LEN });
  return (
    <span className="relative grid h-[4.25rem] w-[4.25rem] shrink-0 place-items-center" role="img" aria-label={`${Math.round(pct)}% entregue, ${Math.round(scheduledPct)}% marcado em carga`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" fill="none" strokeWidth={7} aria-hidden>
        <circle cx={32} cy={32} r={R} className="stroke-muted" />
        {scheduledPct > 0 && <circle cx={32} cy={32} r={R} className="stroke-primary/35" style={arc(pct, scheduledPct)} />}
        {pct > 0 && <circle cx={32} cy={32} r={R} className="stroke-primary" style={arc(0, pct)} />}
      </svg>
      <span className="relative text-sm font-bold tabular-nums leading-none">{Math.round(pct)}%</span>
    </span>
  );
}

function Part({ label, tons, dot, strong }: { label: string; tons: number; dot: string; strong?: boolean }) {
  return (
    <span className="min-w-0 px-2 py-1.5 first:pl-3 last:pr-3">
      <span className="flex items-center gap-1 whitespace-nowrap text-[11px] leading-tight text-muted-foreground">
        <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", dot)} /> {label}
      </span>
      <span className={cn("block whitespace-nowrap text-sm font-semibold tabular-nums leading-snug", strong && AMBER_TEXT)}>{fmtT(tons)} t</span>
    </span>
  );
}

function ContractCard({ p, onPlan, onEdit }: { p: ContractProgress; onPlan: () => void; onEdit: () => void }) {
  const { contract, deliveredT, scheduledT, unscheduledT, remainingT, pct } = p;
  const scheduledPct = Math.min(100 - pct, (scheduledT / contract.totalT) * 100);
  const closed = remainingT <= 0;
  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-primary/40 bg-card shadow-sm">
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <GrainChip grain={contract.grain} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold leading-tight">{contract.buyer}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {contract.grain} · {contract.city}
          </p>
        </div>
        <MoreMenu title={contract.buyer} items={[{ label: "Editar contrato", icon: Pencil, onSelect: onEdit }, ...(closed ? [{ label: "Planejar carga", icon: Plus, onSelect: onPlan }] : [])]} />
      </div>
      <div className="flex flex-1 items-center gap-3 px-3 py-2.5">
        <Ring pct={pct} scheduledPct={scheduledPct} />
        <div className="min-w-0">
          {closed ? (
            <Chip tone="green" icon={CheckCircle2} title={`Prazo ${fmtDayYear(contract.deadline)}`}>
              Contrato entregue
            </Chip>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">Falta entregar</p>
              <p className="whitespace-nowrap text-2xl font-bold leading-tight tracking-tight tabular-nums">
                {fmtT(remainingT)} <span className="text-sm font-medium text-muted-foreground">t</span>
              </p>
            </>
          )}
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">de {fmtT(contract.totalT)} t vendidas</p>
        </div>
      </div>
      {!closed && (
        <>
          <div className="grid grid-cols-3 divide-x divide-primary/25 border-t border-primary/25 bg-primary/[0.04]">
            <Part label="Entregue" tons={deliveredT} dot="bg-primary" />
            <Part label="Marcado" tons={scheduledT} dot="bg-primary/35" />
            <Part label="Sem carga" tons={unscheduledT} dot="bg-muted-foreground/30" strong={unscheduledT > 0 && p.daysLeft < 7} />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-primary/25 px-3 py-2">
            <Deadline p={p} />
            <Button size="sm" variant="outline" className={cn("h-8 shrink-0 px-2.5 text-xs", SOFT_HOVER)} onClick={onPlan}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> Planejar carga
            </Button>
          </div>
        </>
      )}
    </li>
  );
}

const ContractsPanel = ({ contracts, loads, onPlan, onEdit, onNew }: Props) => {
  const rows = useMemo(
    () => contracts.map((c) => contractProgress(c, loads)).sort((a, b) => Number(a.remainingT <= 0) - Number(b.remainingT <= 0) || a.daysLeft - b.daysLeft),
    [contracts, loads],
  );
  const pager = usePager(rows, 4, rows.length);
  const open = rows.filter((r) => r.remainingT > 0).length;
  return (
    <Panel icon={Handshake} title="Contratos de venda" side={<span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">{plural(open, "aberto", "abertos")}</span>} className="border-primary/40 xl:self-start" bodyClassName="">
      {rows.length === 0 ? (
        <Empty
          icon={FileText}
          title="Nenhum contrato"
          text="Registre a venda para acompanhar o saldo a carregar."
          action={
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>
              <FileText /> Novo contrato
            </Button>
          }
        />
      ) : (
        <>
          <ul className="grid gap-2 bg-muted/50 p-2 md:grid-cols-2 xl:grid-cols-1">
            {pager.slice.map((p) => (
              <ContractCard key={p.contract.id} p={p} onPlan={() => onPlan(p.contract)} onEdit={() => onEdit(p.contract)} />
            ))}
          </ul>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="contratos" />
        </>
      )}
    </Panel>
  );
};

export default ContractsPanel;
