/**
 * Alertas: uma lista só. Um aviso = um cartão com o que é, quanto marca e o botão; o que fazer, o lugar no
 * silo e a curva abrem embaixo, no próprio cartão. Anda de aberto → visto → em tratamento → resolvido.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Ban, Check, CheckCircle2, ChevronDown, ChevronRight, Eye, Hand, Mail, MessageCircle, Phone, Smartphone, Users } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import PageHeader from "@/components/app/PageHeader";
import CareButton from "@/components/alerts/CareButton";
import Panel from "@/components/silo/Panel";
import SiloDiagram from "@/components/silo/SiloDiagram";
import SiloMenu from "@/components/silo/SiloMenu";
import TrendChart from "@/components/silo/TrendChart";
import { ago, BarSpacer, FilterBar, fmt, LevelBadge, LEVEL_COLOR, LEVEL_ICON, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Channel } from "@/data/farm";
import { silos } from "@/data/siloData";
import { useAlerts, type AlertItem } from "@/lib/alerts";
import { fmtDateTime } from "@/lib/dates";
import { useSettings } from "@/lib/settingsStore";
import { CARE_LABEL } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type Group = "abertos" | "tratamento" | "resolvidos";
const GROUP_LABEL: Record<Group, string> = { abertos: "Abertos", tratamento: "Em tratamento", resolvidos: "Resolvidos" };
const groupOf = (a: AlertItem): Group => (a.status === "resolvido" ? "resolvidos" : a.status === "cuidando" ? "tratamento" : "abertos");

const CHANNEL: Record<Channel, { label: string; icon: typeof Phone }> = {
  whatsapp: { label: "WhatsApp", icon: MessageCircle },
  sms: { label: "SMS", icon: Smartphone },
  ligacao: { label: "Ligação", icon: Phone },
  email: { label: "E-mail", icon: Mail },
};

/** quando abriu, quando fechou e quem está com ele */
function Status({ alert }: { alert: AlertItem }) {
  const { status, care, openedAt, active } = alert;
  const resolved = status === "resolvido";
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="whitespace-nowrap">{resolved && care ? `Resolvido ${ago((Date.now() - care.at) / 60_000)}` : `Aberto ${ago((Date.now() - openedAt) / 60_000)}`}</span>
      {status === "aberto" && <Chip tone="slate">Ninguém cuidando</Chip>}
      {status === "visto" && (
        <Chip tone="slate" icon={Eye}>
          Visto
        </Chip>
      )}
      {status === "cuidando" && (
        <Chip tone="blue" icon={Hand}>
          Você está cuidando
        </Chip>
      )}
      {resolved && active && <Chip tone="amber">Ainda acontece</Chip>}
    </span>
  );
}

/** o que abre embaixo do aviso: o que fazer, onde fica no silo e a curva do ponto */
function Detail({ alert, now }: { alert: AlertItem; now: number }) {
  const { item, steps, pointId, status, care, active, past } = alert;
  const { silo, settings, evaluation } = item;
  const point = evaluation.points.find((p) => p.id === pointId);
  const chart = point && point.kind === "ok";
  return (
    <div className="grid border-t border-primary/30 bg-muted/30 max-lg:divide-y max-lg:divide-primary/25 lg:grid-cols-2 lg:divide-x lg:divide-primary/25 xl:grid-cols-[minmax(0,1.1fr)_15rem_minmax(0,1.2fr)]">
      <div className="min-w-0 space-y-2 p-3">
        <h4 className="text-xs font-semibold">O que fazer</h4>
        {settings.state === "expurgo" && (
          <p role="alert" className="flex w-fit items-center gap-2 rounded-md border-2 border-destructive px-2.5 py-1 text-sm font-semibold">
            <Ban className="h-4 w-4 text-destructive" aria-hidden /> Em expurgo: NÃO ENTRAR no silo.
          </p>
        )}
        {steps.length > 0 ? (
          <ol className="list-none space-y-2 text-sm">
            {steps.map((s, i) => (
              <li key={s} className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold tabular-nums text-primary-foreground" aria-hidden>
                  {i + 1}
                </span>
                <span className="min-w-0 leading-snug">{s}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">Nada pendente neste aviso.</p>
        )}
        {past && (
          <p className="text-xs text-muted-foreground">
            Aberto em {fmtDateTime(past.openedAt)}, resolvido em {fmtDateTime(past.resolvedAt)}
          </p>
        )}
        {care && (
          <p className="flex items-start gap-2 rounded-md border border-primary/25 bg-card px-2.5 py-1.5 text-sm">
            {status === "resolvido" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: LEVEL_COLOR.normal }} aria-hidden /> : <Hand className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />}
            <span>
              <b>{CARE_LABEL[care.status]}</b> em {fmtDateTime(care.at)}
              {care.note && <span className="block text-muted-foreground">{care.note}</span>}
              {status === "resolvido" && active && <span className="block text-xs text-muted-foreground">O sensor ainda marca o problema. Se precisar, reabra nos 3 pontinhos.</span>}
            </span>
          </p>
        )}
      </div>
      <figure className={cn("flex flex-col p-3", !chart && "xl:col-span-2")}>
        <figcaption className="text-xs font-semibold">
          Onde fica <span className="font-normal text-muted-foreground">· {point ? `cabo ${point.cableLabel}, ${point.height} m` : "corte do silo agora"}</span>
        </figcaption>
        <SiloDiagram silo={silo} settings={settings} evaluation={evaluation} selected={pointId} className="mx-auto mt-2 h-44 w-full max-w-xs" />
      </figure>
      {chart && (
        <div className="min-w-0 p-3 lg:max-xl:col-span-2 lg:max-xl:border-t lg:max-xl:border-primary/25">
          <h4 className="text-xs font-semibold">
            Últimos 14 dias <span className="font-normal text-muted-foreground">· temperatura neste ponto</span>
          </h4>
          <TrendChart silo={silo} point={point} now={now} className="mt-2" />
        </div>
      )}
    </div>
  );
}

/** um aviso inteiro num cartão: o que é, quanto marca, de quem é e o botão; o resto abre embaixo, no mesmo lugar */
function AlertCard({ alert, now, open, onToggle }: { alert: AlertItem; now: number; open: boolean; onToggle: () => void }) {
  const { item, level, title, detail, pointId, status, key } = alert;
  const { silo, settings, evaluation } = item;
  const resolved = status === "resolvido";
  const point = evaluation.points.find((p) => p.id === pointId);
  const Icon = resolved ? CheckCircle2 : LEVEL_ICON[level];
  const color = resolved ? LEVEL_COLOR.normal : LEVEL_COLOR[level];
  const panelId = `aviso-${key}`;
  return (
    <li id={`cartao-${key}`} className="surface scroll-mt-32 overflow-hidden rounded-lg border border-l-4 border-primary/40 bg-card" style={{ borderLeftColor: resolved ? "hsl(var(--muted-foreground) / 0.4)" : color }}>
      <div className="grid items-center gap-x-4 gap-y-3 px-3 py-3 xl:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_auto]">
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex min-w-0 items-start gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-md" style={{ backgroundColor: `${color}1f` }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold leading-tight">
              {title} <span className="font-normal text-muted-foreground">no {silo.name}</span>
            </span>
            <span className="mb-1 mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>
            <Status alert={alert} />
          </span>
        </button>
        <div className="flex items-center justify-between gap-3 max-xl:pl-[3.25rem] md:max-xl:justify-start md:max-xl:gap-6 xl:contents">
          <span className="xl:border-l-2 xl:border-primary/35 xl:pl-3">
            {point && point.kind === "ok" && !resolved ? (
              <>
                <span className="block text-[11px] leading-tight text-muted-foreground">Agora</span>
                <span className="block whitespace-nowrap text-xl font-bold leading-tight tabular-nums">
                  {fmt(point.value)} <span className="text-xs font-medium text-muted-foreground">°C</span>
                </span>
              </>
            ) : (
              <>
                <span className="block text-[11px] leading-tight text-muted-foreground">Grão</span>
                <span className="block text-sm font-semibold leading-tight">{silo.grain}</span>
              </>
            )}
          </span>
          <LevelBadge level={level} className={cn("w-[6.5rem] justify-center py-1", resolved && "opacity-60")} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 md:max-xl:pl-[3.25rem] xl:justify-end">
          {!resolved && <CareButton alert={alert} compact strong className="[&>button]:w-[6.75rem] sm:[&>button]:w-[7.25rem]" />}
          <Button asChild size="sm" variant="outline" className={cn("h-8 w-[6.75rem] sm:w-[7.25rem]", SOFT_HOVER)}>
            <Link to={`/dashboard/silos/${silo.id}${pointId ? `?ponto=${pointId}` : ""}`}>
              <ArrowUpRight /> Ver no silo
            </Link>
          </Button>
          <SiloMenu silo={silo} settings={settings} evaluation={evaluation} alert={alert} />
          <Button size="icon" variant="ghost" className={cn("h-8 w-8", SOFT_HOVER)} onClick={onToggle} aria-expanded={open} aria-controls={panelId} aria-label={open ? "Fechar os detalhes" : "Abrir os detalhes"}>
            <ChevronDown className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} />
          </Button>
        </div>
      </div>
      <div id={panelId} hidden={!open}>
        {open && <Detail alert={alert} now={now} />}
      </div>
    </li>
  );
}

/** os últimos resolvidos, bem discretos: clicar leva para a aba Resolvidos já com ele aberto */
function RecentResolved({ alerts, onPick }: { alerts: AlertItem[]; onPick: (a: AlertItem) => void }) {
  if (!alerts.length) return null;
  return (
    <Panel icon={CheckCircle2} title="Resolvidos há pouco" bodyClassName="">
      <ul className="divide-y divide-primary/25">
        {alerts.map((a) => (
          <li key={a.key}>
            <button type="button" onClick={() => onPick(a)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <Check className="h-4 w-4 shrink-0" style={{ color: LEVEL_COLOR.normal }} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium leading-tight">{a.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {a.item.silo.name}
                  {a.care?.note && ` · ${a.care.note}`}
                </span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{a.care ? ago((Date.now() - a.care.at) / 60_000) : ""}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** a ordem de aviso é a mesma para todos os silos: fica uma vez só na tela, não repetida em cada aviso */
function WhoIsTold() {
  const { contacts } = useSettings();
  return (
    <Panel
      icon={Users}
      title="Quem é avisado, nesta ordem"
      side={
        <Link to="/dashboard/settings?aba=avisos" className="flex items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-primary hover:underline">
          Mudar <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      }
      bodyClassName=""
    >
      <ol className="divide-y divide-primary/25 text-sm">
        {contacts.map((c, i) => (
          <li key={c.id} className="flex items-center gap-3 px-3 py-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium leading-tight">{c.name}</span>
              <span className="flex flex-wrap gap-x-2.5 text-xs text-muted-foreground">
                {c.channels.map((ch) => {
                  const Icon = CHANNEL[ch].icon;
                  return (
                    <span key={ch} className="flex items-center gap-1">
                      <Icon className="h-3 w-3" aria-hidden /> {CHANNEL[ch].label}
                    </span>
                  );
                })}
                {c.hours === "dia" && <span>só de dia</span>}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-primary/25 px-3 py-2 text-xs text-muted-foreground">Se ninguém marcar "Vi" ou "Vou cuidar", o aviso crítico passa para o próximo da lista.</p>
    </Panel>
  );
}

const AlertsPage = () => {
  usePageTitle("Alertas");
  const [now] = useState(() => Date.now());
  const alerts = useAlerts(now);
  const [params] = useSearchParams();
  const [group, setGroup] = useState<Group>("abertos");
  const [siloId, setSiloId] = useState("todos");
  const linked = params.get("aviso") ?? undefined;
  /** o cartão aberto: sem escolha, o primeiro da lista; `null` quando a pessoa fechou */
  const [picked, setPicked] = useState<string | null | undefined>(linked);

  const counts = useMemo(() => ({ abertos: alerts.filter((a) => groupOf(a) === "abertos").length, tratamento: alerts.filter((a) => groupOf(a) === "tratamento").length, resolvidos: alerts.filter((a) => groupOf(a) === "resolvidos").length }), [alerts]);
  const shown = useMemo(() => alerts.filter((a) => groupOf(a) === group && (siloId === "todos" || a.item.silo.id === siloId)), [alerts, group, siloId]);
  const recentResolved = useMemo(
    () => (group === "resolvidos" ? [] : alerts.filter((a) => a.status === "resolvido" && (siloId === "todos" || a.item.silo.id === siloId)).sort((a, b) => (b.care?.at ?? 0) - (a.care?.at ?? 0)).slice(0, 3)),
    [alerts, group, siloId],
  );
  const pager = usePager(shown, 8, `${group}:${siloId}`);
  const openKey = picked === null ? undefined : (pager.slice.find((a) => a.key === picked) ?? pager.slice[0])?.key;

  // quando um aviso muda de grupo (ex.: assumido), a lista acompanha
  useEffect(() => {
    const current = alerts.find((a) => a.key === picked);
    if (current && groupOf(current) !== group) setGroup(groupOf(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts]);

  const pending = counts.abertos + counts.tratamento;

  // o sininho e o Início abrem um aviso pelo endereço, mesmo com esta tela já aberta
  useEffect(() => {
    if (!linked) return;
    const a = alerts.find((x) => x.key === linked);
    if (!a) return;
    setGroup(groupOf(a));
    setSiloId("todos");
    setPicked(linked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked]);

  const pick = (a: AlertItem) => {
    setGroup(groupOf(a));
    setPicked(a.key);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="space-y-3">
      <PageHeader title="Alertas" description={pending ? `${pending} ${pending === 1 ? "aviso precisa" : "avisos precisam"} de alguém · ${counts.resolvidos} resolvidos` : "Nenhum aviso aberto. Um foco longe dos cabos pode não aparecer."} />
      <FilterBar>
        <Segmented<Group>
          label="Situação"
          value={group}
          onChange={(g) => {
            setGroup(g);
            setPicked(undefined);
          }}
          options={(Object.keys(GROUP_LABEL) as Group[]).map((g) => ({
            value: g,
            label: (
              <>
                {GROUP_LABEL[g]} <span className="tabular-nums opacity-70">{counts[g]}</span>
              </>
            ),
          }))}
        />
        <BarSpacer />
        <Select value={siloId} onValueChange={setSiloId}>
          <SelectTrigger aria-label="Silo" className="h-8 w-full text-xs sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SOFT_ITEMS}>
            <SelectItem value="todos">Todos os silos</SelectItem>
            {silos.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name} · {s.grain}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      {shown.length === 0 ? (
        <Empty
          icon={group === "resolvidos" ? Check : CheckCircle2}
          title={group === "abertos" ? "Nenhum aviso aberto" : group === "tratamento" ? "Ninguém cuidando de nada agora" : "Nada resolvido ainda"}
          text={
            group === "abertos"
              ? "Continue com as vistorias de rotina: um foco longe dos cabos pode não aparecer."
              : group === "tratamento"
                ? "Quando alguém apertar \"Vou cuidar\", o aviso vem para cá."
                : "Os avisos marcados como resolvidos ficam aqui, com o que foi feito."
          }
          className="rounded-lg border border-primary/40 bg-card"
        />
      ) : (
        <>
          <ul className="space-y-2.5" aria-label={GROUP_LABEL[group]}>
            {pager.slice.map((a) => (
              <AlertCard key={a.key} alert={a} now={now} open={a.key === openKey} onToggle={() => setPicked(a.key === openKey ? null : a.key)} />
            ))}
          </ul>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="avisos" />
        </>
      )}
      <div className={cn("grid items-start gap-3", recentResolved.length > 0 && "lg:grid-cols-2")}>
        <RecentResolved alerts={recentResolved} onPick={pick} />
        <WhoIsTold />
      </div>
      <p className="text-xs text-muted-foreground">Avisos de exemplo gerados pelas regras de temperatura. Limites a validar com um agrônomo.</p>
    </div>
  );
};

export default AlertsPage;
