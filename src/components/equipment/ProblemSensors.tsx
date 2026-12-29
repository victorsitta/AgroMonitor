/** sensores mudos ou com leitura estranha, com o que fazer em cada um */
import { Link } from "react-router-dom";
import { CheckCircle2, Unplug } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Panel from "@/components/silo/Panel";
import { ago, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { SiloItem } from "@/lib/siloStore";
import { problemPoints } from "./sensors";

const ProblemSensors = ({ items }: { items: SiloItem[] }) => {
  const problems = problemPoints(items);
  return (
    <Panel icon={Unplug} title="Sensores com problema" side={<span className="text-xs text-muted-foreground">{problems.length}</span>} bodyClassName="">
      {problems.length === 0 ? (
        <Empty icon={CheckCircle2} title="Todos os sensores enviando" text="Nenhum cabo mudo e nenhuma leitura estranha agora." />
      ) : (
        <ul className="divide-y divide-primary/25">
          {problems.map(({ item, point, what, advice }) => (
            <li key={point.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{item.silo.name}</span>
                  <span className="text-muted-foreground">
                    Cabo {point.cableLabel}, {point.height} m
                  </span>
                  <Chip tone={point.kind === "defeito" ? "red" : "amber"}>{what}</Chip>
                  <span className="text-xs text-muted-foreground">desde {ago(point.ageMin)}</span>
                </p>
                <p className="text-xs text-muted-foreground">{advice}.</p>
              </div>
              <Button asChild size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`}>
                <Link to={`/dashboard/silos/${item.silo.id}?ponto=${point.id}`}>Ver no silo</Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default ProblemSensors;
