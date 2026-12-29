import { useNavigate } from "react-router-dom";
import { Boxes, ChevronRight } from "lucide-react";
import Empty from "@/components/app/Empty";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { GrainChip, Mark } from "@/components/silo/ui";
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

/** número com a unidade pequena e apagada ao lado, sem quebrar linha */
const Num = ({ value, unit, strong }: { value: string; unit: string; strong?: boolean }) => (
  <span className={`whitespace-nowrap tabular-nums ${strong ? "font-semibold" : ""}`}>
    {value} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
  </span>
);

const NoData = () => <span className="text-xs text-muted-foreground">sem dado</span>;

/** um silo por linha: temperatura, avisos, aeração e saídas do mês; a linha abre o silo */
const MonthBySilo = ({ rows }: { rows: SiloMonthRow[] }) => {
  const navigate = useNavigate();
  const sum = (pick: (r: SiloMonthRow) => number) => rows.reduce((s, r) => s + pick(r), 0);
  return (
    <Panel icon={Boxes} title="Por silo" side={<span className="text-xs text-muted-foreground max-sm:hidden print:hidden">média e máxima dos sensores dentro do grão</span>} bodyClassName="">
      {rows.length === 0 ? (
        <Empty icon={Boxes} title="Nenhum silo neste filtro" text="Escolha outro silo ou volte para todos." />
      ) : (
        <DataTable dense>
          <THead>
            <tr>
              <Th>Silo</Th>
              <Th right>Armazenado</Th>
              <Th right className="hidden md:table-cell">
                Média
              </Th>
              <Th right>Máxima</Th>
              <Th right>Avisos</Th>
              <Th right className="hidden sm:table-cell">
                Aeração
              </Th>
              <Th right className="hidden md:table-cell">
                Saídas
              </Th>
              <Th right className="print:hidden" />
            </tr>
          </THead>
          <tbody>
            {rows.map((r) => (
              <Tr key={r.siloId} onClick={() => navigate(`/dashboard/silos/${r.siloId}`)}>
                <Td>
                  <span className="flex items-center gap-2">
                    <GrainChip grain={r.grain} className="print:hidden" />
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate font-semibold">{r.name}</span>
                      <span className="block text-xs text-muted-foreground">{r.grain}</span>
                    </span>
                  </span>
                </Td>
                <Td num>
                  <Num value={tons(r.storedT)} unit="t" />
                </Td>
                <Td num className="hidden text-muted-foreground md:table-cell">
                  {r.avg === undefined ? <NoData /> : <Num value={temp(r.avg)} unit="°C" />}
                </Td>
                <Td num>
                  {r.max === undefined ? (
                    <NoData />
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      {r.hot && <Mark level="atencao" />}
                      <Num value={temp(r.max)} unit="°C" strong={r.hot} />
                    </span>
                  )}
                </Td>
                <Td num className={r.alerts ? "font-semibold" : "text-muted-foreground"}>
                  {r.alerts}
                </Td>
                <Td num className="hidden sm:table-cell">
                  <Num value={hours(r.aerationH)} unit="h" />
                </Td>
                <Td num className="hidden md:table-cell">
                  <Num value={tons(r.outT)} unit="t" />
                </Td>
                <Td right className="print:hidden">
                  <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden />
                </Td>
              </Tr>
            ))}
          </tbody>
          {rows.length > 1 && (
            <tfoot className="border-t-2 border-primary/50 text-sm font-semibold">
              <tr>
                <Td className="py-1.5 text-xs text-muted-foreground">Total · {rows.length} silos</Td>
                <Td num>
                  <Num value={tons(sum((r) => r.storedT))} unit="t" strong />
                </Td>
                <Td className="hidden md:table-cell" />
                <Td />
                <Td num>{sum((r) => r.alerts)}</Td>
                <Td num className="hidden sm:table-cell">
                  <Num value={hours(sum((r) => r.aerationH))} unit="h" strong />
                </Td>
                <Td num className="hidden md:table-cell">
                  <Num value={tons(sum((r) => r.outT))} unit="t" strong />
                </Td>
                <Td className="print:hidden" />
              </tr>
            </tfoot>
          )}
        </DataTable>
      )}
    </Panel>
  );
};

export default MonthBySilo;
