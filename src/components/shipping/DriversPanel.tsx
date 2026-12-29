/** a frota: quem está livre hoje, quanto cada um já levou na safra e se a CNH está em dia */
import { Check, MessageCircle, Pencil, Phone, Users } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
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
}

const DriversPanel = ({ drivers, today, onEdit, onNew }: Props) => {
  const rows = [...drivers].sort((a, b) => b.tonsSeason - a.tonsSeason);
  const free = today.filter((s) => s.available).length;
  return (
    <Panel icon={Users} title="Motoristas" side={<span className="text-xs tabular-nums text-muted-foreground">{free} de {drivers.length} livres hoje</span>} className="border-primary/40" bodyClassName="">
      {rows.length === 0 ? (
        <Empty icon={Users} title="Nenhum motorista" text="Cadastre quem leva as cargas." action={<Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onNew}>Novo motorista</Button>} />
      ) : (
        <DataTable dense className={GRID_TABLE}>
          <THead>
            <tr>
              <Th>Nome</Th>
              <Th>Veículo</Th>
              <Th right>Safra</Th>
              <Th right>Ciclo</Th>
              <Th>CNH</Th>
              <Th>Hoje</Th>
              <Th right>
                <span className="sr-only">Ações</span>
              </Th>
            </tr>
          </THead>
          <tbody>
            {rows.map((d) => {
              const s = today.find((x) => x.driver.id === d.id);
              const tone = s ? cnhTone(s.cnhDaysLeft) : undefined;
              const digits = phoneDigits(d.phone);
              return (
                <Tr key={d.id}>
                  <Td className="whitespace-nowrap">
                    <span className="block font-medium">{d.name}</span>
                    <span className="block text-xs tabular-nums text-muted-foreground">{d.phone}</span>
                  </Td>
                  <Td className="whitespace-nowrap">
                    <span className="block">{d.vehicle.type}</span>
                    <span className="block text-xs text-muted-foreground">
                      {d.vehicle.plate} · <span className="tabular-nums">{d.vehicle.capacityT} t</span>
                    </span>
                  </Td>
                  <Td num className="whitespace-nowrap">
                    <span className="block font-semibold">{fmtT(d.tonsSeason)} t</span>
                    <span className="block text-xs text-muted-foreground">{plural(d.tripsSeason, "viagem", "viagens")}</span>
                  </Td>
                  <Td num className="whitespace-nowrap">{d.cycleHours} h</Td>
                  <Td className="whitespace-nowrap">
                    {tone && s ? (
                      <Chip tone={tone} title={fmtDayYear(d.cnhUntil)}>
                        {cnhText(s.cnhDaysLeft)}
                      </Chip>
                    ) : (
                      <span className="text-xs tabular-nums text-muted-foreground">{fmtDayYear(d.cnhUntil)}</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {s?.available ? (
                      <span className="flex items-center gap-1.5">
                        <Chip tone="green" icon={Check}>Livre</Chip>
                        {s.loadsThatDay.length > 0 && <span className="text-xs text-muted-foreground">{plural(s.loadsThatDay.length, "carga hoje", "cargas hoje")}</span>}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Chip tone="slate">Fora</Chip>
                        <span className="max-w-[12rem] truncate text-xs text-muted-foreground" title={s?.reason}>
                          {s?.reason}
                        </span>
                      </span>
                    )}
                  </Td>
                  <Td right>
                    <MoreMenu
                      title={d.name}
                      className="h-7 w-7"
                      items={[
                        { label: "Editar", icon: Pencil, onSelect: () => onEdit(d) },
                        { label: "Ligar", icon: Phone, href: `tel:${digits}` },
                        { label: "WhatsApp", icon: MessageCircle, href: `https://wa.me/55${digits}` },
                      ]}
                    />
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </Panel>
  );
};

export default DriversPanel;
