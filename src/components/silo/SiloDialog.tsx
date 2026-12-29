import { useMemo, useState } from "react";
import { ArrowUpDown, Ban, Check, PackageOpen, Warehouse, Wind, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { STATE_LABEL, type Silo, type SiloState } from "@/data/siloData";
import { describe, situationOf } from "@/lib/siloRules";
import { evaluateNow, tonsAt, updateSilo, useSiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import SiloDiagram from "./SiloDiagram";
import { fmt, SituationBadge, SOFT_HOVER } from "./ui";

const STATE_ICON = { armazenando: Warehouse, movimentando: ArrowUpDown, vazio: PackageOpen, expurgo: Ban, manutencao: Wrench };
const STATES = Object.keys(STATE_ICON) as SiloState[];

function Form({ silo, onClose }: { silo: Silo; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  const saved = useSiloSettings()[silo.id];
  const [draft, setDraft] = useState(saved);
  const evaluation = useMemo(() => evaluateNow(silo, draft, now), [silo, draft, now]);
  const empty = draft.state === "vazio";
  const fumigating = draft.state === "expurgo";
  const shown = { ...draft, aerating: draft.aerating && !fumigating };

  const save = () => {
    updateSilo(silo.id, shown);
    toast.success(`${silo.name} atualizado`, { description: `${STATE_LABEL[draft.state]}, ${tonsAt(silo, draft)} t` });
    onClose();
  };

  return (
    <div className="grid sm:grid-cols-[15rem_1fr]">
      <div className="relative flex items-center justify-center bg-muted/60 p-4 sm:border-r-2 sm:border-primary/35">
        <SiloDiagram silo={silo} settings={shown} evaluation={evaluation} className="max-h-48 w-full sm:max-h-80" />
        <span className="absolute left-3 top-3 whitespace-nowrap rounded border border-primary/30 bg-card px-2 py-1 text-xs font-semibold tabular-nums shadow-sm">
          {tonsAt(silo, draft).toLocaleString("pt-BR")} <span className="font-medium text-muted-foreground">de {silo.capacityT.toLocaleString("pt-BR")} t</span>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="border-b-2 border-primary pb-2.5 pr-8">
          <DialogTitle className="text-lg">Atualizar {silo.name}</DialogTitle>
          <DialogDescription>O estado e o nível mudam o que gera aviso.</DialogDescription>
        </div>

        <div role="radiogroup" aria-label="Estado do silo" className="grid grid-cols-6 gap-1.5">
          {STATES.map((s, i) => {
            const Icon = STATE_ICON[s];
            const on = draft.state === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setDraft({ ...draft, state: s })}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md border border-primary/30 px-1 py-1.5 text-center text-xs font-medium leading-tight outline-none transition-colors hover:border-primary/60 hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-ring",
                  i < 3 ? "col-span-2" : "col-span-3",
                  on && "border-primary bg-primary/10 font-semibold",
                )}
              >
                <Icon className={cn("h-4 w-4", on ? "text-primary" : "text-muted-foreground")} aria-hidden />
                {STATE_LABEL[s]}
              </button>
            );
          })}
        </div>

        <div className={cn("space-y-2.5 text-sm", empty && "opacity-50")}>
          <div className="flex justify-between font-medium">
            Nível do grão
            <span className="font-semibold tabular-nums">{empty ? "–" : `${fmt(draft.level)} de ${silo.height} m`}</span>
          </div>
          <Slider aria-label="Nível do grão em metros" disabled={empty} min={0.5} max={silo.height} step={0.5} value={[draft.level]} onValueChange={([level]) => setDraft({ ...draft, level })} />
        </div>

        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 font-medium">
            <Wind className="h-4 w-4 text-muted-foreground" aria-hidden />
            {fumigating ? "Aeração bloqueada no expurgo" : "Aeração ligada"}
          </span>
          <Switch checked={shown.aerating} disabled={fumigating} onCheckedChange={(aerating) => setDraft({ ...draft, aerating })} />
        </label>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-2 border-primary/35 pt-3">
          <p className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
            <SituationBadge situation={situationOf(evaluation, draft.state)} />
            {describe(evaluation, draft.state).title}
          </p>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" className={cn("h-9", SOFT_HOVER)} onClick={onClose}>
              <X /> Cancelar
            </Button>
            <Button size="sm" className="h-9" onClick={save}>
              <Check /> Salvar silo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const SiloDialog = ({ silo, open, onOpenChange }: { silo: Silo; open: boolean; onOpenChange: (open: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[95dvh] w-[calc(100%-1.5rem)] max-w-2xl gap-0 overflow-y-auto rounded-lg p-0">
      <Form silo={silo} onClose={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);

export default SiloDialog;
