/** temperatura e CO₂ que geram Atenção e Crítico, por grão, com as faixas desenhadas */
import { useState } from "react";
import { Check, RotateCcw, Thermometer, Wind } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import Panel from "@/components/silo/Panel";
import { GrainChip, LEVEL_COLOR, LEVEL_ICON, LEVEL_TINT } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_GAS_LIMITS, type GasLimits } from "@/data/farm";
import { GRAIN_NAMES, type GrainLimits } from "@/data/grains";
import { gasLimitsOf, setGasLimits, setLimits, useSettings } from "@/lib/settingsStore";
import { LEVEL_LABEL, LIMITS, type Level } from "@/lib/siloRules";
import { useSilos } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

const DEFAULT: GrainLimits = { attention: LIMITS.attention, critical: LIMITS.critical };

const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const num = (v: string) => (v === "" ? Number.NaN : Number(v));

/** as três faixas, lado a lado, com a cor e a palavra da situação */
function Bands({ attention, critical, unit }: { attention: number; critical: number; unit: string }) {
  const ok = Number.isFinite(attention) && Number.isFinite(critical) && attention < critical;
  const ranges: Record<Level, string> = {
    normal: ok ? `até ${fmt(attention)} ${unit}` : "—",
    atencao: ok ? `de ${fmt(attention)} a ${fmt(critical)} ${unit}` : "—",
    critico: ok ? `acima de ${fmt(critical)} ${unit}` : "—",
  };
  return (
    <ol className="grid grid-cols-3 gap-1 text-xs" aria-label="Faixas">
      {(["normal", "atencao", "critico"] as Level[]).map((level) => {
        const Icon = LEVEL_ICON[level];
        return (
          <li key={level} className={cn("rounded-md px-2 py-1 leading-tight", LEVEL_TINT[level])}>
            <span className="flex items-center gap-1 font-semibold">
              <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: LEVEL_COLOR[level] }} aria-hidden /> {LEVEL_LABEL[level]}
            </span>
            <span className="block whitespace-nowrap text-muted-foreground tabular-nums">{ranges[level]}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** número com a unidade colada, sem quebrar */
function LimitInput({ id, label, value, unit, step, min, max, invalid, onChange }: { id: string; label: string; value: number; unit: string; step: number; min: number; max: number; invalid: boolean; onChange: (v: number) => void }) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">
      {label}
      <span className="relative mt-1 block">
        <Input id={id} type="number" step={step} min={min} max={max} inputMode="decimal" value={Number.isNaN(value) ? "" : value} onChange={(e) => onChange(num(e.target.value))} className={cn("h-8 w-28 pr-9 text-sm font-medium text-foreground tabular-nums", invalid && "border-destructive")} />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
          {unit}
        </span>
      </span>
    </label>
  );
}

function LimitRow({ grain, saved }: { grain: string; saved: GrainLimits }) {
  const silos = useSilos();
  const [draft, setDraft] = useState<GrainLimits>(saved);
  const used = silos.filter((s) => s.grain === grain).map((s) => s.name);
  const changed = draft.attention !== saved.attention || draft.critical !== saved.critical;
  const nan = Number.isNaN(draft.attention) || Number.isNaN(draft.critical);
  const error = nan ? "Preencha os dois valores" : draft.attention >= draft.critical ? "Atenção tem de ser menor que Crítico" : undefined;
  const isDefault = saved.attention === DEFAULT.attention && saved.critical === DEFAULT.critical;

  const save = (limits: GrainLimits) => {
    setLimits(grain, limits);
    setDraft(limits);
    toast.success(`Limites de ${grain} salvos`, { description: "Os avisos já foram recalculados." });
  };

  return (
    <li className="grid gap-x-4 gap-y-2 px-3 py-2.5 md:grid-cols-[minmax(9rem,13rem)_1fr_auto] md:items-start">
      <div className="flex items-center gap-2">
        <GrainChip grain={grain} />
        <div className="min-w-0 leading-tight">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
            {grain}
            {!isDefault && <Chip tone="blue">ajustado</Chip>}
          </p>
          <p className="truncate text-xs text-muted-foreground">{used.length ? used.join(", ") : "nenhum silo com este grão"}</p>
        </div>
      </div>
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-end gap-3">
          <LimitInput id={`lim-att-${grain}`} label="Atenção acima de" value={draft.attention} unit="°C" step={0.5} min={0} max={80} invalid={Boolean(error) && !nan} onChange={(attention) => setDraft({ ...draft, attention })} />
          <LimitInput id={`lim-crit-${grain}`} label="Crítico acima de" value={draft.critical} unit="°C" step={0.5} min={0} max={80} invalid={Boolean(error) && !nan} onChange={(critical) => setDraft({ ...draft, critical })} />
          {error && changed && <p className="pb-2 text-xs font-medium text-destructive">{error}</p>}
        </div>
        <Bands attention={draft.attention} critical={draft.critical} unit="°C" />
      </div>
      <div className="flex items-center gap-1 md:justify-end">
        <Button size="sm" className="h-8" disabled={!changed || Boolean(error)} onClick={() => save(draft)}>
          <Check /> Salvar
        </Button>
        <MoreMenu
          title={grain}
          label={`Mais ações para ${grain}`}
          items={[{ label: `Voltar ao padrão (${fmt(DEFAULT.attention)} / ${fmt(DEFAULT.critical)} °C)`, icon: RotateCcw, disabled: isDefault && !changed, onSelect: () => save(DEFAULT) }]}
        />
      </div>
    </li>
  );
}

/** CO₂ no grão: o gás sobe antes da temperatura quando o grão começa a estragar */
function GasPanel({ saved }: { saved: GasLimits }) {
  const [draft, setDraft] = useState<GasLimits>(saved);
  const changed = draft.co2Attention !== saved.co2Attention || draft.co2Critical !== saved.co2Critical;
  const nan = Number.isNaN(draft.co2Attention) || Number.isNaN(draft.co2Critical);
  const error = nan ? "Preencha os dois valores" : draft.co2Attention >= draft.co2Critical ? "Atenção tem de ser menor que Crítico" : undefined;
  const isDefault = saved.co2Attention === DEFAULT_GAS_LIMITS.co2Attention && saved.co2Critical === DEFAULT_GAS_LIMITS.co2Critical;
  const save = (g: GasLimits) => {
    setGasLimits(g);
    setDraft(g);
    toast.success("Limites de CO₂ salvos", { description: "O mapa de CO₂ e o painel do sensor já usam os novos valores." });
  };
  return (
    <Panel icon={Wind} title="CO₂ no grão que gera aviso" side={<span className="text-xs text-muted-foreground max-sm:hidden">vale para todos os grãos</span>} bodyClassName="">
      <div className="grid gap-x-4 gap-y-2 p-3 md:grid-cols-[1fr_auto] md:items-start">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-end gap-3">
            <LimitInput id="gas-att" label="Atenção acima de" value={draft.co2Attention} unit="ppm" step={100} min={400} max={20000} invalid={Boolean(error) && !nan} onChange={(co2Attention) => setDraft({ ...draft, co2Attention })} />
            <LimitInput id="gas-crit" label="Crítico acima de" value={draft.co2Critical} unit="ppm" step={100} min={400} max={20000} invalid={Boolean(error) && !nan} onChange={(co2Critical) => setDraft({ ...draft, co2Critical })} />
            {error && changed && <p className="pb-2 text-xs font-medium text-destructive">{error}</p>}
          </div>
          <Bands attention={draft.co2Attention} critical={draft.co2Critical} unit="ppm" />
        </div>
        <div className="flex items-center gap-1 md:justify-end">
          <Button size="sm" className="h-8" disabled={!changed || Boolean(error)} onClick={() => save(draft)}>
            <Check /> Salvar
          </Button>
          <MoreMenu
            title="CO₂"
            label="Mais ações para CO₂"
            items={[{ label: `Voltar ao padrão (${fmt(DEFAULT_GAS_LIMITS.co2Attention)} / ${fmt(DEFAULT_GAS_LIMITS.co2Critical)} ppm)`, icon: RotateCcw, disabled: isDefault && !changed, onSelect: () => save(DEFAULT_GAS_LIMITS) }]}
          />
        </div>
      </div>
      <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
        O ar livre fica perto de 420 ppm. Acima de 1.500 ppm o grão costuma estar respirando demais: vale olhar antes de a temperatura subir. Valores PROPOSTA, a validar com um agrônomo.
      </p>
    </Panel>
  );
}

const LimitsTab = () => {
  const settings = useSettings();
  const { limits } = settings;
  const gas = gasLimitsOf(settings);
  const adjusted = GRAIN_NAMES.filter((g) => limits[g] && (limits[g].attention !== DEFAULT.attention || limits[g].critical !== DEFAULT.critical)).length;
  return (
    <div className="space-y-3">
      <Panel
        icon={Thermometer}
        title="Temperatura que gera aviso"
        side={<span className="text-xs text-muted-foreground max-sm:hidden">{adjusted ? `${adjusted} ${adjusted === 1 ? "grão ajustado" : "grãos ajustados"}` : `padrão ${fmt(DEFAULT.attention)} / ${fmt(DEFAULT.critical)} °C em todos`}</span>}
        bodyClassName=""
      >
        <ul className="divide-y divide-primary/25">
          {GRAIN_NAMES.map((g) => (
            <LimitRow key={`${g}-${(limits[g] ?? DEFAULT).attention}-${(limits[g] ?? DEFAULT).critical}`} grain={g} saved={limits[g] ?? DEFAULT} />
          ))}
        </ul>
        <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          Valores PROPOSTA, a validar com um agrônomo. A regra de subida rápida (+{fmt(LIMITS.rise)} °C em um dia ou uma semana) e a de foco de calor valem para todos os grãos.
        </p>
      </Panel>
      <GasPanel key={`${gas.co2Attention}-${gas.co2Critical}`} saved={gas} />
    </div>
  );
};

export default LimitsTab;
