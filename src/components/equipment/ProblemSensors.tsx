/** sensores mudos ou com leitura estranha, com o que fazer em cada um */
import { Link } from "react-router-dom";
import { CheckCircle2, Droplets, Eye, MessageCircle, Thermometer, Unplug } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import { WHATSAPP } from "@/components/landing/company";
import Panel from "@/components/silo/Panel";
import { ago, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { SiloItem } from "@/lib/siloStore";
import { problemPoints } from "./sensors";

const ProblemSensors = ({ items, now = Date.now() }: { items: SiloItem[]; now?: number }) => {
  const problems = problemPoints(items, now);
  return (
    <Panel
      icon={Unplug}
      title="Sensores com problema"
      side={
        problems.length ? (
          <Chip tone="amber">{problems.length === 1 ? "1 sensor" : `${problems.length} sensores`}</Chip>
        ) : (
          <span className="text-xs text-muted-foreground">nenhum agora</span>
        )
      }
      bodyClassName=""
    >
      {problems.length === 0 ? (
        <Empty icon={CheckCircle2} title="Todos os sensores enviando" text="Nenhum cabo mudo e nenhuma leitura estranha agora." />
      ) : (
        <ul className="divide-y divide-primary/25">
          {problems.map(({ item, point, sensor, what, advice, reading }) => {
            const Icon = sensor === "umidade" ? Droplets : Thermometer;
            const to = `/dashboard/silos/${item.silo.id}?ponto=${point.id}${sensor === "umidade" ? "&medida=moisture" : ""}`;
            return (
              <li key={`${point.id}-${sensor}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-sm">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 basis-56">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold">{item.silo.name}</span>
                    <span className="whitespace-nowrap text-muted-foreground">
                      cabo {point.cableLabel}, {point.height} m · {sensor}
                    </span>
                    <Chip tone={reading ? "red" : "amber"}>{what}</Chip>
                    <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{reading ? `marca ${reading}` : `desde ${ago(point.ageMin)}`}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{advice}.</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button asChild size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`}>
                    <Link to={to}>
                      <Eye /> Ver no silo
                    </Link>
                  </Button>
                  <MoreMenu
                    title={`${item.silo.name} · cabo ${point.cableLabel}, ${point.height} m`}
                    label={`Mais ações do sensor do ${item.silo.name}`}
                    className="h-7 w-7"
                    items={[{ label: "Falar com o suporte", icon: MessageCircle, href: `https://wa.me/${WHATSAPP}` }]}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

export default ProblemSensors;
