import { useMemo } from "react";
import { CloudSun, Droplets, Thermometer } from "lucide-react";
import Panel from "@/components/silo/Panel";
import { fmt, Spark } from "@/components/silo/ui";
import { airSample, silos } from "@/data/siloData";

/** o ar de fora agora e nas últimas 24 h: é com ele que se decide a aeração */
const OutsideAir = ({ now }: { now: number }) => {
  const day = useMemo(() => Array.from({ length: 25 }, (_, i) => airSample(now, silos[0], 24 - i)), [now]);
  const last = day[day.length - 1];
  const temps = day.map((d) => d.tempOut);
  const hums = day.map((d) => d.humOut);
  const rows = [
    { icon: Thermometer, name: "Temperatura", value: `${fmt(last.tempOut)} °C`, values: temps, range: `${fmt(Math.min(...temps), 0)} a ${fmt(Math.max(...temps), 0)} °C`, pad: 2 },
    { icon: Droplets, name: "Umidade", value: `${last.humOut} %`, values: hums, range: `${Math.min(...hums)} a ${Math.max(...hums)} %`, pad: 6 },
  ];
  return (
    <Panel icon={CloudSun} title="Ar de fora" side={<span className="text-xs text-muted-foreground">últimas 24 h</span>} className="flex-1" bodyClassName="px-3 py-2">
      <ul className="grid h-full grid-cols-2 divide-x-2 divide-primary/35 [&>li+li]:pl-3 [&>li]:pr-3">
        {rows.map(({ icon: Icon, name, value, values, range, pad }) => (
          <li key={name}>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Icon className="h-3.5 w-3.5" aria-hidden /> {name}
            </p>
            <p className="text-lg font-semibold leading-tight">{value}</p>
            <Spark values={values} low={Math.min(...values) - pad} high={Math.max(...values) + pad} color="#257de0" className="h-9 w-full" />
            <p className="text-xs text-muted-foreground">{range}</p>
          </li>
        ))}
      </ul>
    </Panel>
  );
};

export default OutsideAir;
