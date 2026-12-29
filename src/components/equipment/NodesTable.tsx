/** um módulo por silo: o que ele está enviando e como está a bateria; a linha abre o silo */
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Check, Eye, Gauge, MessageCircle, RadioTower } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { WHATSAPP } from "@/components/landing/company";
import Panel from "@/components/silo/Panel";
import { ago, GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { batteryLabel, nodes, signalLabel } from "@/data/equipment";
import type { SiloItem } from "@/lib/siloStore";
import { batteryTone, fmtDbm, sendingCount } from "./sensors";

const NodesTable = ({ items }: { items: SiloItem[] }) => {
  const navigate = useNavigate();
  const rows = useMemo(
    () =>
      nodes.flatMap((node) => {
        const item = items.find((i) => i.silo.id === node.siloId);
        if (!item) return [];
        const { sending, total } = sendingCount(item);
        const lowBattery = node.battery < 50;
        return [{ node, item, sending, total, lowBattery, ok: sending === total && !lowBattery }];
      }),
    [items],
  );
  const pager = usePager(rows, 10, rows.length);
  const problems = rows.filter((r) => !r.ok).length;

  const statusChip = (ok: boolean, lowBattery: boolean, sending: number, total: number) =>
    ok ? (
      <Chip tone="green" icon={Check}>
        Tudo certo
      </Chip>
    ) : (
      <Chip tone="amber" icon={AlertTriangle}>
        {sending < total ? `${total - sending} ${total - sending === 1 ? "sensor mudo" : "sensores mudos"}` : lowBattery ? "Bateria baixa" : "Ver"}
      </Chip>
    );

  const actions = (siloId: string, siloName: string) => (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      <Button asChild size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`}>
        <Link to={`/dashboard/silos/${siloId}`}>
          <Eye /> Ver silo
        </Link>
      </Button>
      <MoreMenu
        title={siloName}
        label={`Mais ações do ${siloName}`}
        className="h-7 w-7"
        items={[
          { label: "Ver CO₂ do silo", icon: Gauge, to: `/dashboard/silos/${siloId}?medida=co2` },
          "sep",
          { label: "Falar com o suporte", icon: MessageCircle, href: `https://wa.me/${WHATSAPP}` },
        ]}
      />
    </div>
  );

  return (
    <Panel
      icon={RadioTower}
      title="Módulos por silo"
      side={
        problems ? (
          <Chip tone="amber" icon={AlertTriangle}>
            {problems === 1 ? "1 para ver" : `${problems} para ver`}
          </Chip>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">{rows.length} módulos, todos certos</span>
        )
      }
      bodyClassName=""
    >
      {rows.length === 0 ? (
        <Empty icon={RadioTower} title="Nenhum módulo" text="Cadastre um silo em Configurações: o módulo aparece aqui." />
      ) : (
        <>
          {/* celular: um cartão por módulo, sem rolar de lado */}
          <ul className="divide-y divide-primary/25 md:hidden">
            {pager.slice.map(({ node, item, sending, total, lowBattery, ok }) => (
              <li key={node.id} className="px-3 py-2">
                <div className="flex items-start gap-2">
                  <GrainChip grain={item.silo.grain} className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.silo.name}</span>
                      {statusChip(ok, lowBattery, sending, total)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{node.id}</span> · <span className={sending < total ? "font-semibold text-foreground" : undefined}>{sending} de {total}</span> sensores enviando · contato {ago(node.lastSeenMin)}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <Chip tone={batteryTone(node.battery)}>
                        {node.battery} % · {batteryLabel(node.battery)}
                      </Chip>
                      <span className="whitespace-nowrap">
                        sinal {signalLabel(node.signalDbm).toLowerCase()} <span className="tabular-nums">{fmtDbm(node.signalDbm)}</span>
                      </span>
                    </p>
                  </div>
                </div>
                <div className="mt-2">{actions(item.silo.id, item.silo.name)}</div>
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <DataTable>
              <THead>
                <tr>
                  <Th>Silo</Th>
                  <Th>Módulo</Th>
                  <Th right className="hidden lg:table-cell">
                    Cabos · sensores
                  </Th>
                  <Th right>Enviando</Th>
                  <Th>Bateria</Th>
                  <Th className="hidden lg:table-cell">Sinal</Th>
                  <Th>Último contato</Th>
                  <Th>Situação</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {pager.slice.map(({ node, item, sending, total, lowBattery, ok }) => (
                  <Tr key={node.id} onClick={() => navigate(`/dashboard/silos/${item.silo.id}`)}>
                    <Td>
                      <span className="flex items-center gap-2 font-semibold">
                        <GrainChip grain={item.silo.grain} /> {item.silo.name}
                      </span>
                    </Td>
                    <Td className="font-mono text-xs">{node.id}</Td>
                    <Td num className="hidden lg:table-cell">
                      {node.cables} · {node.sensors}
                    </Td>
                    <Td num>
                      <span className={`whitespace-nowrap ${sending < total ? "font-semibold" : ""}`}>
                        {sending} de {total}
                      </span>
                    </Td>
                    <Td>
                      <Chip tone={batteryTone(node.battery)}>
                        {node.battery} % · {batteryLabel(node.battery)}
                      </Chip>
                    </Td>
                    <Td className="hidden whitespace-nowrap lg:table-cell">
                      {signalLabel(node.signalDbm)} <span className="text-xs text-muted-foreground tabular-nums">{fmtDbm(node.signalDbm)}</span>
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{ago(node.lastSeenMin)}</Td>
                    <Td>{statusChip(ok, lowBattery, sending, total)}</Td>
                    <Td right>{actions(item.silo.id, item.silo.name)}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="módulos" />
        </>
      )}
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">Cada silo tem um módulo na parede, por fora, que recebe os cabos. "Para ver": algum sensor parou de enviar ou a bateria está abaixo de 50 %.</p>
    </Panel>
  );
};

export default NodesTable;
