/** como a central envia e como ela está agora */
import { useState } from "react";
import { BatteryMedium, Clock, Cpu, Plug, Radio, RadioTower, Signal } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import Stat from "@/components/app/Stat";
import { fmtDbm, sendingAll } from "@/components/equipment/sensors";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR, Segmented, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Settings } from "@/data/farm";
import { batteryLabel, gateway, signalLabel } from "@/data/equipment";
import { LAST_AGE_MIN } from "@/data/siloData";
import { updateSettings, useSettings } from "@/lib/settingsStore";
import type { SiloItem } from "@/lib/siloStore";

type Connection = Settings["connection"];
type Network = Connection["network"];

const INTERVALS = [15, 30, 60];
const KEEP_DAYS = [7, 15, 30];

const ConnectionTab = ({ items }: { items: SiloItem[] }) => {
  const { connection } = useSettings();
  const [testing, setTesting] = useState(false);
  const connected = LAST_AGE_MIN <= gateway.intervalMin;
  const { sending } = sendingAll(items);

  const save = (patch: Partial<Connection>) => {
    updateSettings({ connection: { ...connection, ...patch } });
    toast.success("Enviado para a central", { description: "Vale no próximo contato." });
  };

  const test = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.success("Central respondeu", { description: `Sinal ${signalLabel(gateway.signalDbm).toLowerCase()} (${fmtDbm(gateway.signalDbm)}), ${sending} sensores enviando` });
    }, 1500);
  };

  return (
    <div className="space-y-3">
      <Panel icon={Radio} title="Como a central envia" bodyClassName="">
        <div className="grid divide-y-2 divide-primary/35 sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0 [&>*]:px-3 [&>*]:py-2.5">
          <Field label="Rede" hint="Como a central chega à internet">
            <Segmented<Network>
              label="Rede"
              value={connection.network}
              onChange={(network) => save({ network })}
              options={[
                { value: "4G", label: "4G" },
                { value: "Wi-Fi", label: "Wi-Fi" },
                { value: "Rádio", label: "Rádio" },
              ]}
            />
          </Field>
          <Field label="Intervalo de envio" htmlFor="conn-interval" hint="Intervalo menor gasta mais bateria de reserva">
            <Select value={String(connection.intervalMin)} onValueChange={(v) => save({ intervalMin: Number(v) })}>
              <SelectTrigger id="conn-interval" className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {INTERVALS.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    a cada {m} min
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Guardar leituras na central por" htmlFor="conn-keep" hint="Se faltar internet, nada se perde nesse prazo">
            <Select value={String(connection.keepDays)} onValueChange={(v) => save({ keepDays: Number(v) })}>
              <SelectTrigger id="conn-keep" className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {KEEP_DAYS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d} dias
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Panel>

      <Panel
        icon={RadioTower}
        title="Estado agora"
        side={
          <Button size="sm" className="h-7 text-xs" onClick={test} disabled={testing}>
            {testing ? "Testando…" : "Testar conexão"}
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat icon={Cpu} label="Central" value={gateway.id} hint={`firmware ${gateway.firmware}`} />
          <Stat icon={Signal} label="Sinal" value={signalLabel(gateway.signalDbm)} hint={fmtDbm(gateway.signalDbm)} />
          <Stat icon={BatteryMedium} label="Bateria de reserva" value={gateway.backupBattery} unit="%" hint={batteryLabel(gateway.backupBattery)} color={gateway.backupBattery >= 50 ? LEVEL_COLOR.normal : gateway.backupBattery >= 20 ? LEVEL_COLOR.atencao : LEVEL_COLOR.critico} />
          <Stat icon={Plug} label="Energia" value={gateway.power} hint={gateway.network} />
          <Stat icon={Clock} label="Última leitura" value={ago(LAST_AGE_MIN)} hint={connected ? "em contato" : "sem contato"} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
          <Stat icon={Radio} label="Envia a cada" value={gateway.intervalMin} unit="min" hint="configuração em uso na central" />
        </div>
      </Panel>
    </div>
  );
};

export default ConnectionTab;
