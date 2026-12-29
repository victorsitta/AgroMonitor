import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownUp, Copy, Download, Eye, MoreVertical, RotateCcw, SlidersHorizontal, Truck, Wind } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { markSeen, reopenAlert } from "@/components/alerts/CareButton";
import type { Silo } from "@/data/siloData";
import type { AlertItem } from "@/lib/alerts";
import { downloadCsv } from "@/lib/csv";
import { describe, LEVEL_LABEL, situationOf, type Evaluation } from "@/lib/siloRules";
import { updateSilo, type SiloSettings } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import SiloDialog from "./SiloDialog";
import { fmt, SOFT_HOVER, SOFT_ITEMS } from "./ui";

interface Props {
  silo: Silo;
  settings: SiloSettings;
  evaluation: Evaluation;
  /** o aviso deste silo em tela, para "Marcar como visto" e "Reabrir" */
  alert?: AlertItem;
  className?: string;
}

/** texto pronto para colar numa conversa */
function summary({ silo, settings, evaluation }: Props) {
  const { title, detail, steps } = describe(evaluation, settings.state);
  const situation = situationOf(evaluation, settings.state);
  const level = situation === "vazio" || situation === "sem-medicao" ? "" : ` [${LEVEL_LABEL[situation]}]`;
  return [
    `${silo.name}, ${silo.grain}${level}`,
    `${title}. ${detail}`,
    ...(steps.length ? ["O que fazer:", ...steps.map((s, i) => `${i + 1}. ${s}`)] : []),
    "(dados de exemplo)",
  ].join("\n");
}

async function copy(props: Props) {
  try {
    await navigator.clipboard.writeText(summary(props));
    toast.success("Aviso copiado", { description: "Cole na conversa de quem vai cuidar." });
  } catch {
    toast.error("O navegador não deixou copiar.");
  }
}

function download({ silo, evaluation }: Props) {
  const rows = evaluation.points.map((p) => {
    const measured = p.kind === "ok" || p.kind === "defeito";
    const status = p.kind === "acima-do-grao" ? "acima do grão" : p.kind === "mudo" ? "sem sinal" : LEVEL_LABEL[p.level];
    return [p.cableLabel, p.height, measured ? fmt(p.value) : "", measured ? fmt(p.value24h) : "", measured ? fmt(p.value7d) : "", status];
  });
  downloadCsv(`${silo.id}-leituras-exemplo`, ["Cabo", "Altura (m)", "Agora (°C)", "Há 24 h (°C)", "Há 7 dias (°C)", "Situação"], rows);
}

/** as ações menos usadas do silo, iguais em todas as telas */
const SiloMenu = (props: Props) => {
  const { silo, settings, alert, className } = props;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const fumigating = settings.state === "expurgo";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className={cn("h-8 w-8 shrink-0 text-muted-foreground", SOFT_HOVER, className)} aria-label={`Mais ações do ${silo.name}`}>
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={cn("w-60 [&_svg]:mr-2.5 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-muted-foreground", SOFT_ITEMS)}>
          {alert?.status === "aberto" && (
            <>
              <DropdownMenuItem onSelect={() => markSeen(alert)}>
                <Eye /> Marcar aviso como visto
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {alert?.status === "resolvido" && alert.active && (
            <>
              <DropdownMenuItem onSelect={() => reopenAlert(alert)}>
                <RotateCcw /> Reabrir aviso
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onSelect={() => setEditing(true)}>
            <SlidersHorizontal /> Atualizar estado e nível
          </DropdownMenuItem>
          <DropdownMenuItem disabled={fumigating} onSelect={() => updateSilo(silo.id, { aerating: !settings.aerating })}>
            <Wind />
            {fumigating ? "Aeração bloqueada no expurgo" : settings.aerating ? "Marcar aeração desligada" : "Marcar aeração ligada"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate(`/dashboard/shipping?novo=1&silo=${silo.id}`)}>
            <Truck /> Planejar carga deste silo
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate(`/dashboard/stock?novo=1&silo=${silo.id}`)}>
            <ArrowDownUp /> Registrar entrada ou saída
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => copy(props)}>
            <Copy /> Copiar aviso
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => download(props)}>
            <Download /> Baixar leituras
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SiloDialog silo={silo} open={editing} onOpenChange={setEditing} />
    </>
  );
};

export default SiloMenu;
