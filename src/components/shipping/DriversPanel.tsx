/** a frota: quem está livre hoje, quanto cada um já levou na safra e se a CNH está em dia */
import { useMemo } from "react";
import { Check, MessageCircle, Pencil, Phone, Plus, UserRound, Users } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import MoreMenu from "@/components/app/MoreMenu";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Driver } from "@/data/farm";
import type { DriverSuggestion } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
import { GRID_TABLE } from "./LoadsTable";
import { cnhText, cnhTone, fmtDayYear, fmtT, phoneDigits, plural } from "./shared";

interface Props {
  drivers: Driver[];
  /** `suggestDrivers(hoje)`: disponibilidade e cargas de hoje */
  today: DriverSuggestion[];
  onEdit: (driver: Driver) => void;
  onNew: () => void;
  /** "Planejar carga" já com esse motorista escolhido */
  onPlan?: (driver: Driver) => void;
}

const DriversPanel = ({ drivers, today, onEdit, onNew, onPlan }: Props) => {
  const rows = useMemo(() => [...drivers].sort((a, b) => b.tonsSeason - a.tonsSeason), [drivers]);
  const pager = usePager(rows, 10, rows.length);
  const free = today.filter((s) => s.available).length;

  const actions = (d: Driver, s?: DriverSuggestion) => {
    const digits = phoneDigits(d.phone);
    return (
      <span className="inline-flex items-center gap-1">
        {onPlan && s?.available && (
          <Button size="sm" variant="outline" className={cn("h-7 px-2 text-xs", SOFT_HOVER)} onClick={() => onPlan(d)} aria-label={`Planejar carga com ${d.name}`}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Planejar carga
          </Button>
        )}
        <MoreMenu
          title={d.name}
          className="h-7 w-7"
          items={[
            { label: "Editar motorista", icon: Pencil, onSelect: () => onEdit(d) },
            ...(onPlan && !s?.available ? [{ label: "Planejar carga", icon: Plus, onSelect: () => onPlan(d) }] : []),
            "sep",
            { label: "Ligar", icon: Phone, href: `tel:${digits}` },
            { label: "Mandar WhatsApp", icon: MessageCircle, href: `https://wa.me/55${digits}` },
          ]}
        />
      </span>
    );
  };

  const availability = (s?: DriverSuggestion) =>
    s?.available ? (
      <span className="flex items-center gap-1.5">
        <Chip tone="green" icon={Check}>
          Livre
        </Chip>
        {s.loadsThatDay.length > 0 && <span className="whitespace-nowrap text-xs text-muted-foreground">{plural(s.loadsThatDay.length, "carga hoje", "cargas hoje")}</span>}
      </span>
    ) : (
      <span className="flex items-center gap-1.5">
        <Chip tone="slate">Fora</Chip>
        {s?.reason && (
          <span className="max-w-[12rem] truncate text-xs text-muted-foreground" title={s.reason}>
            {s.reason}
          </span>
        )}
      </span>
    );

  return (
    <Panel icon={Users} title="Motoristas" side={<span className="text-xs tabular-nums text-muted-foreground">{free} de {drivers.length} livres hoje</span>} className="border-primary/40" bodyClassName="">
      {rows.length === 0 ? (
        <Empty
          icon={Users}
          title="Nenhum motorista"
          text="Cadastre quem leva as cargas."
          action={
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>
              <UserRound /> Novo motorista
            </Button>
          }
        />
      ) : (
        <>
          {/* celular: um cartão por motorista, sem rolar de lado */}
          <ul className="divide-y divide-primary/25 md:hidden">
            {pager.slice.map((d) => {
              const s = today.find((x) => x.driver.id === d.id);
              const tone = s ? cnhTone(s.cnhDaysLeft) : undefined;
              return (
                <li key={d.id} className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{d.name}</span>
                    {s?.available ? (
                      <Chip tone="green" icon={Check}>
                        Livre
                      </Chip>
                    ) : (
                      <Chip tone="slate">Fora</Chip>
                    )}
                    {actions(d, s)}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {d.vehicle.type} {d.vehicle.plate} · <span className="tabular-nums">{d.vehicle.capacityT} t</span> · <span className="tabular-nums">{fmtT(d.tonsSeason)} t</span> na safra ·{" "}
                    <span className="tabular-nums">{plural(d.tripsSeason, "viagem", "viagens")}</span>
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    {tone && s ? (
                      <Chip tone={tone} title={fmtDayYear(d.cnhUntil)}>
                        CNH {cnhText(s.cnhDaysLeft)}
                      </Chip>
                    ) : (
                      <span className="tabular-nums">CNH até {fmtDayYear(d.cnhUntil)}</span>
                    )}
                    {s?.available && s.loadsThatDay.length > 0 && <span>· {plural(s.loadsThatDay.length, "carga hoje", "cargas hoje")}</span>}
                    {s && !s.available && s.reason && <span className="truncate">· {s.reason}</span>}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="hidden md:block">
            <DataTable dense className={GRID_TABLE}>
              <THead>
                <tr>
                  <Th>Nome</Th>
                  <Th>Caminhão</Th>
                  <Th right>Na safra</Th>
                  <Th right className="max-lg:hidden">
                    Ciclo
                  </Th>
                  <Th>CNH</Th>
                  <Th>Hoje</Th>
                  <Th right>
                    <span className="sr-only">Ações</span>
                  </Th>
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((d) => {
                  const s = today.find((x) => x.driver.id === d.id);
                  const tone = s ? cnhTone(s.cnhDaysLeft) : undefined;
                  return (
                    <Tr key={d.id}>
                      <Td className="whitespace-nowrap">
                        <span className="block font-medium leading-tight">{d.name}</span>
                        <span className="block text-xs leading-tight tabular-nums text-muted-foreground">{d.phone}</span>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <span className="block leading-tight">
                          {d.vehicle.type} <span className="text-xs tabular-nums text-muted-foreground">· {d.vehicle.capacityT} t</span>
                        </span>
                        <span className="block text-xs leading-tight text-muted-foreground">{d.vehicle.plate}</span>
                      </Td>
                      <Td num className="whitespace-nowrap">
                        <span className="block font-semibold leading-tight">
                          {fmtT(d.tonsSeason)} <span className="text-xs font-normal text-muted-foreground">t</span>
                        </span>
                        <span className="block text-xs leading-tight text-muted-foreground">{plural(d.tripsSeason, "viagem", "viagens")}</span>
                      </Td>
                      <Td num className="whitespace-nowrap max-lg:hidden">
                        {d.cycleHours} <span className="text-xs text-muted-foreground">h</span>
                      </Td>
                      <Td className="whitespace-nowrap">
                        {tone && s ? (
                          <Chip tone={tone} title={fmtDayYear(d.cnhUntil)}>
                            {cnhText(s.cnhDaysLeft)}
                          </Chip>
                        ) : (
                          <span className="text-xs tabular-nums text-muted-foreground">até {fmtDayYear(d.cnhUntil)}</span>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap">{availability(s)}</Td>
                      <Td right>{actions(d, s)}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="motoristas" />
        </>
      )}
    </Panel>
  );
};

export default DriversPanel;
