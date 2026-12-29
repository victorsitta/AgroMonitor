/** o ticket da balança fecha a carga: o líquido é o que sai do estoque */
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { Input } from "@/components/ui/input";
import type { Contract, Load } from "@/data/farm";
import { netTons } from "@/data/farm";
import { safeMoisture } from "@/data/grains";
import { findSilo, siloName } from "@/data/siloData";
import { setLoadStatus } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import FormDialog from "./FormDialog";
import { AMBER_TEXT, fmtT } from "./shared";

interface Props {
  load?: Load;
  contracts: Contract[];
  onClose: () => void;
}

const blank = { number: "", grossKg: "", tareKg: "", moisture: "", impurity: "" };

const TicketDialog = ({ load, contracts, onClose }: Props) => {
  const [draft, setDraft] = useState(blank);
  useEffect(() => {
    if (load) setDraft(blank);
  }, [load]);

  const num = (s: string) => Number(s.replace(",", "."));
  const grossKg = num(draft.grossKg);
  const tareKg = num(draft.tareKg);
  const moisture = num(draft.moisture);
  const impurity = num(draft.impurity);
  const net = grossKg > tareKg && tareKg >= 0 ? netTons({ number: draft.number, grossKg, tareKg, moisture, impurity }) : 0;
  const valid = draft.number.trim().length > 0 && net > 0 && draft.moisture !== "" && draft.impurity !== "";
  const grain = load ? findSilo(load.siloId)?.grain : undefined;
  const wet = grain !== undefined && draft.moisture !== "" && moisture > safeMoisture(grain);
  const contract = load && contracts.find((c) => c.id === load.contractId);
  const diff = load ? net - load.plannedT : 0;

  const save = () => {
    if (!load) return;
    setLoadStatus(load.id, "entregue", { number: draft.number.trim(), grossKg, tareKg, moisture, impurity });
    onClose();
    toast.success(`Carga ${load.id} entregue`, { description: `${fmtT(net)} t baixados do ${siloName(load.siloId)}` });
  };

  return (
    <FormDialog
      open={Boolean(load)}
      onOpenChange={(o) => !o && onClose()}
      title={load ? `Entregar carga ${load.id}` : "Entregar carga"}
      description={load ? `${siloName(load.siloId)} → ${contract?.buyer ?? "destino"} · planejado ${fmtT(load.plannedT)} t` : undefined}
      saveLabel="Confirmar entrega"
      saveIcon={CheckCircle2}
      onSave={save}
      saveDisabled={!valid}
      footer={
        net > 0 && (
          <span className="tabular-nums">
            Líquido <b className="text-base text-foreground">{fmtT(net)} t</b>
            {load && Math.abs(diff) >= 0.05 && (
              <span>
                {" "}
                · {diff > 0 ? "+" : "−"}
                {fmtT(Math.abs(diff))} t do planejado
              </span>
            )}
          </span>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Número do ticket" htmlFor="tk-number" className="col-span-2" hint="O número impresso no ticket da balança">
          <Input id="tk-number" className="h-9 tabular-nums" inputMode="numeric" value={draft.number} onChange={(e) => setDraft({ ...draft, number: e.target.value })} placeholder="48260" autoFocus />
        </Field>
        <Field label="Peso bruto (kg)" htmlFor="tk-gross">
          <Input id="tk-gross" className="h-9 tabular-nums" type="number" min={0} step={10} inputMode="numeric" value={draft.grossKg} onChange={(e) => setDraft({ ...draft, grossKg: e.target.value })} placeholder="52340" />
        </Field>
        <Field label="Tara (kg)" htmlFor="tk-tare" error={draft.grossKg && draft.tareKg && grossKg <= tareKg ? "A tara tem de ser menor que o bruto." : undefined}>
          <Input id="tk-tare" className="h-9 tabular-nums" type="number" min={0} step={10} inputMode="numeric" value={draft.tareKg} onChange={(e) => setDraft({ ...draft, tareKg: e.target.value })} placeholder="15420" />
        </Field>
        <Field label="Umidade (%)" htmlFor="tk-moist">
          <Input id="tk-moist" className="h-9 tabular-nums" type="number" min={0} max={40} step={0.1} inputMode="decimal" value={draft.moisture} onChange={(e) => setDraft({ ...draft, moisture: e.target.value })} placeholder="13,2" />
        </Field>
        <Field label="Impureza (%)" htmlFor="tk-imp">
          <Input id="tk-imp" className="h-9 tabular-nums" type="number" min={0} max={20} step={0.1} inputMode="decimal" value={draft.impurity} onChange={(e) => setDraft({ ...draft, impurity: e.target.value })} placeholder="1,0" />
        </Field>
      </div>
      {wet && grain && (
        <p className={cn("flex items-center gap-1.5 text-xs font-medium", AMBER_TEXT)}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden /> Umidade acima do seguro para {grain} ({safeMoisture(grain)} %): pode haver desconto no pagamento.
        </p>
      )}
    </FormDialog>
  );
};

export default TicketDialog;
