/**
 * A página do motorista (/carga/:token): sem login, sem menu. Celular primeiro; em tablet e
 * computador fica a mesma coluna, centralizada. Letra maior e contraste alto: é lida na estrada, com sol.
 * Mostra a carga, as etapas com UM botão grande para o próximo passo e o compartilhar posição.
 */
import { useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { ArrowRight, Loader2, MapPin, Navigation, Phone, Route, Truck, Undo2 } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import DeliverDialog from "@/components/driver/DeliverDialog";
import { mapsLink, phoneDigits, STAGE_TONE, wazeLink } from "@/components/driver/links";
import PositionSharing, { type Fix } from "@/components/driver/PositionSharing";
import StageTimeline from "@/components/driver/StageTimeline";
import { useDriverLoad } from "@/components/driver/useDriverLoad";
import Panel from "@/components/silo/Panel";
import { fmtDayLong, relativeDay } from "@/lib/dates";
import { STAGE_LABEL, type Stage } from "@/lib/driverStore";
import { PERIOD_LABEL, STATUS_LABEL } from "@/lib/logisticsStore";
import { usePageTitle } from "@/lib/usePageTitle";

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const Shell = ({ children, title }: { children: ReactNode; title?: string }) => (
  <div className="app flex min-h-screen flex-col bg-background text-base text-foreground">
    <header className="border-b-2 border-primary bg-card">
      <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
          <Truck className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold leading-tight">{title ?? "Sua carga"}</p>
          <p className="text-sm text-muted-foreground">Área do motorista</p>
        </div>
      </div>
    </header>
    <main className="mx-auto w-full max-w-md flex-1 space-y-3 p-3">{children}</main>
    <footer className="py-4 text-center text-sm text-muted-foreground">AgroMonitor</footer>
  </div>
);

const DriverPage = () => {
  usePageTitle("Sua carga");
  const { token = "" } = useParams();
  const { state, view, busy, advance, undo, sendPosition } = useDriverLoad(token);
  const [fix, setFix] = useState<Fix | undefined>();
  const [delivering, setDelivering] = useState(false);

  if (state.kind === "loading") {
    return (
      <Shell>
        <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-card p-4 text-base text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Abrindo a carga…
        </div>
      </Shell>
    );
  }

  if (state.kind !== "ok" || !view) {
    return (
      <Shell title="Carga não encontrada">
        <Panel icon={Truck} title={state.kind === "error" ? "Sem conexão" : "Link não encontrado ou vencido"}>
          <p className="text-base">{state.kind === "error" ? "Não deu para abrir a carga agora. Confira a internet e tente de novo." : "Este link não abre mais nenhuma carga. Pode ter vencido ou ter sido digitado errado."}</p>
          <p className="mt-2 text-base text-muted-foreground">Fale com a fazenda e peça um link novo pelo WhatsApp.</p>
        </Panel>
      </Shell>
    );
  }

  const { summary, current, next, events } = view;
  const cancelled = summary.status === "cancelada";
  const closed = cancelled || current === "entregue";
  const pos = fix ? { lat: fix.lat, lon: fix.lon } : {};

  const onAdvance = async (stage: Stage) => {
    if (stage === "entregue") {
      setDelivering(true);
      return;
    }
    try {
      if (await advance(stage, pos)) toast.success(STAGE_LABEL[stage], { description: "A fazenda já foi avisada." });
    } catch {
      toast.error("Não deu para marcar agora", { description: "Confira a internet e toque de novo." });
    }
  };

  const onDeliver = async (data: { ticketNo: string; netT: number; note?: string }) => {
    try {
      if (await advance("entregue", { ...pos, ...data })) {
        setDelivering(false);
        toast.success("Entrega confirmada", { description: `${fmtT(data.netT)} t · ticket ${data.ticketNo}. Boa viagem de volta!` });
      }
    } catch {
      toast.error("Não deu para confirmar agora", { description: "Confira a internet e toque de novo." });
    }
  };

  const onUndo = async () => {
    try {
      toast((await undo()) ? "Último passo desfeito" : "Nada para desfazer");
    } catch {
      toast.error("Não deu para desfazer agora");
    }
  };

  const farmPhone = summary.farmPhone ? phoneDigits(summary.farmPhone) : "";
  const hasDest = summary.lat !== undefined && summary.lon !== undefined;
  const lastEvent = events[events.length - 1];
  const dayText = fmtDayLong(summary.day);
  const dayShort = dayText.includes(", ") ? dayText.split(", ")[1] : dayText;

  return (
    <Shell title={summary.farmName}>
      <Panel icon={Truck} title={`Carga ${summary.loadId}`} side={<Chip tone={current ? STAGE_TONE[current] : "slate"} className="text-sm">{cancelled ? STATUS_LABEL.cancelada : current ? STAGE_LABEL[current] : STATUS_LABEL[summary.status]}</Chip>} bodyClassName="">
        <p className="flex items-center gap-2 border-b-2 border-primary/35 px-3 py-2.5 text-lg font-semibold leading-tight">
          <span className="truncate">{summary.siloName}</span>
          <ArrowRight className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <span className="truncate">{summary.buyer}</span>
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-3 py-2.5 text-base">
          <dt className="text-muted-foreground">Quanto</dt>
          <dd className="font-semibold tabular-nums">
            {fmtT(summary.plannedT)} t{summary.grain ? <span className="font-normal"> de {summary.grain.toLowerCase()}</span> : ""}
          </dd>
          <dt className="text-muted-foreground">Quando</dt>
          <dd className="tabular-nums">
            <b className="font-semibold">{relativeDay(summary.day)}</b>, {dayShort} · {PERIOD_LABEL[summary.period].toLowerCase()}
          </dd>
          <dt className="text-muted-foreground">Destino</dt>
          <dd className="min-w-0 break-words">{summary.place ?? summary.buyer}</dd>
          {summary.driverName && (
            <>
              <dt className="text-muted-foreground">Motorista</dt>
              <dd>{summary.driverName}</dd>
            </>
          )}
          {summary.vehicle && (
            <>
              <dt className="text-muted-foreground">Caminhão</dt>
              <dd>{summary.vehicle}</dd>
            </>
          )}
          {summary.note && (
            <>
              <dt className="text-muted-foreground">Recado</dt>
              <dd className="min-w-0 break-words font-medium">{summary.note}</dd>
            </>
          )}
        </dl>
      </Panel>

      <Panel
        icon={Route}
        title="Etapas"
        side={
          <MoreMenu
            title={`Carga ${summary.loadId}`}
            items={[
              { label: "Desfazer último passo", icon: Undo2, onSelect: () => void onUndo(), disabled: busy || !lastEvent || lastEvent.stage === "entregue" },
              ...(farmPhone ? [{ label: "Ligar para a fazenda", icon: Phone, href: `tel:${farmPhone}` }] : []),
              ...(hasDest ? ["sep" as const, { label: "Abrir destino no Google Maps", icon: Navigation, href: mapsLink(summary.lat!, summary.lon!) }, { label: "Abrir destino no Waze", icon: Navigation, href: wazeLink(summary.lat!, summary.lon!) }] : []),
            ]}
          />
        }
        bodyClassName=""
      >
        <StageTimeline events={events} current={current} next={cancelled ? undefined : next} busy={busy} closedText={cancelled ? "A fazenda cancelou esta carga. Se tiver dúvida, ligue para lá." : "Entrega confirmada. Obrigado!"} onAdvance={(s) => void onAdvance(s)} />
      </Panel>

      <Panel icon={MapPin} title="Minha posição" bodyClassName="">
        <PositionSharing storageKey={`agromonitor_share_${view.token}`} disabled={closed} onFix={setFix} onSend={(f) => sendPosition({ lat: f.lat, lon: f.lon, speed: f.speed, accuracy: f.accuracy })} />
      </Panel>

      <p className="px-1 text-sm text-muted-foreground">{view.live ? "Tudo o que você marca aqui chega na hora para a fazenda." : "Modo exemplo: funciona neste navegador, junto com a tela da fazenda."}</p>

      <DeliverDialog open={delivering} onOpenChange={setDelivering} plannedT={summary.plannedT} busy={busy} onConfirm={(d) => void onDeliver(d)} />
    </Shell>
  );
};

export default DriverPage;
