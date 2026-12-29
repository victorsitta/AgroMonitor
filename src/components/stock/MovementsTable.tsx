import { Link } from "react-router-dom";
import { ArrowDownUp, ArrowUpRight, Plus } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Movement } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { fmtDateTime } from "@/lib/dates";
import { MOVEMENT_LABEL } from "@/lib/stockStore";
import { cn } from "@/lib/utils";
import { MOVEMENT_TONE, signed, tons } from "./stockUtils";

const num1 = (n?: number) => (n === undefined ? "—" : `${n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`);

interface Props {
  movements: Movement[];
  total: number;
  onRegister: () => void;
}

const signedTons = (m: Movement) => `${m.type === "saida" ? signed(-m.tons) : signed(m.tons)} t`;

/** a observação sem repetir "Carga C-1044" quando o link da carga já diz isso */
const noteOf = (m: Movement) => (m.loadId && m.note?.startsWith("Carga") ? undefined : m.note);

/** o caderno de entradas e saídas, do mais novo para o mais velho */
const MovementsTable = ({ movements, total, onRegister }: Props) => {
  const pager = usePager(movements, 10, `${movements.length}:${movements[0]?.id ?? ""}`);
  const balance = movements.reduce((s, m) => s + (m.type === "saida" ? -m.tons : m.tons), 0);
  return (
    <Panel
      icon={ArrowDownUp}
      title="Movimentos"
      side={
        <span className="text-xs tabular-nums text-muted-foreground">
          {movements.length} de {total}
        </span>
      }
      className="scroll-mt-16"
      bodyClassName=""
    >
      <div id="movimentos" />
      {movements.length === 0 ? (
        <Empty
          icon={ArrowDownUp}
          title="Nenhum movimento com esses filtros"
          text="Mude o período ou o silo, ou registre a primeira entrada."
          action={
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onRegister}>
              <Plus /> Registrar movimento
            </Button>
          }
        />
      ) : (
        <>
          {/* celular: um cartão por movimento, sem rolar de lado */}
          <ul className="divide-y divide-primary/25 md:hidden">
            {pager.slice.map((m) => (
              <li key={m.id} className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <Chip tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Chip>
                  <Link to={`/dashboard/silos/${m.siloId}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-primary hover:underline">
                    {siloName(m.siloId)}
                  </Link>
                  <span className="whitespace-nowrap text-sm font-semibold tabular-nums">{signedTons(m)}</span>
                </div>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {fmtDateTime(m.at)}
                  {m.plate && ` · ${m.plate}`}
                  {m.ticket && ` · ticket ${m.ticket}`}
                  {m.moisture !== undefined && ` · umidade ${num1(m.moisture)}`}
                  {m.impurity !== undefined && ` · impureza ${num1(m.impurity)}`}
                </p>
                {(m.loadId || noteOf(m)) && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {m.loadId && (
                      <Link to={`/dashboard/shipping?carga=${m.loadId}`} className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                        Carga {m.loadId} <ArrowUpRight className="h-3 w-3" aria-hidden />
                      </Link>
                    )}
                    {m.loadId && noteOf(m) && " · "}
                    {noteOf(m)}
                  </p>
                )}
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <DataTable>
              <THead>
                <tr>
                  <Th>Data e hora</Th>
                  <Th>Tipo</Th>
                  <Th>Silo</Th>
                  <Th right>Toneladas</Th>
                  <Th right className="max-lg:hidden">
                    Umidade
                  </Th>
                  <Th right className="max-lg:hidden">
                    Impureza
                  </Th>
                  <Th>Placa ou ticket</Th>
                  <Th className="max-lg:hidden">Observação</Th>
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((m) => (
                  <Tr key={m.id}>
                    <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDateTime(m.at)}</Td>
                    <Td>
                      <Chip tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Chip>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Link to={`/dashboard/silos/${m.siloId}`} className="font-medium hover:text-primary hover:underline">
                        {siloName(m.siloId)}
                      </Link>
                    </Td>
                    <Td num className="whitespace-nowrap font-semibold">
                      {signedTons(m)}
                    </Td>
                    <Td num className="max-lg:hidden">
                      {num1(m.moisture)}
                    </Td>
                    <Td num className="max-lg:hidden">
                      {num1(m.impurity)}
                    </Td>
                    <Td className="whitespace-nowrap tabular-nums">
                      {m.plate ?? (m.ticket ? `Ticket ${m.ticket}` : <span className="text-muted-foreground">—</span>)}
                      {m.plate && m.ticket && <span className="text-xs text-muted-foreground"> · ticket {m.ticket}</span>}
                      {m.loadId && (
                        <Link to={`/dashboard/shipping?carga=${m.loadId}`} className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline lg:hidden">
                          Carga {m.loadId} <ArrowUpRight className="h-3 w-3" aria-hidden />
                        </Link>
                      )}
                    </Td>
                    <Td className="max-w-[18rem] text-muted-foreground max-lg:hidden">
                      <span className="flex items-center gap-1">
                        {m.loadId && (
                          <Link to={`/dashboard/shipping?carga=${m.loadId}`} className="inline-flex shrink-0 items-center gap-0.5 font-medium text-primary hover:underline">
                            Carga {m.loadId} <ArrowUpRight className="h-3 w-3" aria-hidden />
                          </Link>
                        )}
                        {m.loadId && noteOf(m) && <span aria-hidden>·</span>}
                        {noteOf(m) && (
                          <span className="min-w-0 truncate" title={noteOf(m)}>
                            {noteOf(m)}
                          </span>
                        )}
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="movimentos" />
        </>
      )}
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs tabular-nums text-muted-foreground">
        Saldo no filtro: <b className="font-semibold text-foreground">{signed(balance)} t</b>
      </p>
    </Panel>
  );
};

export default MovementsTable;
