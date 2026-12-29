import { Link } from "react-router-dom";
import { Boxes } from "lucide-react";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { GrainChip } from "@/components/silo/ui";
import { hours, temp, tons } from "./reportUtils";

export interface SiloMonthRow {
  siloId: string;
  name: string;
  grain: string;
  storedT: number;
  avg?: number;
  max?: number;
  alerts: number;
  aerationH: number;
  outT: number;
  /** maior que o limite de atenção do grão */
  hot: boolean;
}

/** um silo por linha: temperatura, avisos, aeração e saídas do mês */
const MonthBySilo = ({ rows }: { rows: SiloMonthRow[] }) => (
  <Panel icon={Boxes} title="Por silo" side={<span className="text-xs text-muted-foreground print:hidden">média e máxima dos sensores dentro do grão</span>} bodyClassName="">
    <DataTable dense>
      <THead>
        <tr>
          <Th>Silo</Th>
          <Th>Grão</Th>
          <Th right>Armazenado</Th>
          <Th right>Média</Th>
          <Th right>Máxima</Th>
          <Th right>Avisos</Th>
          <Th right>Aeração</Th>
          <Th right>Saídas</Th>
        </tr>
      </THead>
      <tbody>
        {rows.map((r) => (
          <Tr key={r.siloId}>
            <Td>
              <Link to={`/dashboard/silos/${r.siloId}`} className="font-semibold text-primary hover:underline print:text-foreground">
                {r.name}
              </Link>
            </Td>
            <Td>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <GrainChip grain={r.grain} className="h-5 w-5 text-[9px] print:hidden" /> {r.grain}
              </span>
            </Td>
            <Td num>{tons(r.storedT)} t</Td>
            <Td num className="text-muted-foreground">{r.avg === undefined ? "sem dado" : `${temp(r.avg)} °C`}</Td>
            <Td num className={r.hot ? "font-semibold" : undefined}>
              {r.max === undefined ? <span className="text-muted-foreground">sem dado</span> : `${temp(r.max)} °C`}
            </Td>
            <Td num>{r.alerts}</Td>
            <Td num>{hours(r.aerationH)} h</Td>
            <Td num>{tons(r.outT)} t</Td>
          </Tr>
        ))}
      </tbody>
    </DataTable>
  </Panel>
);

export default MonthBySilo;
