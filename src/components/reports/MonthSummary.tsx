import { ArrowDownToLine, ArrowUpFromLine, Bell, Boxes, ClipboardList, Thermometer, Truck, Wind } from "lucide-react";
import Stat from "@/components/app/Stat";
import Panel from "@/components/silo/Panel";
import { LEVEL_COLOR } from "@/components/silo/ui";
import { hours, temp, tons } from "./reportUtils";

export interface MonthTotals {
  silos: number;
  alerts: number;
  aerationH: number;
  inT: number;
  outT: number;
  delivered: number;
  /** a temperatura mais alta do mês e em que silo foi */
  maxTemp?: number;
  hottestName?: string;
  /** a máxima passou do limite de atenção do grão */
  hot: boolean;
}

/** os sete números do mês, para o produtor e para o agrônomo: a máxima é o forte */
const MonthSummary = ({ totals, title }: { totals: MonthTotals; title: string }) => (
  <Panel icon={ClipboardList} title={title} bodyClassName="p-2 print:p-1">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4 print:gap-1">
      <Stat
        icon={Thermometer}
        label="Máxima do mês"
        value={totals.maxTemp === undefined ? "sem dado" : temp(totals.maxTemp)}
        unit={totals.maxTemp === undefined ? undefined : "°C"}
        hint={totals.maxTemp === undefined ? "nenhum sensor dentro do grão no período" : `${totals.hottestName} · ${totals.hot ? "passou do limite de atenção" : "dentro do limite do grão"}`}
        color={totals.maxTemp === undefined ? undefined : totals.hot ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal}
        className="col-span-2"
      />
      <Stat icon={Boxes} label="Silos monitorados" value={totals.silos} hint="com sensores no grão" />
      <Stat icon={Bell} label="Avisos no mês" value={totals.alerts} hint={totals.alerts ? "abertos ou resolvidos" : "nenhum no período"} color={totals.alerts ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
      <Stat icon={Wind} label="Aeração" value={hours(totals.aerationH)} unit="h" hint="ventilador ligado" />
      <Stat icon={ArrowDownToLine} label="Entradas" value={tons(totals.inT)} unit="t" hint="colheita que entrou" />
      <Stat icon={ArrowUpFromLine} label="Saídas" value={tons(totals.outT)} unit="t" hint="cargas que saíram" />
      <Stat icon={Truck} label="Cargas entregues" value={totals.delivered} hint="com ticket de balança" />
    </div>
  </Panel>
);

export default MonthSummary;
