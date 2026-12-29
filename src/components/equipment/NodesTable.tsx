/** um módulo por silo: o que ele está enviando e como está a bateria */
import { Link } from "react-router-dom";
import { AlertTriangle, Check, RadioTower } from "lucide-react";
import Chip from "@/components/app/Chip";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { ago, GrainChip } from "@/components/silo/ui";
import { batteryLabel, nodes, signalLabel } from "@/data/equipment";
import type { SiloItem } from "@/lib/siloStore";
import { batteryTone, sendingCount } from "./sensors";

const NodesTable = ({ items }: { items: SiloItem[] }) => {
  const rows = nodes.flatMap((node) => {
    const item = items.find((i) => i.silo.id === node.siloId);
    return item ? [{ node, item, ...sendingCount(item) }] : [];
  });
  return (
    <Panel icon={RadioTower} title="Módulos por silo" side={<span className="text-xs text-muted-foreground">{rows.length}</span>} bodyClassName="">
      <DataTable>
        <THead>
          <tr>
            <Th>Silo</Th>
            <Th>Módulo</Th>
            <Th right>Cabos</Th>
            <Th right>Sensores</Th>
            <Th right>Enviando</Th>
            <Th>Bateria</Th>
            <Th>Sinal</Th>
            <Th>Último contato</Th>
            <Th>Situação</Th>
          </tr>
        </THead>
        <tbody>
          {rows.map(({ node, item, sending, total }) => {
            const lowBattery = node.battery < 50;
            const ok = sending === total && !lowBattery;
            return (
              <Tr key={node.id}>
                <Td>
                  <Link to={`/dashboard/silos/${item.silo.id}`} className="flex items-center gap-2 font-medium text-primary hover:underline">
                    <GrainChip grain={item.silo.grain} /> {item.silo.name}
                  </Link>
                </Td>
                <Td className="font-mono text-xs">{node.id}</Td>
                <Td num>{node.cables}</Td>
                <Td num>{node.sensors}</Td>
                <Td num>
                  <span className={sending < total ? "font-semibold" : undefined}>
                    {sending} de {total}
                  </span>
                </Td>
                <Td>
                  <Chip tone={batteryTone(node.battery)}>
                    {node.battery} % · {batteryLabel(node.battery)}
                  </Chip>
                </Td>
                <Td className="whitespace-nowrap">
                  {signalLabel(node.signalDbm)} <span className="text-xs text-muted-foreground tabular-nums">−{Math.abs(node.signalDbm)} dBm</span>
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{ago(node.lastSeenMin)}</Td>
                <Td>
                  {ok ? (
                    <Chip tone="green" icon={Check}>OK</Chip>
                  ) : (
                    <Chip tone="amber" icon={AlertTriangle} title={lowBattery ? "Bateria baixa" : "Sensor sem enviar"}>
                      Ver
                    </Chip>
                  )}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </DataTable>
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">"Ver": algum sensor parou de enviar ou a bateria do módulo está abaixo de 50 %.</p>
    </Panel>
  );
};

export default NodesTable;
