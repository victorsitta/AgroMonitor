import { ArrowDownToLine, ArrowUpFromLine, Bell, Boxes, ClipboardList, Truck, Wind } from "lucide-react";
import Stat from "@/components/app/Stat";
import Panel from "@/components/silo/Panel";
import { LEVEL_COLOR } from "@/components/silo/ui";
import { hours, tons } from "./reportUtils";

export interface MonthTotals {
  silos: number;
  alerts: number;
  aerationH: number;
  inT: number;
  outT: number;
  delivered: number;
}

/** os seis números do mês, para o produtor e para o agrônomo */
const MonthSummary = ({ totals, title }: { totals: MonthTotals; title: string }) => (
  <Panel icon={ClipboardList} title={title} bodyClassName="p-2 print:p-1">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 print:grid-cols-6 print:gap-1">
      <Stat icon={Boxes} label="Silos monitorados" value={totals.silos} hint="com sensores no grão" />
      <Stat icon={Bell} label="Avisos no mês" value={totals.alerts} hint={totals.alerts ? "abertos ou resolvidos" : "nenhum"} color={totals.alerts ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
      <Stat icon={Wind} label="Horas de aeração" value={hours(totals.aerationH)} unit="h" hint="ventilador ligado" />
      <Stat icon={ArrowDownToLine} label="Entradas" value={tons(totals.inT)} unit="t" hint="colheita que entrou" />
      <Stat icon={ArrowUpFromLine} label="Saídas" value={tons(totals.outT)} unit="t" hint="cargas que saíram" />
      <Stat icon={Truck} label="Cargas entregues" value={totals.delivered} hint="com ticket de balança" />
    </div>
  </Panel>
);

export default MonthSummary;
