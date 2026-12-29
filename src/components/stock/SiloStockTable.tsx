import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowDownUp, ArrowUpRight, Boxes, Plus, Warehouse } from "lucide-react";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { ago, GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Lot } from "@/data/farm";
import { safeMoisture } from "@/data/grains";
import { daysBetween, fmtDay, todayKey } from "@/lib/dates";
import type { SiloStock } from "@/lib/stockStore";
import { cn } from "@/lib/utils";
import { pct, SHRINK_WARN_PCT, tons } from "./stockUtils";

interface Props {
  rows: SiloStock[];
  lots: Lot[];
  now: number;
  onRegister: (siloId: string) => void;
  /** "Ver movimentos": filtra o caderno embaixo por esse silo */
  onShowMovements?: (siloId: string) => void;
}

const num1 = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** selo curto de aviso; o motivo inteiro fica no title */
const Warn = ({ title, children }: { title: string; children: string }) => (
  <Chip tone="amber" icon={AlertTriangle} title={title}>
    {children}
  </Chip>
);

/** um silo por linha: o que entrou, o que tem e a quebra entre os dois */
const SiloStockTable = ({ rows, lots, now, onRegister, onShowMovements }: Props) => {
  const today = todayKey();
  const detailed = useMemo(
    () =>
      rows.map((r) => {
        const { silo } = r.item;
        const lot = lots.find((l) => l.siloId === silo.id);
        return {
          ...r,
          silo,
          lot,
          days: lot ? daysBetween(lot.entryDay, today) : undefined,
          wet: lot !== undefined && lot.moistureIn > safeMoisture(silo.grain),
          full: Math.min(100, Math.round((r.tons / silo.capacityT) * 100)),
          highShrink: r.shrinkPct > SHRINK_WARN_PCT,
        };
      }),
    [rows, lots, today],
  );
  const pager = usePager(detailed, 10, detailed.length);
  const wetTitle = (grain: string) => `Umidade de entrada acima do seguro para ${grain} (até ${safeMoisture(grain)} %)`;
  const shrinkTitle = `Quebra acima de ${pct(SHRINK_WARN_PCT)}: confira o nível informado ou procure perda`;
  const menu = (siloId: string, name: string) => (
    <MoreMenu
      title={name}
      className="h-7 w-7"
      items={[
        { label: "Ver silo", icon: Warehouse, to: `/dashboard/silos/${siloId}` },
        ...(onShowMovements ? [{ label: "Ver movimentos do silo", icon: ArrowDownUp, onSelect: () => onShowMovements(siloId) }] : []),
      ]}
    />
  );
  const registerButton = (siloId: string, name: string) => (
    <Button variant="outline" size="sm" className={cn("h-7 shrink-0 px-2 text-xs", SOFT_HOVER)} onClick={() => onRegister(siloId)} aria-label={`Registrar movimento no ${name}`}>
      <Plus className="h-3.5 w-3.5" aria-hidden /> <span className="max-sm:hidden">Registrar</span>
    </Button>
  );

  return (
    <Panel icon={Boxes} title="Por silo" side={<span className="text-xs text-muted-foreground max-sm:hidden">quebra = o que entrou menos o que o nível mostra</span>} bodyClassName="">
      {/* celular: um cartão por silo, sem rolar de lado */}
      <ul className="divide-y divide-primary/25 md:hidden">
        {pager.slice.map(({ silo, lot, days, wet, full, highShrink, tons: stock, shrinkT, shrinkPct, lastMovementAt }) => (
          <li key={silo.id} className="flex items-start gap-2 px-3 py-2">
            <GrainChip grain={silo.grain} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <Link to={`/dashboard/silos/${silo.id}`} className="flex min-w-0 flex-1 items-center gap-0.5 truncate text-sm font-semibold hover:text-primary hover:underline">
                  {silo.name}
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
                <span className="whitespace-nowrap text-sm font-semibold tabular-nums">
                  {tons(stock)} <span className="text-xs font-normal text-muted-foreground">t · {full}%</span>
                </span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {silo.grain}
                {lot ? ` · ${lot.label} · entrou ${fmtDay(lot.entryDay)}, há ${days} dias` : " · sem lote"}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="whitespace-nowrap tabular-nums">
                  Quebra {tons(shrinkT)} t <span className="text-muted-foreground">({pct(shrinkPct)})</span>
                </span>
                {highShrink && <Warn title={shrinkTitle}>alta</Warn>}
                {lot && <span className="whitespace-nowrap tabular-nums text-muted-foreground">· umidade {num1(lot.moistureIn)} %</span>}
                {wet && <Warn title={wetTitle(silo.grain)}>acima do seguro</Warn>}
                <span className="whitespace-nowrap text-muted-foreground">· movimento {lastMovementAt ? ago((now - lastMovementAt) / 60_000) : "nenhum"}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {registerButton(silo.id, silo.name)}
              {menu(silo.id, silo.name)}
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block">
        <DataTable>
          <THead>
            <tr>
              <Th>Silo</Th>
              <Th>Lote</Th>
              <Th right>Umidade</Th>
              <Th right className="max-lg:hidden">
                Impureza
              </Th>
              <Th>Em estoque</Th>
              <Th right className="max-lg:hidden">
                Esperado
              </Th>
              <Th right>Quebra</Th>
              <Th className="max-xl:hidden">Último movimento</Th>
              <Th right>
                <span className="sr-only">Ações</span>
              </Th>
            </tr>
          </THead>
          <tbody>
            {pager.slice.map(({ silo, lot, days, wet, full, highShrink, tons: stock, expectedT, shrinkT, shrinkPct, lastMovementAt }) => (
              <Tr key={silo.id}>
                <Td>
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <GrainChip grain={silo.grain} className="h-6 w-6" />
                    <span className="min-w-0">
                      <Link to={`/dashboard/silos/${silo.id}`} className="block font-semibold leading-tight hover:text-primary hover:underline">
                        {silo.name}
                      </Link>
                      <span className="block text-xs leading-tight text-muted-foreground">{silo.grain}</span>
                    </span>
                  </span>
                </Td>
                <Td className="whitespace-nowrap">
                  {lot ? (
                    <>
                      <span className="block leading-tight">
                        {lot.label} <span className="text-xs text-muted-foreground">· safra {lot.season}</span>
                      </span>
                      <span className="block text-xs leading-tight tabular-nums text-muted-foreground">
                        entrou {fmtDay(lot.entryDay)} · há {days} dias
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">sem lote</span>
                  )}
                </Td>
                <Td num>
                  {lot ? (
                    <span className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                      {num1(lot.moistureIn)} <span className="text-xs text-muted-foreground">%</span>
                      {wet && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#b45309] dark:text-[#fcd270]" aria-label={wetTitle(silo.grain)} />}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Td>
                <Td num className="max-lg:hidden">
                  {lot ? (
                    <span className="whitespace-nowrap">
                      {num1(lot.impurityIn)} <span className="text-xs text-muted-foreground">%</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Td>
                <Td>
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className="font-semibold tabular-nums">
                      {tons(stock)} <span className="text-xs font-normal text-muted-foreground">t</span>
                    </span>
                    <span aria-hidden className="block h-1.5 w-14 rounded bg-muted">
                      <span className="block h-full rounded bg-primary/70" style={{ width: `${full}%` }} />
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">{full}%</span>
                  </span>
                </Td>
                <Td num className="whitespace-nowrap max-lg:hidden">
                  {tons(expectedT)} <span className="text-xs text-muted-foreground">t</span>
                </Td>
                <Td num>
                  <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                    <span>
                      {tons(shrinkT)} <span className="text-xs text-muted-foreground">t</span>
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">{pct(shrinkPct)}</span>
                    {highShrink && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#b45309] dark:text-[#fcd270]" aria-label={shrinkTitle} />}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground max-xl:hidden">{lastMovementAt ? ago((now - lastMovementAt) / 60_000) : "nenhum"}</Td>
                <Td right>
                  <span className="inline-flex items-center gap-1">
                    {registerButton(silo.id, silo.name)}
                    {menu(silo.id, silo.name)}
                  </span>
                </Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      </div>
      <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="silos" />
    </Panel>
  );
};

export default SiloStockTable;
