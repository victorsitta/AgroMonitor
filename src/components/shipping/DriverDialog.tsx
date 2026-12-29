/** motorista e o caminhão dele: o que a sugestão "quem leva mais" precisa saber */
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { SOFT_ITEMS } from "@/components/silo/ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Driver, VehicleType } from "@/data/farm";
import { addDays, todayKey } from "@/lib/dates";
import { saveDriver } from "@/lib/logisticsStore";
import FormDialog from "./FormDialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver?: Driver;
}

const TYPES: { value: VehicleType; capacityT: number }[] = [
  { value: "Truck", capacityT: 14 },
  { value: "Carreta", capacityT: 30 },
  { value: "Bitrem", capacityT: 37 },
  { value: "Rodotrem", capacityT: 48 },
];

interface Draft {
  name: string;
  phone: string;
  cnhUntil: string;
  plate: string;
  type: VehicleType;
  capacityT: string;
  cycleHours: string;
  unavailableUntil: string;
  note: string;
}

const blank = (): Draft => ({ name: "", phone: "", cnhUntil: addDays(todayKey(), 365), plate: "", type: "Carreta", capacityT: "30", cycleHours: "8", unavailableUntil: "", note: "" });

const fromDriver = (d: Driver): Draft => ({
  name: d.name,
  phone: d.phone,
  cnhUntil: d.cnhUntil,
  plate: d.vehicle.plate,
  type: d.vehicle.type,
  capacityT: String(d.vehicle.capacityT),
  cycleHours: String(d.cycleHours),
  unavailableUntil: d.unavailableUntil ?? "",
  note: d.note ?? "",
});

const DriverDialog = ({ open, onOpenChange, driver }: Props) => {
  const [draft, setDraft] = useState<Draft>(blank);

  useEffect(() => {
    if (open) setDraft(driver ? fromDriver(driver) : blank());
  }, [open, driver]);

  const capacityT = Number(draft.capacityT.replace(",", "."));
  const cycleHours = Number(draft.cycleHours.replace(",", "."));
  const valid = draft.name.trim().length > 0 && draft.plate.trim().length > 0 && capacityT > 0 && cycleHours > 0 && draft.cnhUntil.length === 10;

  /** trocar o tipo sugere a capacidade comum daquele caminhão */
  const pickType = (type: VehicleType) => {
    const common = TYPES.find((t) => t.value === type)!.capacityT;
    const before = TYPES.find((t) => t.value === draft.type)!.capacityT;
    setDraft({ ...draft, type, capacityT: draft.capacityT === String(before) || draft.capacityT === "" ? String(common) : draft.capacityT });
  };

  const save = () => {
    saveDriver({
      id: driver?.id,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      cnhUntil: draft.cnhUntil,
      vehicle: { plate: draft.plate.trim().toUpperCase(), type: draft.type, capacityT },
      cycleHours,
      tripsSeason: driver?.tripsSeason ?? 0,
      tonsSeason: driver?.tonsSeason ?? 0,
      unavailableUntil: draft.unavailableUntil || undefined,
      note: draft.note.trim() || undefined,
    });
    onOpenChange(false);
    toast.success(driver ? "Motorista atualizado" : "Motorista cadastrado", { description: `${draft.name.trim()} · ${draft.type} de ${capacityT} t` });
  };

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={driver ? `Editar ${driver.name}` : "Novo motorista"} description="Capacidade e ciclo definem quanto ele consegue levar num dia." saveLabel={driver ? "Salvar motorista" : "Cadastrar motorista"} saveIcon={UserRound} onSave={save} saveDisabled={!valid}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nome" htmlFor="dr-name">
          <Input id="dr-name" className="h-9" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus />
        </Field>
        <Field label="Telefone" htmlFor="dr-phone">
          <Input id="dr-phone" className="h-9 tabular-nums" type="tel" inputMode="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="(00) 90000-0000" />
        </Field>
        <Field label="Validade da CNH" htmlFor="dr-cnh">
          <Input id="dr-cnh" className="h-9 tabular-nums" type="date" value={draft.cnhUntil} onChange={(e) => setDraft({ ...draft, cnhUntil: e.target.value })} />
        </Field>
        <Field label="Placa" htmlFor="dr-plate">
          <Input id="dr-plate" className="h-9 uppercase" value={draft.plate} onChange={(e) => setDraft({ ...draft, plate: e.target.value })} placeholder="BRA2E19" maxLength={8} />
        </Field>
        <Field label="Tipo de caminhão">
          <Select value={draft.type} onValueChange={(v) => pickType(v as VehicleType)}>
            <SelectTrigger aria-label="Tipo de caminhão" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={SOFT_ITEMS}>
              {TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.value} <span className="text-muted-foreground">· costuma levar {t.capacityT} t</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Capacidade (t)" htmlFor="dr-cap">
          <Input id="dr-cap" className="h-9 tabular-nums" type="number" min={1} step={0.5} inputMode="decimal" value={draft.capacityT} onChange={(e) => setDraft({ ...draft, capacityT: e.target.value })} />
        </Field>
        <Field label="Ciclo de uma viagem (h)" htmlFor="dr-cycle" hint={cycleHours > 0 ? `Ida, descarga e volta: cabem ${Math.max(1, Math.floor(12 / cycleHours))} ${Math.max(1, Math.floor(12 / cycleHours)) === 1 ? "viagem" : "viagens"} num dia de 12 h` : "Ida, descarga e volta"}>
          <Input id="dr-cycle" className="h-9 tabular-nums" type="number" min={1} step={0.5} inputMode="decimal" value={draft.cycleHours} onChange={(e) => setDraft({ ...draft, cycleHours: e.target.value })} />
        </Field>
        <Field label="Fora até" htmlFor="dr-away" hint="Opcional: viagem longa, folga, oficina">
          <Input id="dr-away" className="h-9 tabular-nums" type="date" value={draft.unavailableUntil} onChange={(e) => setDraft({ ...draft, unavailableUntil: e.target.value })} />
        </Field>
        <Field label="Observação" htmlFor="dr-note" className="sm:col-span-2">
          <Textarea id="dr-note" rows={2} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Ex.: volta hoje à noite" />
        </Field>
      </div>
    </FormDialog>
  );
};

export default DriverDialog;
