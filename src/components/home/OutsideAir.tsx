import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CloudSun, Droplets, Thermometer } from "lucide-react";
import Panel from "@/components/silo/Panel";
import { fmt, Spark } from "@/components/silo/ui";
import { airSample, HOUR, silos } from "@/data/siloData";
import { useWeather, weatherAt, weatherSourceLabel } from "@/lib/weather";

/** o ar de fora agora e nas últimas 24 h: é com ele que se decide a aeração. Previsão real quando a fazenda tem lugar. */
const OutsideAir = ({ now }: { now: number }) => {
  const weather = useWeather();
  const { forecast } = weather;
  const day = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => {
        const hoursAgo = 24 - i;
        const real = weatherAt(forecast, now - hoursAgo * HOUR);
        if (real) return { tempOut: real.temp, humOut: real.hum };
        const sample = airSample(now, silos[0], hoursAgo);
        return { tempOut: sample.tempOut, humOut: sample.humOut };
      }),
    [now, forecast],
  );
  const last = day[day.length - 1];
  const temps = day.map((d) => d.tempOut);
  const hums = day.map((d) => d.humOut);
  const rows = [
    { icon: Thermometer, name: "Temperatura", value: `${fmt(last.tempOut)} °C`, values: temps, range: `${fmt(Math.min(...temps), 0)} a ${fmt(Math.max(...temps), 0)} °C`, pad: 2 },
    { icon: Droplets, name: "Umidade", value: `${Math.round(last.humOut)} %`, values: hums, range: `${Math.round(Math.min(...hums))} a ${Math.round(Math.max(...hums))} %`, pad: 6 },
  ];
  const real = weather.status === "ok" && Boolean(forecast);
  return (
    <Panel icon={CloudSun} title="Ar de fora" side={<span className="text-xs text-muted-foreground">últimas 24 h</span>} className="flex-1" bodyClassName="flex flex-col px-3 py-2">
      <ul className="grid flex-1 grid-cols-2 divide-x-2 divide-primary/35 [&>li+li]:pl-3 [&>li]:pr-3">
        {rows.map(({ icon: Icon, name, value, values, range, pad }) => (
          <li key={name}>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Icon className="h-3.5 w-3.5" aria-hidden /> {name}
            </p>
            <p className="whitespace-nowrap text-lg font-semibold leading-tight tabular-nums">{value}</p>
            <Spark values={values} low={Math.min(...values) - pad} high={Math.max(...values) + pad} color="#257de0" className="h-9 w-full" />
            <p className="text-xs text-muted-foreground">{range}</p>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 border-t border-primary/25 pt-1 text-[11px] text-muted-foreground">
        {real ? (
          weatherSourceLabel(weather)
        ) : (
          <>
            {weatherSourceLabel(weather).replace(" · defina o lugar em Configurações", "")}
            {weather.status === "sem-local" && (
              <>
                {" · "}
                <Link to="/dashboard/settings?aba=fazenda" className="font-medium text-primary hover:underline">
                  defina o lugar da fazenda
                </Link>
              </>
            )}
          </>
        )}
      </p>
    </Panel>
  );
};

export default OutsideAir;
