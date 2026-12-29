import { Link } from "react-router-dom";
import { ArrowDownUp } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import type { Movement } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { fmtDateTime } from "@/lib/dates";
import { MOVEMENT_LABEL } from "@/lib/stockStore";
import { MOVEMENT_TONE, signed, tons } from "./stockUtils";

const num1 = (n?: number) => (n === undefined ? "—" : `${n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`);

interface Props {
  movements: Movement[];
  total: number;
  onRegister: () => void;
}

/** o caderno de entradas e saídas, do mais novo para o mais velho */
const MovementsTable = ({ movements, total, onRegister }: Props) => (
  <Panel
    icon={ArrowDownUp}
    title="Movimentos"
    side={
      <span className="text-xs tabular-nums text-muted-foreground">
        {movements.length} de {total}
      </span>
    }
    bodyClassName=""
  >
    {movements.length === 0 ? (
      <Empty
        icon={ArrowDownUp}
        title="Nenhum movimento com esses filtros"
        text="Mude o período ou registre a primeira entrada."
        action={
          <button type="button" onClick={onRegister} className="text-sm font-medium text-primary hover:underline">
            Registrar movimento
          </button>
        }
      />
    ) : (
      <DataTable>
        <THead>
          <tr>
            <Th>Data e hora</Th>
            <Th>Tipo</Th>
            <Th>Silo</Th>
            <Th right>Toneladas</Th>
            <Th right>Umidade</Th>
            <Th right>Impureza</Th>
            <Th>Placa ou ticket</Th>
            <Th>Observação</Th>
          </tr>
        </THead>
        <tbody>
          {movements.map((m) => (
            <Tr key={m.id}>
              <Td className="whitespace-nowrap tabular-nums">{fmtDateTime(m.at)}</Td>
              <Td>
                <Chip tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Chip>
              </Td>
              <Td className="whitespace-nowrap">
                <Link to={`/dashboard/silos/${m.siloId}`} className="font-medium hover:underline">
                  {siloName(m.siloId)}
                </Link>
              </Td>
              <Td num className="whitespace-nowrap font-semibold">
                {m.type === "entrada" ? signed(m.tons) : m.type === "saida" ? signed(-m.tons) : signed(m.tons)} t
              </Td>
              <Td num>{num1(m.moisture)}</Td>
              <Td num>{num1(m.impurity)}</Td>
              <Td className="whitespace-nowrap tabular-nums">
                {m.plate ?? (m.ticket ? `Ticket ${m.ticket}` : "—")}
                {m.plate && m.ticket && <span className="text-xs text-muted-foreground"> · ticket {m.ticket}</span>}
              </Td>
              <Td className="max-w-[18rem] text-muted-foreground">
                {m.loadId ? (
                  <Link to={`/dashboard/shipping?carga=${m.loadId}`} className="font-medium text-primary hover:underline">
                    Carga {m.loadId}
                  </Link>
                ) : (
                  <span className="line-clamp-2">{m.note ?? ""}</span>
                )}
                {m.loadId && m.note && !m.note.startsWith("Carga") && <span className="line-clamp-1"> · {m.note}</span>}
              </Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
    )}
    <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">
      Total no filtro: {tons(movements.reduce((s, m) => s + (m.type === "saida" ? -m.tons : m.tons), 0))} t · movimentos de exemplo
    </p>
  </Panel>
);

export default MovementsTable;
