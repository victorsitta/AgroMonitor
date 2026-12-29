import { useMemo, useSyncExternalStore } from "react";
import { Wind } from "lucide-react";
import { measuredAir, silosVersion, subscribeSilos, type MeasuredAir, type Silo } from "@/data/siloData";
import Panel from "./Panel";
import { fmt, Spark } from "./ui";

const TILES: { name: string; key: "co2" | "tempIn" | "humIn" | "tempOut"; unit: string; digits: number; pad: number }[] = [
  { name: "CO₂ no topo", key: "co2", unit: "ppm", digits: 0, pad: 40 },
  { name: "Ar dentro", key: "tempIn", unit: "°C", digits: 1, pad: 3 },
  { name: "Umidade dentro", key: "humIn", unit: "%", digits: 0, pad: 8 },
  { name: "Ar fora", key: "tempOut", unit: "°C", digits: 1, pad: 3 },
];

/** o ar agora e a forma das últimas 48 horas; a escala completa está no Histórico */
const AirNow = ({ silo, now }: { silo: Silo; now: number }) => {
  // leituras chegando do banco mudam a versão: o gráfico se refaz
  const version = useSyncExternalStore(subscribeSilos, silosVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const samples = useMemo(() => Array.from({ length: 25 }, (_, i) => measuredAir(now, silo, (24 - i) * 2)).filter((s): s is MeasuredAir => s !== undefined), [silo, now, version]);
  const last = samples[samples.length - 1];
  return (
    <Panel icon={Wind} title="Ar agora" side={last && <span className="text-xs text-muted-foreground">últimas 48 h</span>} bodyClassName="">
      {!last ? (
        <p className="px-3 py-4 text-sm text-muted-foreground">A central ainda não mediu o ar deste silo.</p>
      ) : (
        <ul className="grid grid-cols-2 [&>li:nth-child(even)]:border-l-2 [&>li:nth-child(n+3)]:border-t-2 [&>li]:border-primary/35">
          {TILES.map(({ name, key, unit, digits, pad }) => {
            const values = samples.map((s) => s[key]);
            return (
              <li key={key} className="flex items-end justify-between gap-2 px-3 py-2">
                <p className="whitespace-nowrap leading-tight">
                  <span className="block text-xs text-muted-foreground">{name}</span>
                  <span className="text-base font-semibold">
                    {fmt(last[key], digits)} <span className="text-xs font-normal">{unit}</span>
                  </span>
                </p>
                {values.length > 1 && <Spark values={values} low={Math.min(...values) - pad} high={Math.max(...values) + pad} color="#257de0" className="h-8 min-w-0 flex-1" />}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

export default AirNow;
