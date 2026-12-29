/** criar ou editar um silo: medidas, grão e cabos. Os sensores são gerados pelo store. */
import { useEffect, useState, type ComponentProps } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { GrainChip, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GRAIN_NAMES } from "@/data/grains";
import { STATE_LABEL, type Silo, type SiloState } from "@/data/siloData";
import { createSilo, updateSiloData } from "@/lib/backend/silos";
import { useSilos } from "@/lib/siloStore";

type Cables = "1" | "3" | "5";

interface Draft {
  name: string;
  grain: string;
  capacityT: string;
  height: string;
  diameter: string;
  cables: Cables;
  level: string;
  state: SiloState;
}

const blank = (): Draft => ({ name: "", grain: GRAIN_NAMES[0], capacityT: "", height: "", diameter: "", cables: "3", level: "", state: "vazio" });

const fromSilo = (s: Silo): Draft => ({
  name: s.name,
  grain: s.grain,
  capacityT: String(s.capacityT),
  height: String(s.height),
  diameter: String(s.diameter),
  cables: String(s.cables.length) as Cables,
  level: String(s.level),
  state: s.state,
});

const num = (v: string) => (v.trim() === "" ? Number.NaN : Number(v.replace(",", ".")));

/** sensores por cabo: um a cada 2 m, a partir de 1 m (a mesma regra do store) */
const sensorsPerCable = (height: number) => (height > 1 ? Math.ceil((height - 1) / 2) : 0);

/** campo numérico com a unidade pequena ao lado, sem quebrar */
const UnitInput = ({ id, unit, ...props }: ComponentProps<typeof Input> & { unit: string }) => (
  <div className="relative">
    <Input id={id} type="number" inputMode="decimal" {...props} className="h-9 pr-8 tabular-nums" />
    <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
      {unit}
    </span>
  </div>
);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** sem silo = novo */
  silo?: Silo;
}

const SiloFormDialog = ({ open, onOpenChange, silo }: Props) => {
  const silos = useSilos();
  const [draft, setDraft] = useState<Draft>(blank);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const editing = Boolean(silo);

  useEffect(() => {
    if (open) {
      setDraft(silo ? fromSilo(silo) : blank());
      setTried(false);
    }
  }, [open, silo]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const capacity = num(draft.capacityT);
  const height = num(draft.height);
  const diameter = num(draft.diameter);
  const level = draft.level.trim() === "" ? 0 : num(draft.level);
  const name = draft.name.trim();
  const taken = silos.some((s) => s.id !== silo?.id && s.name.localeCompare(name, "pt-BR", { sensitivity: "accent" }) === 0);

  const errors = {
    name: !name ? "Dê um nome ao silo" : taken ? "Já existe um silo com esse nome" : undefined,
    capacityT: !(capacity > 0) ? "Capacidade maior que zero" : undefined,
    height: !(height >= 3 && height <= 40) ? "Altura entre 3 m e 40 m" : undefined,
    diameter: !(diameter > 0) ? "Diâmetro maior que zero" : undefined,
    level: Number.isNaN(level) || level < 0 ? "Nível em metros" : height && level > height ? "Nível maior que a altura" : undefined,
  };
  const invalid = Object.values(errors).some(Boolean);
  const show = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  const cables = Number(draft.cables);
  const perCable = Number.isFinite(height) ? sensorsPerCable(height) : 0;
  const sensorsText = editing
    ? `${draft.cables} ${draft.cables === "1" ? "cabo" : "cabos"} · ${silo?.cables.reduce((n, c) => n + c.points.length, 0)} sensores`
    : perCable
      ? `${cables} ${cables === 1 ? "cabo" : "cabos"} · ${cables * perCable} sensores de temperatura (${perCable} por cabo), ${cables} de umidade e ${cables} de CO₂`
      : "Preencha a altura para ver quantos sensores entram.";

  const save = async () => {
    setTried(true);
    if (invalid || saving) return;
    setSaving(true);
    try {
      if (silo) {
        await updateSiloData(silo.id, { name, grain: draft.grain, capacityT: capacity, height, diameter });
        toast.success(`${name} atualizado`, { description: "As outras telas já mostram as novas medidas." });
      } else {
        await createSilo({ name, grain: draft.grain, capacityT: capacity, height, diameter, cables: cables as 1 | 3 | 5, level, state: draft.state });
        toast.success(`${name} criado`, { description: "Já aparece no Início e nas outras telas." });
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(editing ? "Não deu para salvar o silo" : "Não deu para criar o silo", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? `Editar ${silo?.name}` : "Adicionar silo"}</DialogTitle>
          <DialogDescription>{editing ? "Nome, grão e medidas. Cabos e sensores não mudam por aqui." : "Nome, grão e medidas do silo. Os sensores entram sozinhos, um a cada 2 m."}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome" htmlFor="silo-name" error={show("name")}>
              <Input id="silo-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Silo G" className="h-9" autoFocus />
            </Field>
            <Field label="Grão" htmlFor="silo-grain">
              <Select value={draft.grain} onValueChange={(grain) => set({ grain })}>
                <SelectTrigger id="silo-grain" className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SOFT_ITEMS}>
                  {GRAIN_NAMES.map((g) => (
                    <SelectItem key={g} value={g}>
                      <span className="flex items-center gap-2">
                        <GrainChip grain={g} className="h-5 w-5" /> {g}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Capacidade" htmlFor="silo-cap" error={show("capacityT")}>
              <UnitInput id="silo-cap" unit="t" min={1} step={10} value={draft.capacityT} onChange={(e) => set({ capacityT: e.target.value })} />
            </Field>
            <Field label="Altura" htmlFor="silo-height" error={show("height")}>
              <UnitInput id="silo-height" unit="m" min={3} max={40} step={0.5} value={draft.height} onChange={(e) => set({ height: e.target.value })} />
            </Field>
            <Field label="Diâmetro" htmlFor="silo-diam" error={show("diameter")}>
              <UnitInput id="silo-diam" unit="m" min={1} step={0.5} value={draft.diameter} onChange={(e) => set({ diameter: e.target.value })} />
            </Field>
          </div>
          <Field
            label="Cabos de sensores"
            hint={editing ? "Cabos são instalação: para mudar, fale com o suporte." : "Os cabos dentro do silo são colocados por um técnico habilitado; a gente acompanha."}
          >
            {editing ? (
              <p className="text-sm font-medium tabular-nums">{sensorsText}</p>
            ) : (
              <div className="space-y-1.5">
                <Segmented<Cables>
                  label="Cabos"
                  value={draft.cables}
                  onChange={(cables) => set({ cables })}
                  options={[
                    { value: "1", label: "1 cabo" },
                    { value: "3", label: "3 cabos" },
                    { value: "5", label: "5 cabos" },
                  ]}
                />
                <p className="text-xs text-muted-foreground tabular-nums">{sensorsText}</p>
              </div>
            )}
          </Field>
          {!editing && (
            <div className="grid gap-3 border-t-2 border-primary/35 pt-3 sm:grid-cols-2">
              <Field label="Nível atual do grão" htmlFor="silo-level" hint="Opcional: deixe vazio se o silo está vazio" error={show("level")}>
                <UnitInput id="silo-level" unit="m" min={0} step={0.5} value={draft.level} onChange={(e) => set({ level: e.target.value })} />
              </Field>
              <Field label="Situação" htmlFor="silo-state">
                <Select value={draft.state} onValueChange={(state) => set({ state: state as SiloState })}>
                  <SelectTrigger id="silo-state" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className={SOFT_ITEMS}>
                    {(Object.keys(STATE_LABEL) as SiloState[]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATE_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void save()} disabled={saving}>
            {editing ? <Check /> : <Plus />} {saving ? "Salvando…" : editing ? "Salvar" : "Criar silo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SiloFormDialog;
