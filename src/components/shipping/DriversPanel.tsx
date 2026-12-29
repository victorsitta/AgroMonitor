/** a frota: um cartão por motorista, com a situação de hoje, o caminhão, o que já levou na safra e a CNH */
import { useMemo } from "react";
import { Check, IdCard, MessageCircle, Pencil, Phone, Plus, Truck, UserRound, Users } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import MoreMenu from "@/components/app/MoreMenu";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import type { Driver } from "@/data/farm";
import type { DriverSuggestion } from "@/lib/logisticsStore";
import { cn } from "@/lib/utils";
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

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

/** livre, com carga hoje ou fora: quem está trabalhando não aparece como "fora" */
function todayState(s?: DriverSuggestion) {
  if (!s) return { chip: <Chip tone="slate">Sem dados</Chip>, text: "" };
  const n = s.loadsThatDay.length;
  if (s.available)
    return {
      chip: (
        <Chip tone="green" icon={Check}>
          Livre
        </Chip>
      ),
      text: n > 0 ? `Já tem ${plural(n, "carga", "cargas")} hoje e ainda cabe outra` : `${plural(s.tripsLeft, "viagem cabe", "viagens cabem")} hoje`,
    };
  if (s.tripsLeft === 0 && n > 0) return { chip: <Chip tone="blue">Com carga</Chip>, text: `${plural(n, "carga marcada", "cargas marcadas")} para hoje` };
  return { chip: <Chip tone="slate">Fora</Chip>, text: s.reason };
}

function Fact({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <span className="min-w-0 px-2 py-1.5 first:pl-3 last:pr-3">
      <span className="block whitespace-nowrap text-sm font-semibold tabular-nums leading-snug">
        {value} {unit && <span className="text-xs font-normal text-muted-foreground">{unit}</span>}
      </span>
      <span className="block truncate text-[11px] leading-tight text-muted-foreground">{label}</span>
    </span>
  );
}

function DriverCard({ d, s, onEdit, onPlan }: { d: Driver; s?: DriverSuggestion; onEdit: () => void; onPlan?: () => void }) {
  const digits = phoneDigits(d.phone);
  const tone = s ? cnhTone(s.cnhDaysLeft) : undefined;
  const { chip, text } = todayState(s);
  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-primary/40 bg-card shadow-sm">
      <div className="flex items-center gap-2.5 px-3 pt-2.5">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary ring-1 ring-primary/30">
          {initials(d.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold leading-tight">{d.name}</h3>
          <p className="truncate text-xs tabular-nums text-muted-foreground">{d.phone}</p>
        </div>
        {chip}
        <MoreMenu
          title={d.name}
          items={[
            { label: "Editar motorista", icon: Pencil, onSelect: onEdit },
            ...(onPlan && !s?.available ? [{ label: "Planejar carga", icon: Plus, onSelect: onPlan }] : []),
            "sep",
            { label: "Ligar", icon: Phone, href: `tel:${digits}` },
            { label: "Mandar WhatsApp", icon: MessageCircle, href: `https://wa.me/55${digits}` },
          ]}
        />
      </div>
      <p className="flex items-center gap-2 px-3 pt-2 text-xs">
        <Truck className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0 truncate">
          <b className="font-semibold">{d.vehicle.type}</b> {d.vehicle.plate} <span className="tabular-nums text-muted-foreground">· leva {d.vehicle.capacityT} t</span>
        </span>
      </p>
      <p className="flex min-h-7 items-center gap-2 px-3 pb-2 pt-1 text-xs text-muted-foreground">
        <IdCard className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        {tone && s ? (
          <Chip tone={tone} title={fmtDayYear(d.cnhUntil)}>
            CNH {cnhText(s.cnhDaysLeft)}
          </Chip>
        ) : (
          <span className="tabular-nums">CNH até {fmtDayYear(d.cnhUntil)}</span>
        )}
      </p>
      <div className="grid grid-cols-3 divide-x divide-primary/25 border-t border-primary/25 bg-primary/[0.04]">
        <Fact value={fmtT(d.tonsSeason)} unit="t" label="na safra" />
        <Fact value={fmtT(d.tripsSeason)} label={d.tripsSeason === 1 ? "viagem" : "viagens"} />
        <Fact value={fmtT(d.cycleHours)} unit="h" label="por viagem" />
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-primary/25 px-3 py-2">
        <span className="line-clamp-2 min-w-0 text-xs leading-tight text-muted-foreground" title={text}>
          {text}
        </span>
        {s?.available && onPlan ? (
          <Button size="sm" variant="outline" className={cn("h-8 w-32 shrink-0 px-2 text-xs", SOFT_HOVER)} onClick={onPlan} aria-label={`Planejar carga com ${d.name}`}>
            <Plus aria-hidden /> Planejar carga
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline" className={cn("h-8 w-32 shrink-0 px-2 text-xs", SOFT_HOVER)}>
            <a href={`https://wa.me/55${digits}`} target="_blank" rel="noreferrer" aria-label={`Mandar WhatsApp para ${d.name}`}>
              <MessageCircle aria-hidden /> WhatsApp
            </a>
          </Button>
        )}
      </div>
    </li>
  );
}

const DriversPanel = ({ drivers, today, onEdit, onNew, onPlan }: Props) => {
  // livres primeiro, depois quem mais levou na safra
  const rows = useMemo(() => {
    const free = (d: Driver) => Number(Boolean(today.find((s) => s.driver.id === d.id)?.available));
    return [...drivers].sort((a, b) => free(b) - free(a) || b.tonsSeason - a.tonsSeason);
  }, [drivers, today]);
  const pager = usePager(rows, 6, rows.length);
  const free = today.filter((s) => s.available).length;

  return (
    <Panel
      icon={Users}
      title="Motoristas"
      side={
        <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
          {free} de {drivers.length} livres hoje
        </span>
      }
      className="border-primary/40"
      bodyClassName=""
    >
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
          <ul className="grid gap-2 bg-muted/50 p-2 md:grid-cols-2 2xl:grid-cols-3">
            {pager.slice.map((d) => (
              <DriverCard key={d.id} d={d} s={today.find((x) => x.driver.id === d.id)} onEdit={() => onEdit(d)} onPlan={onPlan ? () => onPlan(d) : undefined} />
            ))}
          </ul>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="motoristas" />
        </>
      )}
    </Panel>
  );
};

export default DriversPanel;
