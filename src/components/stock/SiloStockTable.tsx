import { Link } from "react-router-dom";
import { AlertTriangle, Boxes } from "lucide-react";
import Chip from "@/components/app/Chip";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { ago, GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Lot } from "@/data/farm";
import { safeMoisture } from "@/data/grains";
import { daysBetween, fmtDay, todayKey } from "@/lib/dates";
import type { SiloStock } from "@/lib/stockStore";
import { pct, SHRINK_WARN_PCT, tons } from "./stockUtils";

interface Props {
  rows: SiloStock[];
  lots: Lot[];
  now: number;
  onRegister: (siloId: string) => void;
}

const num1 = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** um silo por linha: o que entrou, o que tem e a quebra entre os dois */
const SiloStockTable = ({ rows, lots, now, onRegister }: Props) => {
  const today = todayKey();
  return (
    <Panel icon={Boxes} title="Por silo" side={<span className="text-xs text-muted-foreground">quebra = o que entrou menos o que o nível mostra</span>} bodyClassName="">
      <DataTable>
        <THead>
          <tr>
            <Th>Silo</Th>
            <Th>Grão</Th>
            <Th>Lote e safra</Th>
            <Th>Entrada</Th>
            <Th right>Umidade na entrada</Th>
            <Th right>Impureza</Th>
            <Th>Em estoque</Th>
            <Th right>Esperado</Th>
            <Th right>Quebra</Th>
            <Th>Último movimento</Th>
            <Th />
          </tr>
        </THead>
        <tbody>
          {rows.map(({ item, tons: stock, expectedT, shrinkT, shrinkPct, lastMovementAt }) => {
            const { silo } = item;
            const lot = lots.find((l) => l.siloId === silo.id);
            const days = lot ? daysBetween(lot.entryDay, today) : undefined;
            const wet = lot !== undefined && lot.moistureIn > safeMoisture(silo.grain);
            const full = Math.min(100, Math.round((stock / silo.capacityT) * 100));
            return (
              <Tr key={silo.id}>
                <Td>
                  <Link to={`/dashboard/silos/${silo.id}`} className="font-semibold text-primary hover:underline">
                    {silo.name}
                  </Link>
                </Td>
                <Td>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <GrainChip grain={silo.grain} className="h-5 w-5 text-[9px]" /> {silo.grain}
                  </span>
                </Td>
                <Td className="whitespace-nowrap">
                  {lot ? (
                    <>
                      {lot.label} <span className="text-xs text-muted-foreground">· {lot.season}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap">
                  {lot ? (
                    <>
                      {fmtDay(lot.entryDay)} <span className="text-xs text-muted-foreground">há {days} dias</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Td>
                <Td num>
                  {lot ? (
                    <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {num1(lot.moistureIn)} %{wet && <Chip tone="amber" icon={AlertTriangle} title={`Seguro para ${silo.grain}: até ${safeMoisture(silo.grain)} %`}>acima do seguro</Chip>}
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
                <Td num>{lot ? `${num1(lot.impurityIn)} %` : "—"}</Td>
                <Td>
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className="font-semibold tabular-nums">{tons(stock)} t</span>
                    <span aria-hidden className="block h-1.5 w-14 rounded bg-muted">
                      <span className="block h-full rounded bg-primary/70" style={{ width: `${full}%` }} />
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">{full}%</span>
                  </span>
                </Td>
                <Td num>{tons(expectedT)} t</Td>
                <Td num>
                  <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                    {tons(shrinkT)} t <span className="text-xs text-muted-foreground">{pct(shrinkPct)}</span>
                    {shrinkPct > SHRINK_WARN_PCT && (
                      <Chip tone="amber" icon={AlertTriangle} title="Quebra acima de 0,8 %: confira o nível informado ou procure perda">
                        alta
                      </Chip>
                    )}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{lastMovementAt ? ago((now - lastMovementAt) / 60_000) : "nenhum"}</Td>
                <Td right>
                  <Button variant="outline" size="sm" className={`h-7 px-2 text-xs ${SOFT_HOVER}`} onClick={() => onRegister(silo.id)} aria-label={`Registrar movimento no ${silo.name}`}>
                    Registrar
                  </Button>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </DataTable>
    </Panel>
  );
};

export default SiloStockTable;
