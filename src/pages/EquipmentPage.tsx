/**
 * Equipamentos: a central, o módulo de cada silo, os sensores que pararam
 * e o que fazer. Tudo de exemplo; o suporte é o caminho para o que a tela não resolve.
 */
import { useState } from "react";
import { Download, MessageCircle, Send } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import CalibrationPanel from "@/components/equipment/CalibrationPanel";
import GatewayPanel from "@/components/equipment/GatewayPanel";
import HelpPanel from "@/components/equipment/HelpPanel";
import NodesTable from "@/components/equipment/NodesTable";
import ProblemSensors from "@/components/equipment/ProblemSensors";
import { sensorRow } from "@/components/equipment/sensors";
import { sendTestAlert } from "@/components/equipment/testAlert";
import { WHATSAPP } from "@/components/landing/company";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { nodes } from "@/data/equipment";
import { downloadCsv } from "@/lib/csv";
import { useSettings } from "@/lib/settingsStore";
import { useSiloItems, type SiloItem } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

function downloadSensors(items: SiloItem[], now: number) {
  const rows = items.flatMap((item) => {
    const node = nodes.find((n) => n.siloId === item.silo.id);
    return item.evaluation.points.map((p) => sensorRow(item, node?.id ?? "", p, now));
  });
  downloadCsv("sensores-exemplo", ["Silo", "Módulo", "Cabo", "Altura (m)", "Temperatura", "Umidade", "Última leitura"], rows);
}

const EquipmentPage = () => {
  usePageTitle("Equipamentos");
  const [now] = useState(() => Date.now());
  const items = useSiloItems(now);
  const { contacts } = useSettings();

  return (
    <div className="space-y-3">
      <PageHeader
        title="Equipamentos"
        description="A central, o módulo de cada silo, os cabos e os sensores: o que está enviando e o que precisa de atenção."
        actions={
          <>
            <Button asChild size="sm" className="h-8">
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle /> Falar com o suporte
              </a>
            </Button>
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => sendTestAlert(contacts)}>
              <Send /> Testar aviso
            </Button>
            <MoreMenu items={[{ label: "Baixar lista de sensores (CSV)", icon: Download, onSelect: () => downloadSensors(items, now) }]} />
          </>
        }
      />
      <GatewayPanel items={items} contacts={contacts.length} now={now} />
      <NodesTable items={items} />
      <ProblemSensors items={items} now={now} />
      <CalibrationPanel items={items} now={now} />
      <HelpPanel />
      <p className="text-xs text-muted-foreground">Equipamento de exemplo: sinal, bateria e calibrações são ilustrativos.</p>
    </div>
  );
};

export default EquipmentPage;
