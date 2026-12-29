/** Registro de atividades: tudo o que ficou no diário, agrupado por dia, com ícone por tipo */
import { Fragment } from "react";
import { Bell, Boxes, CalendarDays, Cpu, Gauge, ListChecks, SlidersHorizontal, StickyNote, Truck, Wind, type LucideIcon } from "lucide-react";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import type { JournalEntry, JournalKind } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { dayKey, fmtDateTime, fmtDayShort, fmtTime, relativeDay } from "@/lib/dates";
import { JOURNAL_KIND_LABEL } from "@/lib/journal";

export const KIND_TONE: Record<JournalKind, Tone> = { estado: "slate", nivel: "slate", aeracao: "green", alerta: "amber", carga: "blue", estoque: "teal", evento: "teal", equipamento: "red", nota: "slate" };

/** um ícone por tipo de registro, do mesmo tema das telas */
export const KIND_ICON: Record<JournalKind, LucideIcon> = { estado: SlidersHorizontal, nivel: Gauge, aeracao: Wind, alerta: Bell, carga: Truck, estoque: Boxes, evento: CalendarDays, equipamento: Cpu, nota: StickyNote };

export const entrySilo = (e: JournalEntry) => (e.siloId ? siloName(e.siloId) : "Fazenda toda");

/** linha para a planilha */
export const activityRow = (e: JournalEntry) => [fmtDateTime(e.at), entrySilo(e), JOURNAL_KIND_LABEL[e.kind], e.by, e.text];

/** "Hoje · ter., 29/12" */
const dayTitle = (key: string) => {
  const rel = relativeDay(key);
  const short = fmtDayShort(key);
  return rel === short ? short : `${rel} · ${short}`;
};

/** agrupa a página atual por dia, na ordem em que as entradas vêm (mais recente primeiro) */
function byDay(entries: JournalEntry[]) {
  const groups: { key: string; entries: JournalEntry[] }[] = [];
  entries.forEach((e) => {
    const key = dayKey(e.at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.entries.push(e);
    else groups.push({ key, entries: [e] });
  });
  return groups;
}

const KindChip = ({ kind }: { kind: JournalKind }) => (
  <Chip tone={KIND_TONE[kind]} icon={KIND_ICON[kind]}>
    {JOURNAL_KIND_LABEL[kind]}
  </Chip>
);

const ActivityLog = ({ entries, total }: { entries: JournalEntry[]; total: number }) => {
  const pager = usePager(entries, 15, `${entries.length}:${entries[0]?.id ?? ""}`);
  const groups = byDay(pager.slice);
  return (
    <Panel
      icon={ListChecks}
      title="Atividades"
      side={<span className="text-xs text-muted-foreground tabular-nums">{entries.length === total ? `${total} registros` : `${entries.length} de ${total} registros`}</span>}
      bodyClassName=""
    >
      {entries.length === 0 ? (
        <Empty icon={ListChecks} title="Nada neste filtro" text="Mude o silo, o tipo ou o período para ver mais." />
      ) : (
        <>
          {/* celular: um cartão por registro, agrupado por dia */}
          <div className="md:hidden">
            {groups.map((g) => (
              <section key={g.key}>
                <h3 className="border-y border-primary/25 bg-primary/[0.04] px-3 py-1 text-xs font-semibold first:border-t-0">{dayTitle(g.key)}</h3>
                <ul className="divide-y divide-primary/25">
                  {g.entries.map((e) => {
                    const Icon = KIND_ICON[e.kind];
                    return (
                      <li key={e.id} className="flex gap-2.5 px-3 py-2 text-sm">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                          <Icon className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                            <span className="tabular-nums">{fmtTime(e.at)}</span>
                            <span className="font-medium text-foreground">{entrySilo(e)}</span>
                            <span>{JOURNAL_KIND_LABEL[e.kind]}</span>
                            <span>· {e.by}</span>
                          </p>
                          <p className="mt-0.5">{e.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <div className="hidden md:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Hora</Th>
                  <Th>Silo</Th>
                  <Th>Tipo</Th>
                  <Th>Quem</Th>
                  <Th>O que aconteceu</Th>
                </tr>
              </THead>
              <tbody>
                {groups.map((g) => (
                  <Fragment key={g.key}>
                    <tr className="border-b border-primary/25 bg-primary/[0.04]">
                      <th scope="rowgroup" colSpan={5} className="px-3 py-1 text-left text-xs font-semibold">
                        {dayTitle(g.key)}
                      </th>
                    </tr>
                    {g.entries.map((e) => (
                      <Tr key={e.id}>
                        <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtTime(e.at)}</Td>
                        <Td className="whitespace-nowrap font-medium">{entrySilo(e)}</Td>
                        <Td>
                          <KindChip kind={e.kind} />
                        </Td>
                        <Td className="whitespace-nowrap text-muted-foreground">{e.by}</Td>
                        <Td className="min-w-[16rem]">{e.text}</Td>
                      </Tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="registros" />
        </>
      )}
    </Panel>
  );
};

export default ActivityLog;
