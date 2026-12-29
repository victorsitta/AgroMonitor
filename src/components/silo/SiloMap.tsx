import { Thermometer, Wind } from "lucide-react";
import Chip from "@/components/app/Chip";
import type { Silo } from "@/data/siloData";
import type { Evaluation } from "@/lib/siloRules";
import { LEVEL_LABEL } from "@/lib/siloRules";
import type { SiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import Panel from "./Panel";
import SiloDiagram from "./SiloDiagram";
import { fmt, heatColor, HEAT_GRADIENT, HEAT_RANGE, LEVEL_COLOR, Mark } from "./ui";

interface Props {
  silo: Silo;
  settings: Pick<SiloSettings, "level" | "state" | "aerating">;
  evaluation: Evaluation;
  selected?: string;
  onSelect: (id: string) => void;
}

/** os pontos que mais importam, para achar sem procurar no desenho */
function Hottest({ silo, evaluation, selected, onSelect }: Omit<Props, "settings">) {
  const top = evaluation.points.filter((p) => p.kind === "ok").sort((a, b) => b.value - a.value).slice(0, Math.min(8, Math.max(5, silo.cables[0].points.length)));
  if (!top.length) return null;
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold text-muted-foreground">Mais quentes</h3>
      <ul>
        {top.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(p.id)}
              aria-pressed={p.id === selected}
              className={cn(
                "flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                p.id === selected && "bg-muted font-semibold",
              )}
            >
              <span aria-hidden className="h-4 w-4 shrink-0 rounded" style={{ backgroundColor: heatColor(p.value).fill }} />
              <span className="flex-1">
                {p.cableLabel}, {p.height} m
              </span>
              {p.level !== "normal" && <Mark level={p.level} />}
              <span className="font-semibold tabular-nums">{fmt(p.value)}°</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** onde cada cabo está, visto de cima */
function TopView({ silo, evaluation }: Pick<Props, "silo" | "evaluation">) {
  return (
    <figure className="text-center">
      <svg viewBox="-1.3 -1.3 2.6 2.6" className="mx-auto h-24 w-24" role="img" aria-label="Posição dos cabos vista de cima">
        <circle r="1.2" fill="hsl(var(--muted))" stroke="hsl(var(--foreground) / 0.5)" strokeWidth="0.05" />
        <circle r="1.05" fill="#efe3cf" />
        {silo.cables.map((cable, c) => {
          const worst = evaluation.points.filter((p) => p.cable === c && p.level !== "normal");
          const level = worst.some((p) => p.level === "critico") ? "critico" : worst.length ? "atencao" : undefined;
          return (
            <g key={cable.id}>
              <circle cx={cable.x} cy={cable.y} r="0.24" fill={level ? LEVEL_COLOR[level] : "hsl(var(--foreground))"} />
              <text x={cable.x} y={cable.y + 0.1} textAnchor="middle" fontSize="0.28" fontWeight="700" fill={level === "atencao" ? "#0b0b0b" : "#fff"}>
                {cable.label[0]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[11px] text-muted-foreground">Cabos vistos de cima</figcaption>
    </figure>
  );
}

function PointTable({ silo, evaluation }: Pick<Props, "silo" | "evaluation">) {
  const heights = silo.cables[0].points.map((p) => p.height).reverse();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="border-b-2 border-primary/40 text-left text-muted-foreground">
            <th className="py-1.5 pr-3 font-medium">Altura</th>
            {silo.cables.map((c) => (
              <th key={c.id} className="px-2 py-1.5 text-right font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {heights.map((h) => (
            <tr key={h} className="border-b border-primary/35 last:border-0">
              <th className="py-1.5 pr-3 text-left font-normal text-muted-foreground">{h} m</th>
              {silo.cables.map((cable, c) => {
                const p = evaluation.points.find((q) => q.cable === c && q.height === h)!;
                return (
                  <td key={cable.id} className="px-2 py-1.5 text-right">
                    {p.kind === "acima-do-grao" ? "–" : p.kind === "mudo" ? "sem sinal" : `${fmt(p.value)}°`}
                    {p.level !== "normal" && <span className="block text-[11px] font-semibold">{LEVEL_LABEL[p.level]}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SiloMap = ({ table, ...props }: Props & { table: boolean }) => (
  <Panel icon={Thermometer} title="Temperatura do grão (°C)" side={props.settings.aerating && <Chip tone="green" icon={Wind}>Aeração ligada</Chip>}>
    {table ? (
      <PointTable {...props} />
    ) : (
      <div className="grid h-full gap-3 sm:grid-cols-[1fr_12rem]">
        <div className="flex items-center justify-center">
          <SiloDiagram {...props} className="w-full max-w-[26rem]" />
        </div>
        <div className="grid grid-cols-2 content-between gap-3 sm:grid-cols-1 sm:border-l-2 sm:border-primary/35 sm:pl-3">
          <Hottest silo={props.silo} evaluation={props.evaluation} selected={props.selected} onSelect={props.onSelect} />
          <TopView silo={props.silo} evaluation={props.evaluation} />
          <div className="col-span-full border-t-2 border-primary/35 pt-2 text-[11px] text-muted-foreground">
            <span aria-hidden className="block h-2.5 rounded-sm" style={{ backgroundImage: HEAT_GRADIENT }} />
            <span className="flex justify-between tabular-nums">
              <span>até {HEAT_RANGE[0]}°</span>
              <span>{HEAT_RANGE[1]}° ou mais</span>
            </span>
            <ul className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              <li className="flex items-center gap-1"><Mark level="atencao" /> Atenção</li>
              <li className="flex items-center gap-1"><Mark level="critico" /> Crítico</li>
              <li><b className="inline-block w-3 text-center">?</b> sem sinal</li>
              <li><b className="inline-block w-3 text-center">–</b> acima do grão</li>
            </ul>
          </div>
        </div>
      </div>
    )}
  </Panel>
);

export default SiloMap;
