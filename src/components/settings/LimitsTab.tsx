/** temperatura que gera Atenção e Crítico, por grão */
import { useState } from "react";
import { Check, RotateCcw, Thermometer } from "lucide-react";
import { toast } from "sonner";
import MoreMenu from "@/components/app/MoreMenu";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { GrainChip } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GRAIN_NAMES, type GrainLimits } from "@/data/grains";
import { setLimits, useSettings } from "@/lib/settingsStore";
import { LIMITS } from "@/lib/siloRules";
import { useSilos } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

const DEFAULT: GrainLimits = { attention: LIMITS.attention, critical: LIMITS.critical };

const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function LimitRow({ grain, saved }: { grain: string; saved: GrainLimits }) {
  const silos = useSilos();
  const [draft, setDraft] = useState<GrainLimits>(saved);
  const used = silos.filter((s) => s.grain === grain).map((s) => s.name);
  const changed = draft.attention !== saved.attention || draft.critical !== saved.critical;
  const nan = Number.isNaN(draft.attention) || Number.isNaN(draft.critical);
  const error = nan ? "Preencha os dois valores" : draft.attention >= draft.critical ? "Atenção tem de ser menor que Crítico" : undefined;

  const save = (limits: GrainLimits) => {
    setLimits(grain, limits);
    setDraft(limits);
    toast.success(`Limites de ${grain} salvos`, { description: "Os avisos já foram recalculados." });
  };

  const num = (v: string) => (v === "" ? Number.NaN : Number(v));

  return (
    <Tr>
      <Td>
        <span className="flex items-center gap-2">
          <GrainChip grain={grain} />
          <span>
            <span className="block font-medium">{grain}</span>
            <span className="block text-xs text-muted-foreground">{used.length ? used.join(", ") : "nenhum silo agora"}</span>
          </span>
        </span>
      </Td>
      <Td>
        <Input
          type="number"
          step={0.5}
          min={0}
          max={80}
          inputMode="decimal"
          aria-label={`Atenção acima de, ${grain}`}
          value={Number.isNaN(draft.attention) ? "" : draft.attention}
          onChange={(e) => setDraft({ ...draft, attention: num(e.target.value) })}
          className={cn("h-8 w-20 text-sm tabular-nums", error && !nan && "border-destructive")}
        />
      </Td>
      <Td>
        <Input
          type="number"
          step={0.5}
          min={0}
          max={80}
          inputMode="decimal"
          aria-label={`Crítico acima de, ${grain}`}
          value={Number.isNaN(draft.critical) ? "" : draft.critical}
          onChange={(e) => setDraft({ ...draft, critical: num(e.target.value) })}
          className={cn("h-8 w-20 text-sm tabular-nums", error && !nan && "border-destructive")}
        />
        {error && changed && <p className="mt-0.5 whitespace-nowrap text-xs font-medium text-destructive">{error}</p>}
      </Td>
      <Td right>
        <span className="flex items-center justify-end gap-1">
          <Button size="sm" className="h-8" disabled={!changed || Boolean(error)} onClick={() => save(draft)}>
            <Check /> Salvar
          </Button>
          <MoreMenu
            title={grain}
            label={`Mais ações para ${grain}`}
            items={[{ label: `Voltar ao padrão (${fmt(DEFAULT.attention)} / ${fmt(DEFAULT.critical)})`, icon: RotateCcw, disabled: saved.attention === DEFAULT.attention && saved.critical === DEFAULT.critical && !changed, onSelect: () => save(DEFAULT) }]}
          />
        </span>
      </Td>
    </Tr>
  );
}

const LimitsTab = () => {
  const { limits } = useSettings();
  return (
    <Panel icon={Thermometer} title="Temperatura que gera aviso" bodyClassName="">
      <DataTable>
        <THead>
          <tr>
            <Th>Grão</Th>
            <Th>Atenção acima de (°C)</Th>
            <Th>Crítico acima de (°C)</Th>
            <Th right />
          </tr>
        </THead>
        <tbody>
          {GRAIN_NAMES.map((g) => (
            <LimitRow key={`${g}-${(limits[g] ?? DEFAULT).attention}-${(limits[g] ?? DEFAULT).critical}`} grain={g} saved={limits[g] ?? DEFAULT} />
          ))}
        </tbody>
      </DataTable>
      <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
        Valores PROPOSTA, a validar com um agrônomo. A regra de subida rápida (+{fmt(LIMITS.rise)} °C) e de foco de calor vale para todos.
      </p>
    </Panel>
  );
};

export default LimitsTab;
