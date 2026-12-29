/**
 * Alertas: lista e detalhe na mesma tela. Um aviso = um problema; cada um diz o que fazer
 * e quem é avisado, e anda de aberto → visto → em tratamento → resolvido.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Ban, Bell, BellRing, Check, CheckCircle2, ChevronRight, Eye, Hand, Mail, MessageCircle, Phone, Smartphone, Users } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Pager, { usePager } from "@/components/app/Pager";
import PageHeader from "@/components/app/PageHeader";
import CareButton from "@/components/alerts/CareButton";
import Panel from "@/components/silo/Panel";
import SiloDiagram from "@/components/silo/SiloDiagram";
import SiloMenu from "@/components/silo/SiloMenu";
import TrendChart from "@/components/silo/TrendChart";
import { ago, BarSpacer, FilterBar, LevelBadge, LEVEL_COLOR, LEVEL_ICON, Segmented, SOFT_ITEMS } from "@/components/silo/ui";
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

function AlertRow({ alert, selected, onSelect }: { alert: AlertItem; selected: boolean; onSelect: () => void }) {
  const { item, level, title, status, care, openedAt } = alert;
  const resolved = status === "resolvido";
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "relative flex w-full items-center gap-2 py-2.5 pl-5 pr-2 text-left outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          selected && "bg-primary/[0.06]",
        )}
      >
        <span aria-hidden className="absolute inset-y-2.5 left-2 w-1 rounded-full" style={{ backgroundColor: resolved ? "hsl(var(--muted-foreground) / 0.4)" : LEVEL_COLOR[level] }} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className={cn("min-w-0 flex-1 truncate text-sm font-semibold", resolved && "font-medium text-muted-foreground")}>
              {title} <span className="font-normal text-muted-foreground">· {item.silo.name}</span>
            </span>
            <LevelBadge level={level} className={cn(resolved && "opacity-60")} />
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">{resolved && care ? `Resolvido ${ago((Date.now() - care.at) / 60_000)}` : `Aberto ${ago((Date.now() - openedAt) / 60_000)}`}</span>
            {status === "visto" && <Chip tone="slate" icon={Eye}>Visto</Chip>}
            {status === "cuidando" && <Chip tone="blue" icon={Hand}>Você</Chip>}
            {resolved && alert.active && <Chip tone="amber">Ainda acontece</Chip>}
          </span>
        </span>
        <ChevronRight className={cn("h-4 w-4 shrink-0 text-muted-foreground/60", selected && "text-primary")} aria-hidden />
      </button>
    </li>
  );
}

/** os últimos resolvidos, bem discretos, para a lista não acabar num vazio */
function RecentResolved({ alerts, onPick }: { alerts: AlertItem[]; onPick: (a: AlertItem) => void }) {
  if (!alerts.length) return null;
  return (
    <div className="border-t-2 border-primary/35">
      <h3 className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-xs font-semibold text-muted-foreground">
        <CheckCircle2 className="h-3.5 w-3.5" style={{ color: LEVEL_COLOR.normal }} aria-hidden /> Resolvidos há pouco
      </h3>
      <ul className="divide-y divide-primary/20">
        {alerts.map((a) => (
          <li key={a.key}>
            <button type="button" onClick={() => onPick(a)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs outline-none transition-colors hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                <span className="font-medium text-foreground">{a.title}</span> · {a.item.silo.name}
              </span>
              <span className="shrink-0 whitespace-nowrap text-muted-foreground">{a.care ? ago((Date.now() - a.care.at) / 60_000) : ""}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Detail({ alert, now, onBack }: { alert: AlertItem; now: number; onBack: () => void }) {
  const { item, title, detail, steps, level, pointId, status, care, active, past } = alert;
  const { silo, settings, evaluation } = item;
  const { contacts } = useSettings();
  const point = evaluation.points.find((p) => p.id === pointId);
  const notified = contacts;
  return (
    <Panel
      icon={BellRing}
      title={
        <span className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="-ml-1 h-7 w-7 lg:hidden" onClick={onBack} aria-label="Voltar à lista">
            <ArrowLeft />
          </Button>
          {title} <span className="font-medium text-muted-foreground">· {silo.name}</span>
        </span>
      }
      side={<LevelBadge level={level} />}
      bodyClassName=""
    >
      <div className="grid gap-x-5 gap-y-3 p-3 xl:grid-cols-[minmax(16rem,1fr)_minmax(13rem,16rem)]">
        <div className="min-w-0 space-y-2">
          <p className="text-sm">
            <span className="text-muted-foreground">{detail}</span>
            {past && <span className="block text-xs text-muted-foreground">Aberto em {fmtDateTime(past.openedAt)} · resolvido em {fmtDateTime(past.resolvedAt)}</span>}
          </p>
          {settings.state === "expurgo" && (
            <p role="alert" className="flex w-fit items-center gap-2 rounded-md border-2 border-destructive px-2.5 py-1 text-sm font-semibold">
              <Ban className="h-4 w-4 text-destructive" aria-hidden /> Em expurgo: NÃO ENTRAR no silo.
            </p>
          )}
          {steps.length > 0 && (
            <ol aria-label="O que fazer" className="list-none divide-y divide-primary/20 rounded-md border border-primary/30 bg-muted/40 text-sm">
              {steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2.5 px-2.5 py-1.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold tabular-nums text-primary" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="min-w-0 leading-snug">{s}</span>
                </li>
              ))}
            </ol>
          )}
          {care && (
            <p className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-sm">
              {status === "resolvido" ? <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: LEVEL_COLOR.normal }} aria-hidden /> : <Hand className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
              <span>
                <b>{CARE_LABEL[care.status]}</b> em {fmtDateTime(care.at)}
                {care.note && <span className="text-muted-foreground"> · {care.note}</span>}
                {status === "resolvido" && active && <span className="block text-xs text-muted-foreground">O sensor ainda marca o problema. Se precisar, reabra em "Mais ações".</span>}
              </span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-primary/25 pt-2.5">
            <Button asChild size="sm" className="h-8">
              <Link to={`/dashboard/silos/${silo.id}${pointId ? `?ponto=${pointId}` : ""}`}>
                <ArrowUpRight /> Ver no silo
              </Link>
            </Button>
            <CareButton alert={alert} compact />
            <SiloMenu silo={silo} settings={settings} evaluation={evaluation} alert={alert} />
          </div>
        </div>
        <figure className="flex flex-col items-center justify-center gap-1 rounded-md border border-primary/25 bg-muted/40 p-2">
          <SiloDiagram silo={silo} settings={settings} evaluation={evaluation} selected={pointId} className="h-48 w-full max-w-xs xl:h-auto xl:max-h-56" />
          <figcaption className="text-[11px] text-muted-foreground">{point ? `Cabo ${point.cableLabel}, ${point.height} m, em destaque` : "Corte do silo agora"}</figcaption>
        </figure>
      </div>
      {point && point.kind === "ok" && (
        <div className="border-t-2 border-primary/35 p-3">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Cabo {point.cableLabel}, {point.height} m <span className="font-normal">· últimos 14 dias</span>
          </h3>
          <TrendChart silo={silo} point={point} now={now} className="mt-1" />
        </div>
      )}
      <div className="border-t-2 border-primary/35 p-3">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Users className="h-3.5 w-3.5" aria-hidden /> Quem é avisado, nesta ordem
        </h3>
        <ol className="mt-1 grid gap-1 text-sm [grid-template-columns:repeat(auto-fit,minmax(11rem,1fr))]">
          {notified.map((c, i) => (
            <li key={c.id} className="flex items-start gap-2 rounded-md border border-primary/40 px-2.5 py-1.5">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                  {c.channels.map((ch) => {
                    const Icon = CHANNEL[ch].icon;
                    return (
                      <span key={ch} className="flex items-center gap-0.5">
                        <Icon className="h-3 w-3" aria-hidden /> {CHANNEL[ch].label}
                      </span>
                    );
                  })}
                  {c.hours === "dia" && <span>· só de dia</span>}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Se ninguém marcar "Vi" ou "Vou cuidar", o aviso crítico passa para o próximo contato e liga. Mude a ordem em{" "}
          <Link to="/dashboard/settings?aba=avisos" className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
            Configurações <ArrowUpRight className="h-3 w-3" aria-hidden />
          </Link>
          .
        </p>
      </div>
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
  const [picked, setPicked] = useState<string | undefined>(params.get("aviso") ?? undefined);
  const [showDetail, setShowDetail] = useState(Boolean(params.get("aviso")));

  const counts = useMemo(() => ({ abertos: alerts.filter((a) => groupOf(a) === "abertos").length, tratamento: alerts.filter((a) => groupOf(a) === "tratamento").length, resolvidos: alerts.filter((a) => groupOf(a) === "resolvidos").length }), [alerts]);
  const shown = useMemo(() => alerts.filter((a) => groupOf(a) === group && (siloId === "todos" || a.item.silo.id === siloId)), [alerts, group, siloId]);
  const recentResolved = useMemo(
    () => (group === "resolvidos" ? [] : alerts.filter((a) => a.status === "resolvido" && (siloId === "todos" || a.item.silo.id === siloId)).sort((a, b) => (b.care?.at ?? 0) - (a.care?.at ?? 0)).slice(0, 3)),
    [alerts, group, siloId],
  );
  const pager = usePager(shown, 12, `${group}:${siloId}`);
  const selected = shown.find((a) => a.key === picked) ?? shown[0];

  // quando um aviso muda de grupo (ex.: assumido), a lista acompanha
  useEffect(() => {
    const current = alerts.find((a) => a.key === picked);
    if (current && groupOf(current) !== group) setGroup(groupOf(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts]);

  const pending = counts.abertos + counts.tratamento;

  const pick = (a: AlertItem) => {
    setGroup(groupOf(a));
    setPicked(a.key);
    setShowDetail(true);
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
            setShowDetail(false);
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

      <div className="grid items-start gap-3 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Panel
          icon={Bell}
          title={GROUP_LABEL[group]}
          side={<span className="text-xs text-muted-foreground tabular-nums">{shown.length === 1 ? "1 aviso" : `${shown.length} avisos`}</span>}
          className={cn("lg:max-h-[calc(100dvh-10rem)]", showDetail && "max-lg:hidden")}
          bodyClassName="flex flex-col overflow-y-auto"
        >
          {shown.length === 0 ? (
            <Empty
              icon={group === "resolvidos" ? Check : CheckCircle2}
              title={group === "abertos" ? "Nenhum aviso aberto" : group === "tratamento" ? "Ninguém cuidando de nada agora" : "Nada resolvido ainda"}
              text={group === "abertos" ? "Continue com as vistorias de rotina: um foco longe dos cabos pode não aparecer." : group === "tratamento" ? "Quando alguém apertar \"Vou cuidar\", o aviso vem para cá." : "Os avisos marcados como resolvidos ficam aqui, com o que foi feito."}
            />
          ) : (
            <ul className="divide-y divide-primary/25">
              {pager.slice.map((a) => (
                <AlertRow
                  key={a.key}
                  alert={a}
                  selected={a.key === selected?.key}
                  onSelect={() => {
                    setPicked(a.key);
                    setShowDetail(true);
                  }}
                />
              ))}
            </ul>
          )}
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="avisos" className="sticky bottom-0 bg-card" />
          <RecentResolved alerts={recentResolved} onPick={pick} />
        </Panel>
        <div className={cn("min-w-0", !showDetail && "max-lg:hidden")}>
          {selected ? (
            <Detail key={selected.key} alert={selected} now={now} onBack={() => setShowDetail(false)} />
          ) : (
            <Panel icon={BellRing} title="Detalhe do aviso" bodyClassName="">
              <Empty icon={group === "abertos" ? LEVEL_ICON.normal : Bell} title={group === "abertos" ? "Nada esperando por você" : "Escolha um aviso na lista"} text={group === "abertos" ? "Quando um sensor pedir atenção, o aviso aparece aqui com o que fazer." : "O detalhe mostra o que aconteceu, o que fazer e quem foi avisado."} />
            </Panel>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Avisos de exemplo gerados pelas regras de temperatura. Limites a validar com um agrônomo.</p>
    </div>
  );
};

export default AlertsPage;
