/** A central: a situação agora, o equipamento e o caminho que a leitura faz até o celular */
import type { ReactNode } from "react";
import { Activity, BatteryMedium, Calendar, Clock, Cpu, Plug, Radio, RadioTower, Signal, Wifi } from "lucide-react";
import Chip from "@/components/app/Chip";
import Stat from "@/components/app/Stat";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR } from "@/components/silo/ui";
import { batteryLabel, gateway, nodes, signalLabel } from "@/data/equipment";
import { HOUR, LAST_AGE_MIN } from "@/data/siloData";
import { fmtDay, parseDay } from "@/lib/dates";
import type { SiloItem } from "@/lib/siloStore";
import ChainDiagram from "./ChainDiagram";
import { fmtDbm, moistureSendingAll, sendingAll } from "./sensors";

const int = (n: number) => n.toLocaleString("pt-BR");

/** "há 9 meses" desde a instalação */
function sinceInstall(installedAt: string, now: number) {
  const months = Math.round((now - parseDay(installedAt).getTime()) / (30.4 * 24 * HOUR));
  if (months < 1) return "neste mês";
  return months === 1 ? "há 1 mês" : `há ${months} meses`;
}

/** bloco de cinco números com um subtítulo: 5 por linha na tela larga, 2 no celular (o primeiro ocupa a linha) */
const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="p-3">
    <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
    <div className="mt-1.5 grid grid-cols-2 gap-2 md:grid-cols-5 [&>*:first-child]:col-span-2 md:[&>*:first-child]:col-span-1">{children}</div>
  </div>
);

const GatewayPanel = ({ items, contacts, now = Date.now() }: { items: SiloItem[]; contacts: number; now?: number }) => {
  const connected = LAST_AGE_MIN <= gateway.intervalMin;
  const { sending, total } = sendingAll(items);
  const wet = moistureSendingAll(items, now);
  const nodesOk = nodes.filter((n) => n.lastSeenMin <= gateway.intervalMin).length;
  const perDay = Math.round(total * ((24 * 60) / gateway.intervalMin));
  const battery = gateway.backupBattery;
  const batteryColor = battery >= 50 ? LEVEL_COLOR.normal : battery >= 20 ? LEVEL_COLOR.atencao : LEVEL_COLOR.critico;

  const steps = [
    { title: "Temperatura nos cabos", sub: `${sending} de ${total} sensores enviando`, ok: sending === total },
    { title: "Umidade e CO₂", sub: `${wet.sending} de ${wet.total} sensores enviando`, ok: wet.sending === wet.total },
    { title: "Módulo do silo", sub: `${nodesOk} de ${nodes.length} em contato`, ok: nodesOk === nodes.length },
    { title: "Central", sub: `${gateway.id} · ${gateway.network}`, ok: connected },
    { title: "Nuvem AgroMonitor", sub: `leitura ${ago(LAST_AGE_MIN)}`, ok: connected },
    { title: "Seu celular", sub: contacts ? `${contacts} ${contacts === 1 ? "contato avisado" : "contatos avisados"}` : "nenhum contato cadastrado", ok: contacts > 0 },
  ];

  return (
    <Panel
      icon={Cpu}
      title={`Central ${gateway.id}`}
      side={
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground max-sm:hidden">{gateway.model}</span>
          <Chip tone={connected ? "green" : "amber"} icon={Radio}>
            {connected ? "Em contato" : "Sem contato"}
          </Chip>
        </div>
      }
      bodyClassName=""
    >
      <Block title="Situação">
        <Stat icon={Clock} label="Última leitura" value={ago(LAST_AGE_MIN)} hint={connected ? `dentro do esperado: envia a cada ${gateway.intervalMin} min` : `atrasada: deveria enviar a cada ${gateway.intervalMin} min`} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={RadioTower} label="Módulos" value={`${nodesOk} de ${nodes.length}`} hint="em contato" color={nodesOk === nodes.length ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Activity} label="Sensores" value={`${sending} de ${total}`} hint="enviando" color={sending === total ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Signal} label="Sinal" value={signalLabel(gateway.signalDbm)} hint={fmtDbm(gateway.signalDbm)} />
        <Stat icon={BatteryMedium} label="Bateria de reserva" value={battery} unit="%" hint={batteryLabel(battery)} color={batteryColor} />
      </Block>
      <div className="border-t-2 border-primary/35">
        <Block title="Equipamento">
          <Stat icon={Plug} label="Energia" value={gateway.power} hint="a reserva entra se faltar luz" />
          <Stat icon={Wifi} label="Rede" value={gateway.network} hint={gateway.carrier} />
          <Stat icon={Cpu} label="Firmware" value={gateway.firmware} hint="atualiza sozinho" />
          <Stat icon={Calendar} label="Instalada em" value={fmtDay(gateway.installedAt)} hint={sinceInstall(gateway.installedAt, now)} />
          <Stat icon={Activity} label="Leituras por dia" value={int(perDay)} hint={`${total} sensores a cada ${gateway.intervalMin} min`} />
        </Block>
      </div>
      <div className="border-t-2 border-primary/35 p-3">
        <h3 className="text-xs font-semibold text-muted-foreground">Caminho da leitura</h3>
        <ChainDiagram steps={steps} className="mt-1.5" />
        <p className="mt-1.5 text-xs text-muted-foreground">Bolinha verde: em contato. Amarela: algo falta nesse trecho.</p>
      </div>
    </Panel>
  );
};

export default GatewayPanel;
