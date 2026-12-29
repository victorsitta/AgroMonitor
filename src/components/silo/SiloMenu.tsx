import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownUp, Copy, Download, Eye, RotateCcw, SlidersHorizontal, Truck, Wind } from "lucide-react";
import { toast } from "sonner";
import MoreMenu, { type MenuItem } from "@/components/app/MoreMenu";
import { markSeen, reopenAlert } from "@/components/alerts/CareButton";
import { pointReading, type Silo } from "@/data/siloData";
import type { AlertItem } from "@/lib/alerts";
import { downloadCsv } from "@/lib/csv";
import { describe, LEVEL_LABEL, situationOf, type Evaluation } from "@/lib/siloRules";
import { updateSilo, type SiloSettings } from "@/lib/siloStore";
import SiloDialog from "./SiloDialog";
import { fmt } from "./ui";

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
  const now = Date.now();
  const rows = evaluation.points.map((p) => {
    const measured = p.kind === "ok" || p.kind === "defeito";
    const status = p.kind === "acima-do-grao" ? "acima do grão" : p.kind === "mudo" ? "sem sinal" : LEVEL_LABEL[p.level];
    const reading = pointReading(now, silo, p.cable, p.index);
    return [
      p.cableLabel,
      p.height,
      measured ? fmt(p.value) : "",
      measured ? fmt(p.value24h) : "",
      measured ? fmt(p.value7d) : "",
      measured && reading.moisture !== undefined ? fmt(reading.moisture) : "",
      measured && reading.co2 !== undefined ? reading.co2 : "",
      status,
    ];
  });
  downloadCsv(`${silo.id}-leituras-exemplo`, ["Cabo", "Altura (m)", "Agora (°C)", "Há 24 h (°C)", "Há 7 dias (°C)", "Umidade (%)", "CO₂ (ppm)", "Situação"], rows);
}

/** as ações menos usadas do silo, iguais em todas as telas: o mesmo menu de 3 pontinhos da plataforma */
const SiloMenu = (props: Props) => {
  const { silo, settings, alert, className } = props;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const fumigating = settings.state === "expurgo";

  const items: (MenuItem | "sep")[] = [
    ...(alert?.status === "aberto" ? [{ label: "Marcar aviso como visto", icon: Eye, onSelect: () => markSeen(alert) } as MenuItem, "sep" as const] : []),
    ...(alert?.status === "resolvido" && alert.active ? [{ label: "Reabrir aviso", icon: RotateCcw, onSelect: () => reopenAlert(alert) } as MenuItem, "sep" as const] : []),
    { label: "Atualizar estado e nível", icon: SlidersHorizontal, onSelect: () => setEditing(true) },
    {
      label: fumigating ? "Aeração bloqueada no expurgo" : settings.aerating ? "Marcar aeração desligada" : "Marcar aeração ligada",
      icon: Wind,
      disabled: fumigating,
      onSelect: () => updateSilo(silo.id, { aerating: !settings.aerating }),
    },
    "sep",
    { label: "Planejar carga deste silo", icon: Truck, onSelect: () => navigate(`/dashboard/shipping?novo=1&silo=${silo.id}`) },
    { label: "Registrar entrada ou saída", icon: ArrowDownUp, onSelect: () => navigate(`/dashboard/stock?novo=1&silo=${silo.id}`) },
    "sep",
    { label: "Copiar aviso", icon: Copy, onSelect: () => copy(props) },
    { label: "Baixar leituras", icon: Download, onSelect: () => download(props) },
  ];

  return (
    <>
      <MoreMenu items={items} title={silo.name} label={`Mais ações do ${silo.name}`} className={className} />
      <SiloDialog silo={silo} open={editing} onOpenChange={setEditing} />
    </>
  );
};

export default SiloMenu;
