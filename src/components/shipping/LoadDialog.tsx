/**
 * Nova carga ou edição: contrato → silo do mesmo grão → dia e período → quem leva.
 * A sugestão de motorista mostra quem leva mais naquele dia e por quê.
 */
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Ban, CalendarPlus, Link2, Users } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import MoreMenu from "@/components/app/MoreMenu";
import { driverMenuItems } from "@/components/driver/driverMenu";
import { driverPath } from "@/components/driver/links";
import { GrainChip, Segmented, SOFT_ITEMS } from "@/components/silo/ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CalEvent, Contract, Driver, Load } from "@/data/farm";
import { findSilo } from "@/data/siloData";
import { blockingEvent } from "@/lib/calendarStore";
import { fmtDay, relativeDay, todayKey } from "@/lib/dates";
import { addLoad, contractProgress, PERIOD_LABEL, suggestDrivers, updateLoad } from "@/lib/logisticsStore";
import { tonsAt, useSiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import DriverSuggestions from "./DriverSuggestions";
import FormDialog from "./FormDialog";
import { AMBER_TEXT, fmtT, RED_TEXT, SILO_ITEMS } from "./shared";

export interface LoadPreset {
  siloId?: string;
  contractId?: string;
  day?: string;
  driverId?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** carga existente: modo edição */
  load?: Load;
  preset?: LoadPreset;
  drivers: Driver[];
  contracts: Contract[];
  loads: Load[];
  events: CalEvent[];
  onShowRoute?: (load: Load) => void;
}

type Period = Load["period"];

interface Draft {
  contractId: string;
  siloId: string;
  day: string;
  period: Period;
  tons: string;
  driverId?: string;
  note: string;
}

/** título pequeno que separa os grupos de campos */
const GroupTitle = ({ children }: { children: string }) => <p className="text-xs font-semibold text-muted-foreground">{children}</p>;

const LoadDialog = ({ open, onOpenChange, load, preset, drivers, contracts, loads, events, onShowRoute }: Props) => {
  const siloSettings = useSiloSettings();
  const [draft, setDraft] = useState<Draft>({ contractId: "", siloId: "", day: todayKey(), period: "manha", tons: "", note: "" });
  /** depois que o produtor mexe nas toneladas, trocar o motorista não sobrescreve */
  const [tonsTouched, setTonsTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (load) {
      setDraft({ contractId: load.contractId, siloId: load.siloId, day: load.day, period: load.period, tons: String(load.plannedT), driverId: load.driverId, note: load.note ?? "" });
      setTonsTouched(true);
      return;
    }
    const silo = preset?.siloId ? findSilo(preset.siloId) : undefined;
    const contract =
      (preset?.contractId && contracts.find((c) => c.id === preset.contractId)) ||
      (silo && contracts.find((c) => c.grain === silo.grain && contractProgress(c, loads).remainingT > 0)) ||
      undefined;
    const presetDriver = preset?.driverId ? drivers.find((d) => d.id === preset.driverId) : undefined;
    setDraft({ contractId: contract?.id ?? "", siloId: silo?.id ?? "", day: preset?.day ?? todayKey(), period: "manha", tons: presetDriver ? String(presetDriver.vehicle.capacityT) : "", driverId: presetDriver?.id, note: "" });
    setTonsTouched(false);
  }, [open, load, preset, contracts, loads, drivers]);

  const contract = contracts.find((c) => c.id === draft.contractId);
  const siloOptions = contract ? SILO_ITEMS.filter((s) => s.grain === contract.grain) : SILO_ITEMS;
  const silo = findSilo(draft.siloId);
  const tons = Number(draft.tons.replace(",", "."));
  const block = silo && draft.day ? blockingEvent(events, silo.id, draft.day) : undefined;
  const otherLoads = useMemo(() => loads.filter((l) => l.id !== load?.id), [loads, load]);
  const suggestions = useMemo(() => (draft.day ? suggestDrivers(draft.day, otherLoads, drivers) : []), [draft.day, otherLoads, drivers]);
  const driver = drivers.find((d) => d.id === draft.driverId);
  const overCapacity = driver !== undefined && tons > driver.vehicle.capacityT;
  const stock = silo ? tonsAt(silo, siloSettings[silo.id]) : 0;
  const overStock = silo !== undefined && tons > stock;
  const progress = contract ? contractProgress(contract, otherLoads) : undefined;
  const valid = Boolean(contract && silo && tons > 0 && draft.day.length === 10 && !block);
  const dayText = draft.day ? relativeDay(draft.day).toLowerCase() : "";

  const pickContract = (contractId: string) => {
    const next = contracts.find((c) => c.id === contractId);
    const keepSilo = next && silo && silo.grain === next.grain;
    setDraft({ ...draft, contractId, siloId: keepSilo ? draft.siloId : "" });
  };

  const pickDriver = (driverId?: string) => {
    const d = drivers.find((x) => x.id === driverId);
    setDraft({ ...draft, driverId, tons: d && !tonsTouched ? String(d.vehicle.capacityT) : draft.tons });
  };

  const save = () => {
    if (!contract || !silo) return;
    const data = { day: draft.day, period: draft.period, siloId: silo.id, contractId: contract.id, driverId: draft.driverId, plannedT: tons, note: draft.note.trim() || undefined };
    const when = `${relativeDay(draft.day).toLowerCase()} de ${PERIOD_LABEL[draft.period].toLowerCase()}`;
    if (load) {
      updateLoad(load.id, data);
      toast.success(`Carga ${load.id} atualizada`, { description: `${fmtT(tons)} t do ${silo.name} para ${contract.buyer}, ${when}` });
    } else {
      const next = addLoad(data);
      toast.success(`Carga ${next.id} planejada`, { description: `${fmtT(tons)} t do ${silo.name} para ${contract.buyer}, ${when}${driver ? ` · ${driver.name}` : " · sem motorista"}` });
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={load ? `Editar carga ${load.id}` : "Nova carga"}
      description={load ? "Mudar dia, silo ou motorista não altera o que já foi entregue." : "Escolha o contrato, o silo e quem leva. A carga entra no calendário."}
      saveLabel={load ? "Salvar carga" : "Planejar carga"}
      saveIcon={CalendarPlus}
      onSave={save}
      saveDisabled={!valid}
      wide
      footer={
        block ? (
          <span className={cn("flex items-center gap-1.5 font-semibold", RED_TEXT)}>
            <Ban className="h-4 w-4 shrink-0" aria-hidden /> Silo em carência de expurgo até {fmtDay(block.untilDay ?? block.day)}: não expedir
          </span>
        ) : overCapacity && driver ? (
          <span className={cn("flex items-center gap-1.5 font-medium", AMBER_TEXT)}>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> {fmtT(tons)} t passam da capacidade do {driver.vehicle.type} ({driver.vehicle.capacityT} t)
          </span>
        ) : overStock && silo ? (
          <span className={cn("flex items-center gap-1.5 font-medium", AMBER_TEXT)}>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> O {silo.name} tem só {fmtT(stock)} t hoje
          </span>
        ) : (
          progress && contract && <span className="tabular-nums">{progress.unscheduledT > 0 ? `Falta marcar ${fmtT(progress.unscheduledT)} t para ${contract.buyer}` : `${contract.buyer}: tudo já marcado`}</span>
        )
      }
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:divide-x-2 md:divide-primary/35">
        <div className="grid content-start gap-3">
          <GroupTitle>De onde e para quem</GroupTitle>
          <Field label="Contrato">
            <Select value={draft.contractId} onValueChange={pickContract}>
              <SelectTrigger aria-label="Contrato" className="h-9">
                <SelectValue placeholder="Para quem vai" />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {contracts.map((c) => {
                  const p = contractProgress(c, otherLoads);
                  return (
                    <SelectItem key={c.id} value={c.id}>
                      {c.buyer} · {c.grain} <span className="tabular-nums text-muted-foreground">· falta {fmtT(p.remainingT)} t</span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Silo" hint={contract && siloOptions.length === 0 ? `Nenhum silo com ${contract.grain}.` : silo ? `${fmtT(stock)} t de ${silo.grain} hoje` : undefined} error={block ? `Em carência de expurgo até ${fmtDay(block.untilDay ?? block.day)}: não expedir.` : undefined}>
            <Select value={draft.siloId} onValueChange={(siloId) => setDraft({ ...draft, siloId })}>
              <SelectTrigger aria-label="Silo" className="h-9">
                <SelectValue placeholder={contract ? `Silo com ${contract.grain}` : "De onde sai"} />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {siloOptions.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    <span className="flex items-center gap-2">
                      <GrainChip grain={s.grain} className="h-5 w-5" /> {s.label}
                      <span className="tabular-nums text-muted-foreground">· {fmtT(tonsAt(findSilo(s.value)!, siloSettings[s.value]))} t</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <GroupTitle>Quando e quanto</GroupTitle>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dia" htmlFor="ld-day">
              <Input id="ld-day" className="h-9 tabular-nums" type="date" value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} />
            </Field>
            <Field label="Período">
              <Segmented<Period> label="Período" value={draft.period} onChange={(period) => setDraft({ ...draft, period })} options={[{ value: "manha", label: "Manhã" }, { value: "tarde", label: "Tarde" }]} />
            </Field>
          </div>
          <Field label="Toneladas" htmlFor="ld-tons" hint={driver ? `${driver.vehicle.type} leva até ${driver.vehicle.capacityT} t por viagem` : "Escolha o motorista e o campo se preenche com a capacidade do caminhão"}>
            <Input
              id="ld-tons"
              className="h-9 tabular-nums"
              type="number"
              min={0.5}
              step={0.5}
              inputMode="decimal"
              value={draft.tons}
              onChange={(e) => {
                setTonsTouched(true);
                setDraft({ ...draft, tons: e.target.value });
              }}
              placeholder="37"
            />
          </Field>
          <Field label="Recado para o motorista" htmlFor="ld-note" hint="Opcional: aparece no link da carga">
            <Textarea id="ld-note" rows={2} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Ex.: pegar a nota na balança" className="min-h-0 resize-none" />
          </Field>
        </div>

        <div className="min-w-0 md:pl-5">
          <div className="mb-2 flex items-center gap-2">
            <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <Users className="h-3.5 w-3.5" />
            </span>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">Quem leva mais {dayText}</p>
            {draft.driverId ? (
              <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => pickDriver(undefined)}>
                Deixar sem motorista
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">opcional</span>
            )}
          </div>
          <DriverSuggestions suggestions={suggestions} value={draft.driverId} onChange={pickDriver} tons={tons > 0 ? tons : undefined} />
          <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">Ordem: quem está livre e leva mais toneladas no dia (capacidade do caminhão × viagens que cabem em 12 h).</p>

          {load && load.status !== "cancelada" && (
            <div className="mt-3 flex items-center gap-2 rounded-md border border-primary/40 bg-primary/[0.04] px-3 py-2">
              <Link2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium">Link do motorista</p>
                <p className="truncate text-xs tabular-nums text-muted-foreground">{load.token ? driverPath(load.token) : "é criado ao copiar ou mandar"}</p>
              </div>
              <MoreMenu
                title={`Carga ${load.id}`}
                items={driverMenuItems({
                  load,
                  drivers,
                  contracts,
                  onShowRoute: onShowRoute
                    ? (l) => {
                        onOpenChange(false);
                        onShowRoute(l);
                      }
                    : undefined,
                })}
              />
            </div>
          )}
        </div>
      </div>
    </FormDialog>
  );
};

export default LoadDialog;
