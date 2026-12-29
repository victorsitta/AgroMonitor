/** A central: números do equipamento e o caminho que a leitura faz até o celular */
import { Activity, BatteryMedium, Calendar, Clock, Cpu, Plug, Radio, RadioTower, Signal, Wifi } from "lucide-react";
import Stat from "@/components/app/Stat";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR } from "@/components/silo/ui";
import { batteryLabel, gateway, nodes, signalLabel } from "@/data/equipment";
import { LAST_AGE_MIN } from "@/data/siloData";
import { fmtDay } from "@/lib/dates";
import type { SiloItem } from "@/lib/siloStore";
import ChainDiagram from "./ChainDiagram";
import { fmtDbm, sendingAll } from "./sensors";

const int = (n: number) => n.toLocaleString("pt-BR");

const GatewayPanel = ({ items, contacts }: { items: SiloItem[]; contacts: number }) => {
  const connected = LAST_AGE_MIN <= gateway.intervalMin;
  const { sending, total } = sendingAll(items);
  const nodesOk = nodes.filter((n) => n.lastSeenMin <= gateway.intervalMin).length;
  const perDay = Math.round(total * ((24 * 60) / gateway.intervalMin));
  const battery = gateway.backupBattery;
  const batteryColor = battery >= 50 ? LEVEL_COLOR.normal : battery >= 20 ? LEVEL_COLOR.atencao : LEVEL_COLOR.critico;

  const steps = [
    { title: "Sensores nos cabos", sub: `${sending} de ${total} enviando`, ok: sending === total },
    { title: "Módulo do silo", sub: `${nodesOk} de ${nodes.length} em contato`, ok: nodesOk === nodes.length },
    { title: "Central", sub: `${gateway.id} · ${gateway.network}`, ok: connected },
    { title: "Nuvem AgroMonitor", sub: `leitura ${ago(LAST_AGE_MIN)}`, ok: connected },
    { title: "Seu celular", sub: contacts ? `${contacts} ${contacts === 1 ? "contato" : "contatos"}` : "nenhum contato", ok: contacts > 0 },
  ];

  return (
    <Panel icon={Cpu} title={`Central ${gateway.id}`} side={<span className="text-xs text-muted-foreground max-sm:hidden">{gateway.model}</span>} bodyClassName="">
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 xl:grid-cols-5">
        <Stat icon={Radio} label="Situação" value={connected ? "Em contato" : "Sem contato"} hint={`envia a cada ${gateway.intervalMin} min`} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Clock} label="Última leitura" value={ago(LAST_AGE_MIN)} hint={connected ? "dentro do esperado" : "atrasada"} />
        <Stat icon={Signal} label="Sinal" value={signalLabel(gateway.signalDbm)} hint={fmtDbm(gateway.signalDbm)} />
        <Stat icon={BatteryMedium} label="Bateria de reserva" value={battery} unit="%" hint={batteryLabel(battery)} color={batteryColor} />
        <Stat icon={Plug} label="Energia" value={gateway.power} hint="a reserva entra se faltar luz" />
        <Stat icon={Wifi} label="Rede" value={gateway.network} hint={gateway.carrier} />
        <Stat icon={Cpu} label="Firmware" value={gateway.firmware} hint="atualiza sozinho" />
        <Stat icon={Calendar} label="Instalada em" value={fmtDay(gateway.installedAt)} hint={gateway.installedAt.slice(0, 4)} />
        <Stat icon={RadioTower} label="Módulos" value={`${nodesOk} de ${nodes.length}`} hint="em contato com a central" color={nodesOk === nodes.length ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
        <Stat icon={Activity} label="Leituras por dia" value={int(perDay)} hint={`${total} sensores × 24 h`} />
      </div>
      <div className="border-t-2 border-primary/35 p-3">
        <h3 className="text-xs font-semibold text-muted-foreground">Caminho da leitura</h3>
        <ChainDiagram steps={steps} className="mt-2" />
        <p className="mt-1.5 text-xs text-muted-foreground">Bolinha verde: em contato. Amarela: algo falta nesse trecho.</p>
      </div>
    </Panel>
  );
};

export default GatewayPanel;
