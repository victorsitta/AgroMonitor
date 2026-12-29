/** contrato de venda: quem compra, de onde, quanto e até quando */
import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { SOFT_ITEMS } from "@/components/silo/ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Contract } from "@/data/farm";
import { GRAIN_NAMES } from "@/data/grains";
import { addDays, todayKey } from "@/lib/dates";
import { saveContract } from "@/lib/logisticsStore";
import FormDialog from "./FormDialog";
import { fmtT } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contract?: Contract;
}

const blank = () => ({ buyer: "", city: "", grain: GRAIN_NAMES[0], totalT: "", deadline: addDays(todayKey(), 30) });

const ContractDialog = ({ open, onOpenChange, contract }: Props) => {
  const [draft, setDraft] = useState(blank);

  useEffect(() => {
    if (open) setDraft(contract ? { buyer: contract.buyer, city: contract.city, grain: contract.grain, totalT: String(contract.totalT), deadline: contract.deadline } : blank());
  }, [open, contract]);

  const totalT = Number(draft.totalT.replace(",", "."));
  const valid = draft.buyer.trim().length > 0 && totalT > 0 && draft.deadline.length === 10;

  const save = () => {
    saveContract({ id: contract?.id, buyer: draft.buyer.trim(), city: draft.city.trim(), grain: draft.grain, totalT, deadline: draft.deadline });
    onOpenChange(false);
    toast.success(contract ? "Contrato atualizado" : "Contrato registrado", { description: `${fmtT(totalT)} t de ${draft.grain} para ${draft.buyer.trim()}` });
  };

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={contract ? "Editar contrato" : "Novo contrato"} description="Quem compra, quanto e até quando. O saldo a carregar aparece na Expedição." saveLabel={contract ? "Salvar contrato" : "Registrar contrato"} saveIcon={FileText} onSave={save} saveDisabled={!valid}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Comprador" htmlFor="ct-buyer" className="sm:col-span-2">
          <Input id="ct-buyer" className="h-9" value={draft.buyer} onChange={(e) => setDraft({ ...draft, buyer: e.target.value })} placeholder="Cooperativa, cerealista, moinho" autoFocus />
        </Field>
        <Field label="Cidade" htmlFor="ct-city">
          <Input id="ct-city" className="h-9" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Uberaba, MG" />
        </Field>
        <Field label="Grão">
          <Select value={draft.grain} onValueChange={(grain) => setDraft({ ...draft, grain })}>
            <SelectTrigger aria-label="Grão" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={SOFT_ITEMS}>
              {GRAIN_NAMES.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Total vendido (t)" htmlFor="ct-total">
          <Input id="ct-total" className="h-9 tabular-nums" type="number" min={1} step={1} inputMode="decimal" value={draft.totalT} onChange={(e) => setDraft({ ...draft, totalT: e.target.value })} placeholder="600" />
        </Field>
        <Field label="Prazo de entrega" htmlFor="ct-deadline">
          <Input id="ct-deadline" className="h-9 tabular-nums" type="date" value={draft.deadline} onChange={(e) => setDraft({ ...draft, deadline: e.target.value })} />
        </Field>
      </div>
    </FormDialog>
  );
};

export default ContractDialog;
