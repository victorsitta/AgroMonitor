/**
 * Uma linha da lista detalhada de silos no Início: situação, ponto mais quente, tendência
 * de 7 dias, quantidade e estado. Toda a linha abre o silo; o menu fica à parte.
 */
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ban, ChevronRight, Wind } from "lucide-react";
import Chip from "@/components/app/Chip";
import { Td, Tr } from "@/components/app/Table";
import SiloMenu from "@/components/silo/SiloMenu";
import { fmt, GrainChip, SituationBadge, Spark } from "@/components/silo/ui";
import { pointReading, STATE_LABEL } from "@/data/siloData";
import { limitsFor, tonsAt, type SiloItem } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

const SiloRow = ({ item, now }: { item: SiloItem; now: number }) => {
  const navigate = useNavigate();
  const { silo, settings, evaluation, situation } = item;
  const { state, aerating } = settings;
  const { hottest } = evaluation;
  const tons = tonsAt(silo, settings);
  const pct = Math.round((tons / silo.capacityT) * 100);
  const week = hottest ? hottest.value - hottest.value7d : 0;
  const trend = useMemo(
    () => hottest && Array.from({ length: 29 }, (_, i) => pointReading(now, silo, hottest.cable, hottest.index, (28 - i) * 6).value),
    [silo, hottest, now],
  );
  const to = `/dashboard/silos/${silo.id}`;
  return (
    <Tr onClick={() => navigate(to)} className="group">
      <Td className="whitespace-nowrap">
        <span className="flex items-center gap-2">
          <GrainChip grain={silo.grain} className="h-6 w-6" />
          <span className="min-w-0 leading-tight">
            <Link to={to} className="block font-semibold outline-none hover:text-primary focus-visible:underline" onClick={(e) => e.stopPropagation()}>
              {silo.name}
            </Link>
            <span className="block text-xs text-muted-foreground">{silo.grain}</span>
          </span>
        </span>
      </Td>
      <Td>
        <SituationBadge situation={situation} />
      </Td>
      <Td num className="whitespace-nowrap">
        {hottest ? (
          <span className="font-semibold">
            {fmt(hottest.value)} <span className="text-xs font-medium text-muted-foreground">°C</span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{state === "vazio" ? "sem grão" : "sem leitura"}</span>
        )}
      </Td>
      <Td className="max-md:hidden">
        {hottest && trend ? (
          <span className="flex items-center gap-2">
            <Spark values={trend} low={18} high={36} limit={limitsFor(silo.grain).attention} className="h-8 w-24 shrink-0" />
            <span className={cn("whitespace-nowrap text-xs tabular-nums", Math.abs(week) >= 2 ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {Math.abs(week) < 0.05 ? "igual" : `${week > 0 ? "+" : ""}${fmt(week)} °C`}
            </span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">–</span>
        )}
      </Td>
      <Td className="whitespace-nowrap">
        <span className="flex items-center gap-2">
          <span aria-hidden className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted sm:block">
            <span className="block h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
          </span>
          <span className="tabular-nums">
            <b className="font-semibold">{tons.toLocaleString("pt-BR")}</b> <span className="text-xs text-muted-foreground">de {silo.capacityT.toLocaleString("pt-BR")} t</span>
          </span>
        </span>
      </Td>
      <Td className="max-lg:hidden">
        <span className="flex flex-wrap items-center gap-1">
          {state === "expurgo" ? (
            <Chip tone="red" icon={Ban}>
              Em expurgo
            </Chip>
          ) : (
            state !== "armazenando" && <Chip tone={state === "manutencao" ? "amber" : "slate"}>{STATE_LABEL[state]}</Chip>
          )}
          {aerating && (
            <Chip tone="green" icon={Wind}>
              Aerando
            </Chip>
          )}
          {state === "armazenando" && !aerating && <span className="text-xs text-muted-foreground">Armazenando</span>}
        </span>
      </Td>
      <Td right className="whitespace-nowrap">
        <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <SiloMenu silo={silo} settings={settings} evaluation={evaluation} className="h-7 w-7" />
          <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-colors group-hover:text-primary" aria-hidden />
        </span>
      </Td>
    </Tr>
  );
};

export default SiloRow;
