import { CalendarCheck } from "lucide-react";
import Empty from "@/components/app/Empty";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { HEAT_GRADIENT, HEAT_RANGE, heatColor } from "@/components/silo/ui";
import { dayKey, fmtDay } from "@/lib/dates";
import type { SiloItem } from "@/lib/siloStore";
import { temp } from "./reportUtils";

export interface WeekRow {
  /** segunda-feira às 7 h */
  at: number;
  /** máxima de cada silo nesse instante, na ordem de `items` */
  values: (number | undefined)[];
}

/** a leitura de segunda-feira às 7 h, semana a semana: o papel que vai para o agrônomo */
const WeeklyLog = ({ items, rows }: { items: SiloItem[]; rows: WeekRow[] }) => (
  <Panel icon={CalendarCheck} title="Registro semanal · segunda-feira às 7 h" side={<span className="text-xs text-muted-foreground max-sm:hidden">máxima do grão em °C</span>} bodyClassName="">
    {items.length === 0 ? (
      <Empty icon={CalendarCheck} title="Nenhum silo neste filtro" text="Escolha outro silo ou volte para todos." />
    ) : (
      <>
        <DataTable dense className="[&_td]:border-l [&_td]:border-primary/25 [&_td:first-child]:border-l-0 [&_th]:border-l [&_th]:border-primary/25 [&_th:first-child]:border-l-0">
          <THead>
            <tr>
              <Th className="sticky left-0 z-10 bg-card">Semana</Th>
              {items.map((i) => (
                <Th key={i.silo.id} right>
                  {i.silo.name}
                  <span className="block font-normal text-muted-foreground">{i.silo.grain}</span>
                </Th>
              ))}
            </tr>
          </THead>
          <tbody>
            {rows.map((r) => (
              <Tr key={r.at} className="border-primary/25">
                <Td className="sticky left-0 z-10 whitespace-nowrap bg-card font-medium tabular-nums">{fmtDay(dayKey(r.at))}</Td>
                {r.values.map((v, i) => {
                  const color = v === undefined ? undefined : heatColor(v);
                  return (
                    <Td key={items[i].silo.id} num className="!p-0.5">
                      <span className="block rounded-sm px-2 py-1 text-right font-medium tabular-nums print:py-0.5" style={color ? { backgroundColor: color.fill, color: color.ink } : undefined}>
                        {v === undefined ? <span className="text-muted-foreground">—</span> : temp(v)}
                      </span>
                    </Td>
                  );
                })}
              </Tr>
            ))}
          </tbody>
        </DataTable>
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">
          <span className="tabular-nums">{HEAT_RANGE[0]} °C</span>
          <span aria-hidden className="h-2.5 w-32 rounded border border-primary/40" style={{ background: HEAT_GRADIENT }} />
          <span className="tabular-nums">{HEAT_RANGE[1]} °C ou mais</span>
          <span className="ml-auto">— = sem leitura nessa semana</span>
        </div>
      </>
    )}
  </Panel>
);

export default WeeklyLog;
