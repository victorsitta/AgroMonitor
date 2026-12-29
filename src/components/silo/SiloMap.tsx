import { Wind } from "lucide-react";
import Chip from "@/components/app/Chip";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import type { Measure, Silo } from "@/data/siloData";
import type { Evaluation } from "@/lib/siloRules";
import { LEVEL_LABEL } from "@/lib/siloRules";
import type { SiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import { fmtMeasure, measureBroken, measureLevel, measureLimits, MEASURES, measureValue } from "./measures";
import Panel from "./Panel";
import SiloDiagram from "./SiloDiagram";
import { LEVEL_COLOR, Mark } from "./ui";

interface Props {
  silo: Silo;
  settings: Pick<SiloSettings, "level" | "state" | "aerating">;
  evaluation: Evaluation;
  selected?: string;
  onSelect: (id: string) => void;
  measure: Measure;
  now: number;
}

interface Ranked {
  id: string;
  cableLabel: string;
  height: number;
  value: number;
  level: "normal" | "atencao" | "critico";
}

/** cada ponto com leitura válida, com o valor e a situação na medida escolhida */
function ranked({ silo, evaluation, measure, now }: Pick<Props, "silo" | "evaluation" | "measure" | "now">): Ranked[] {
  return evaluation.points.flatMap((p) => {
    if (p.kind !== "ok") return [];
    const value = measureValue(measure, now, silo, p);
    if (value === undefined || measureBroken(measure, value)) return [];
    return [{ id: p.id, cableLabel: p.cableLabel, height: p.height, value, level: measureLevel(measure, value, p, silo.grain) }];
  });
}

const unitOf = (measure: Measure) => (measure === "temp" ? "°" : ` ${MEASURES[measure].unit}`);

/** os pontos que mais importam, para achar sem procurar no desenho */
function TopList({ silo, evaluation, selected, onSelect, measure, now }: Omit<Props, "settings">) {
  const def = MEASURES[measure];
  const top = ranked({ silo, evaluation, measure, now })
    .sort((a, b) => b.value - a.value)
    .slice(0, Math.min(8, Math.max(5, silo.cables[0].points.length)));
  if (!top.length) return null;
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold text-muted-foreground">{def.topList}</h3>
      <ul className="-mx-1.5">
        {top.map((p) => {
          const on = p.id === selected;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onSelect(p.id)}
                aria-pressed={on}
                className={cn(
                  "relative flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-xs outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-ring",
                  on && "bg-primary/[0.06] font-semibold",
                )}
              >
                {on && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" />}
                <span aria-hidden className="h-4 w-4 shrink-0 rounded-sm border border-foreground/10" style={{ backgroundColor: def.color(p.value).fill }} />
                <span className="min-w-0 flex-1 truncate" title={`Cabo ${p.cableLabel}, ${p.height} m`}>
                  {p.cableLabel}, {p.height} m
                </span>
                {p.level !== "normal" && <Mark level={p.level} />}
                <span className="whitespace-nowrap font-semibold tabular-nums">
                  {fmtMeasure(measure, p.value)}
                  {unitOf(measure)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** onde cada cabo está, visto de cima; a cor é a pior situação do cabo na medida escolhida */
function TopView({ silo, evaluation, measure, now, selected, onSelect }: Pick<Props, "silo" | "evaluation" | "measure" | "now" | "selected" | "onSelect">) {
  const all = ranked({ silo, evaluation, measure, now });
  const selectedCable = evaluation.points.find((p) => p.id === selected)?.cable;
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold text-muted-foreground">Cabos vistos de cima</h3>
      <svg viewBox="-1.3 -1.3 2.6 2.6" className="mx-auto h-28 w-28" role="img" aria-label="Posição dos cabos vista de cima">
        {/* chapa dupla do silo e o grão dentro */}
        <circle r="1.22" fill="none" stroke="hsl(var(--foreground) / 0.6)" strokeWidth="0.04" />
        <circle r="1.12" className="diagram-grain" stroke="hsl(var(--foreground) / 0.35)" strokeWidth="0.025" />
        {/* eixos de referência, como num desenho de planta */}
        <line x1="-1.12" x2="1.12" y1="0" y2="0" stroke="hsl(var(--foreground) / 0.18)" strokeWidth="0.02" strokeDasharray="0.08 0.05" />
        <line x1="0" x2="0" y1="-1.12" y2="1.12" stroke="hsl(var(--foreground) / 0.18)" strokeWidth="0.02" strokeDasharray="0.08 0.05" />
        {silo.cables.map((cable, c) => {
          const own = evaluation.points.filter((p) => p.cable === c).map((p) => p.id);
          const worst = all.filter((p) => own.includes(p.id) && p.level !== "normal");
          const level = worst.some((p) => p.level === "critico") ? "critico" : worst.length ? "atencao" : undefined;
          const on = selectedCable === c;
          // o cabo todo aponta para o ponto mais quente dele
          const hottest = all.filter((p) => own.includes(p.id)).sort((a, b) => b.value - a.value)[0];
          return (
            <g key={cable.id} role="button" tabIndex={hottest ? 0 : undefined} className={cn(hottest && "cursor-pointer outline-none")} onClick={hottest ? () => onSelect(hottest.id) : undefined} onKeyDown={hottest ? (e) => (e.key === "Enter" || e.key === " ") && onSelect(hottest.id) : undefined} aria-label={`Cabo ${cable.label}${level ? `, ${LEVEL_LABEL[level]}` : ""}`}>
              {on && <circle cx={cable.x} cy={cable.y} r="0.36" fill="none" stroke="hsl(var(--foreground))" strokeWidth="0.05" />}
              <circle cx={cable.x} cy={cable.y} r="0.26" fill={level ? LEVEL_COLOR[level] : "hsl(var(--foreground) / 0.8)"} stroke="hsl(var(--card))" strokeWidth="0.04" />
              <text x={cable.x} y={cable.y + 0.1} textAnchor="middle" fontSize="0.28" fontWeight="700" fill={level === "atencao" ? "#0b0b0b" : "#fff"}>
                {cable.label[0]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PointTable({ silo, evaluation, measure, now }: Pick<Props, "silo" | "evaluation" | "measure" | "now">) {
  const heights = silo.cables[0].points.map((p) => p.height).reverse();
  const def = MEASURES[measure];
  return (
    <>
      <DataTable dense>
        <THead>
          <tr>
            <Th>Altura</Th>
            {silo.cables.map((c) => (
              <Th key={c.id} right>
                {c.label}
              </Th>
            ))}
          </tr>
        </THead>
        <tbody>
          {heights.map((h) => (
            <Tr key={h}>
              <Td className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{h} m</Td>
              {silo.cables.map((cable, c) => {
                const p = evaluation.points.find((q) => q.cable === c && q.height === h)!;
                const value = p.kind === "ok" || p.kind === "defeito" ? measureValue(measure, now, silo, p) : undefined;
                const level = measureLevel(measure, value, p, silo.grain);
                const heat = value !== undefined && p.kind === "ok" && !measureBroken(measure, value) ? def.color(value) : undefined;
                const text =
                  p.kind === "acima-do-grao" ? "–" : p.kind === "mudo" ? "sem sinal" : value === undefined ? def.missing : measureBroken(measure, value) ? "leitura estranha" : `${fmtMeasure(measure, value)}${unitOf(measure)}`;
                return (
                  <Td key={cable.id} num className="whitespace-nowrap">
                    <span className="inline-flex items-center justify-end gap-1.5">
                      {level !== "normal" && <Mark level={level} />}
                      {heat && <span aria-hidden className="h-2.5 w-2.5 rounded-sm border border-foreground/10" style={{ backgroundColor: heat.fill }} />}
                      <span className={cn(p.kind !== "ok" && "text-xs text-muted-foreground")}>{text}</span>
                    </span>
                  </Td>
                );
              })}
            </Tr>
          ))}
        </tbody>
      </DataTable>
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-[11px] text-muted-foreground">
        {measureLimits(measure, silo.grain)
          .map((l) => l.label)
          .join(" · ")}
      </p>
    </>
  );
}

/** a escala de cor e o que cada marca quer dizer */
function Legend({ measure, grain }: { measure: Measure; grain: string }) {
  const def = MEASURES[measure];
  const limits = measureLimits(measure, grain);
  return (
    <div className="text-[11px] text-muted-foreground">
      <span aria-hidden className="block h-2.5 rounded-sm border border-foreground/10" style={{ backgroundImage: def.gradient }} />
      <span className="mt-0.5 flex justify-between tabular-nums">
        <span>
          até {fmtMeasure(measure, def.range[0])}
          {unitOf(measure)}
        </span>
        <span>
          {fmtMeasure(measure, def.range[1])}
          {unitOf(measure)} ou mais
        </span>
      </span>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5">
        <li className="flex items-center gap-1.5">
          <Mark level="atencao" /> Atenção
        </li>
        <li className="flex items-center gap-1.5">
          <Mark level="critico" /> Crítico
        </li>
        <li className="flex items-center gap-1.5">
          <b className="inline-block w-3 text-center">?</b> sem sinal
        </li>
        <li className="flex items-center gap-1.5">
          <b className="inline-block w-3 text-center">–</b> acima do grão
        </li>
      </ul>
      <p className="mt-1.5 border-t border-primary/25 pt-1">{limits.map((l) => l.label).join(" · ")}</p>
    </div>
  );
}

const SiloMap = ({ table, ...props }: Props & { table: boolean }) => {
  const def = MEASURES[props.measure];
  return (
    <Panel icon={def.icon} title={`${def.title} (${def.unit})`} side={props.settings.aerating && <Chip tone="green" icon={Wind}>Aeração ligada</Chip>} bodyClassName={table ? "" : "p-3"}>
      {table ? (
        <PointTable {...props} />
      ) : (
        <div className="grid h-full gap-3 xl:grid-cols-[minmax(0,1fr)_12.5rem]">
          <div className="flex min-w-0 items-center justify-center">
            <SiloDiagram {...props} className="h-auto w-full max-w-[34rem]" />
          </div>
          {/* painel estreito: lista, vista de cima e legenda lado a lado embaixo; painel largo: coluna à direita */}
          <div className="grid grid-cols-2 gap-3 border-t-2 border-primary/35 pt-3 sm:grid-cols-3 sm:[&>*+*]:border-l-2 sm:[&>*+*]:border-primary/35 sm:[&>*+*]:pl-3 xl:flex xl:flex-col xl:justify-between xl:border-l-2 xl:border-t-0 xl:pl-3 xl:pt-0 xl:[&>*+*]:border-l-0 xl:[&>*+*]:pl-0">
            <TopList {...props} />
            <div className="xl:border-t-2 xl:border-primary/35 xl:pt-2">
              <TopView {...props} />
            </div>
            <div className="col-span-full border-t-2 border-primary/35 pt-2 sm:col-span-1 sm:border-t-0 sm:pt-0 xl:border-t-2 xl:pt-2">
              <Legend measure={props.measure} grain={props.silo.grain} />
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
};

export default SiloMap;
