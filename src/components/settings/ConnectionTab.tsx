/** o banco (exemplo ou ao vivo), como a central envia e como ela está agora */
import { useState } from "react";
import { AlertTriangle, BatteryMedium, Check, ChevronDown, Clock, Cloud, Copy, Cpu, Database, Eye, EyeOff, KeyRound, Laptop, ListOrdered, Plug, PlugZap, Radio, RadioTower, Signal, Warehouse, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Field from "@/components/app/Field";
import MoreMenu from "@/components/app/MoreMenu";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { fmtDbm, sendingAll } from "@/components/equipment/sensors";
import Panel from "@/components/silo/Panel";
import { ago, LEVEL_COLOR, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Settings } from "@/data/farm";
import { batteryLabel, gateway, signalLabel } from "@/data/equipment";
import { LAST_AGE_MIN } from "@/data/siloData";
import { maskKey, useFarmInfo } from "@/lib/backend/farmInfo";
import { useBackendStatus } from "@/lib/backend/status";
import { ingestUrl, isLocalBackend, projectLabel, testConnection } from "@/lib/backend/supabase";
import { fmtDateTime } from "@/lib/dates";
import { updateSettings, useSettings } from "@/lib/settingsStore";
import type { SiloItem } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

type Connection = Settings["connection"];
type Network = Connection["network"];

const INTERVALS = [15, 30, 60];
const KEEP_DAYS = [7, 15, 30];
const README_URL = "https://github.com/victorsitta/AgroMonitor#11-ligar-o-banco";

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copiado`, { description: "Cole na configuração da central." });
  } catch {
    toast.error("Não deu para copiar", { description: "Selecione o texto e copie à mão." });
  }
}

/** o caminho do computador: Docker + um comando */
const LOCAL_STEPS = [
  "Instale o Docker Desktop (winget install -e --id Docker.DockerDesktop) e abra uma vez.",
  "Na pasta do projeto rode: npm run db:start — cria o banco, as tabelas e a Fazenda Santa Luzia de exemplo, e preenche o .env.local.",
  "Reinicie o npm run dev e entre com demo@exemplo.com / agromonitor123.",
  "Em outro terminal: npm run db:functions (funções) e npm run db:simular (uma central de mentira mandando leituras a cada minuto).",
  "Studio em http://127.0.0.1:54323 · e-mails locais em http://127.0.0.1:54324.",
];

/** o caminho da nuvem: um projeto no Supabase */
const CLOUD_STEPS = [
  "Crie um projeto em supabase.com e rode: npx supabase@3 link --project-ref <ref> e npx supabase@3 db push (manda as migrações).",
  "Publique as funções: npx supabase@3 functions deploy ingest send-email notify admin --no-verify-jwt.",
  "Cadastre os segredos (npx supabase@3 secrets set RESEND_API_KEY=… EMAIL_FROM=…).",
  "No Cloudflare, nas variáveis de Build (ou no .env.local), cadastre VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY e publique de novo.",
  "Entre de novo: a fazenda é criada no banco e esta aba mostra a chave de cada silo para a central.",
];

function Steps({ icon: Icon, title, steps }: { icon: LucideIcon; title: string; steps: string[] }) {
  return (
    <div className="min-w-0 flex-1 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-semibold">
        <Icon className="h-4 w-4 text-primary" aria-hidden /> {title}
      </p>
      <ol className="mt-2 space-y-1.5 text-muted-foreground">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2">
            <span aria-hidden className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary tabular-nums">
              {i + 1}
            </span>
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function HowTo() {
  return (
    <>
      <div className="grid divide-y-2 divide-primary/35 sm:grid-cols-2 sm:divide-x-2 sm:divide-y-0">
        <Steps icon={Laptop} title="No computador (banco local)" steps={LOCAL_STEPS} />
        <Steps icon={Cloud} title="Na nuvem (Supabase)" steps={CLOUD_STEPS} />
      </div>
      <p className="border-t-2 border-primary/35 px-3 py-2 text-sm">
        <a href={README_URL} target="_blank" rel="noreferrer" className="text-primary hover:underline">
          Passo a passo completo no README
        </a>
      </p>
    </>
  );
}

/** aviso curto em amarelo, com ícone e palavra: nunca cor sozinha */
const Warn = ({ children }: { children: string }) => (
  <p className="flex items-start gap-2 border-t-2 border-primary/35 px-3 py-2 text-sm">
    <Chip tone="amber" icon={AlertTriangle}>
      Atenção
    </Chip>
    <span className="min-w-0 text-muted-foreground">{children}</span>
  </p>
);

/** o banco: passo a passo quando é exemplo; fazenda, sync, endereço, teste e chaves quando ao vivo */
function BackendPanel({ info }: { info: ReturnType<typeof useFarmInfo> }) {
  const status = useBackendStatus();
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState(false);
  const [lastTest, setLastTest] = useState<{ ok: boolean; message: string; at: number } | undefined>();
  const live = status.mode === "ao-vivo";
  const url = ingestUrl();

  const test = async () => {
    setTesting(true);
    const r = await testConnection();
    setTesting(false);
    setLastTest({ ok: r.ok, message: r.message, at: Date.now() });
    if (r.ok) {
      toast.success("Banco conectado", { description: r.message });
      void info.refresh();
    } else {
      toast.error("Banco não respondeu", { description: r.message });
    }
  };

  const chipTone = live ? (status.error ? "amber" : "green") : "slate";
  const chipText = live ? (status.error ? "Ao vivo, com erro" : "Ao vivo") : "Modo exemplo";

  return (
    <Panel
      icon={Database}
      title="Banco de dados"
      side={
        <div className="flex items-center gap-2">
          <Chip tone={chipTone} icon={live && !status.error ? Check : undefined}>
            {chipText}
          </Chip>
          {live && (
            <Button size="sm" className="h-7 text-xs" onClick={() => void test()} disabled={testing}>
              <PlugZap /> {testing ? "Testando…" : "Testar conexão"}
            </Button>
          )}
        </div>
      }
      bodyClassName=""
    >
      {!live ? (
        <>
          <p className="p-3 text-sm text-muted-foreground">Tudo o que você vê é de exemplo e fica só neste navegador. Para ligar o banco de verdade há dois caminhos: no seu computador (para testar) ou na nuvem (para usar na fazenda).</p>
          <div className="border-t-2 border-primary/35">
            <HowTo />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
            <Stat icon={Warehouse} label="Fazenda" value={status.farmName ?? "abrindo…"} hint="a primeira em que você é membro" />
            <Stat icon={isLocalBackend() ? Laptop : Cloud} label="Projeto" value={projectLabel()} hint={isLocalBackend() ? "Docker neste computador" : "Supabase na nuvem"} />
            <Stat icon={Clock} label="Última sincronização" value={status.lastSyncAt ? ago((Date.now() - status.lastSyncAt) / 60_000) : "—"} hint={status.lastSyncAt ? fmtDateTime(status.lastSyncAt) : "ainda não respondeu"} color={status.error ? LEVEL_COLOR.atencao : LEVEL_COLOR.normal} />
            <Stat icon={Cpu} label="Silos no banco" value={info.silos.length} hint={info.loading ? "lendo…" : "cada um com a sua chave"} />
          </div>
          {status.error && <Warn>{status.error}</Warn>}
          {lastTest &&
            (lastTest.ok ? (
              <p className="flex items-start gap-2 border-t-2 border-primary/35 px-3 py-2 text-sm">
                <Chip tone="green" icon={Check}>
                  Conectado
                </Chip>
                <span className="min-w-0 text-muted-foreground">
                  {lastTest.message} <span className="text-xs">({fmtDateTime(lastTest.at)})</span>
                </span>
              </p>
            ) : (
              <Warn>{`${lastTest.message} (${fmtDateTime(lastTest.at)})`}</Warn>
            ))}

          <div className="flex flex-wrap items-center gap-2 border-t-2 border-primary/35 px-3 py-2">
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-xs text-muted-foreground">Endereço que a central chama (POST, cabeçalho x-device-key)</p>
              <p className="truncate font-mono text-xs">{url}</p>
            </div>
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={() => copy(url, "Endereço")}>
              <Copy /> Copiar endereço
            </Button>
          </div>

          <div className="border-t-2 border-primary/35">
            {info.error ? (
              <Warn>{info.error}</Warn>
            ) : info.silos.length === 0 ? (
              <Empty icon={KeyRound} title={info.loading ? "Lendo os silos…" : "Nenhum silo no banco ainda"} text={info.loading ? undefined : "Cadastre o primeiro em Configurações › Fazenda, no botão Adicionar silo. Cada um ganha uma chave para a central."} />
            ) : (
              <DataTable dense>
                <THead>
                  <tr>
                    <Th>Silo</Th>
                    <Th className="hidden sm:table-cell">Código</Th>
                    <Th>Chave da central</Th>
                    <Th right />
                  </tr>
                </THead>
                <tbody>
                  {info.silos.map((s) => {
                    const visible = Boolean(shown[s.id]);
                    return (
                      <Tr key={s.id}>
                        <Td className="font-semibold">{s.name}</Td>
                        <Td className="hidden font-mono text-xs sm:table-cell">{s.code}</Td>
                        <Td className="font-mono text-xs tabular-nums">{visible ? s.deviceKey : maskKey(s.deviceKey)}</Td>
                        <Td right>
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={() => copy(s.deviceKey, `Chave de ${s.name}`)}>
                              <Copy /> Copiar chave
                            </Button>
                            <MoreMenu
                              title={s.name}
                              label={`Mais ações de ${s.name}`}
                              className="h-7 w-7"
                              items={[
                                { label: visible ? "Esconder chave" : "Mostrar chave", icon: visible ? EyeOff : Eye, onSelect: () => setShown({ ...shown, [s.id]: !visible }) },
                                { label: "Copiar endereço de envio", icon: Copy, onSelect: () => copy(url, "Endereço") },
                                "sep",
                                { label: "Ver silo", icon: Eye, to: `/dashboard/silos/${s.id}` },
                              ]}
                            />
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </DataTable>
            )}
          </div>
          <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">A chave identifica o silo: quem tem a chave consegue mandar leituras. Não a publique.</p>

          <details className="group border-t-2 border-primary/35">
            <summary className={cn("flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium outline-none [&::-webkit-details-marker]:hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", SOFT_HOVER)}>
              <ListOrdered className="h-4 w-4 text-primary" aria-hidden />
              <span className="flex-1">Passo a passo para ligar o banco (computador e nuvem)</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
            </summary>
            <div className="border-t-2 border-primary/35">
              <HowTo />
            </div>
          </details>
        </>
      )}
    </Panel>
  );
}

/** como a central envia: rascunho, "Salvar" só quando mudou */
function SendingPanel() {
  const { connection } = useSettings();
  const [draft, setDraft] = useState<Connection>(connection);
  const changed = draft.network !== connection.network || draft.intervalMin !== connection.intervalMin || draft.keepDays !== connection.keepDays;

  const save = () => {
    updateSettings({ connection: draft });
    toast.success("Enviado para a central", { description: `${draft.network}, a cada ${draft.intervalMin} min, guardando ${draft.keepDays} dias. Vale no próximo contato.` });
  };

  return (
    <Panel icon={Radio} title="Como a central envia" bodyClassName="">
      <div className="grid divide-y-2 divide-primary/35 sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0 [&>*]:px-3 [&>*]:py-2.5">
        <Field label="Rede" hint="Como a central chega à internet">
          <Segmented<Network>
            label="Rede"
            value={draft.network}
            onChange={(network) => setDraft({ ...draft, network })}
            options={[
              { value: "4G", label: "4G" },
              { value: "Wi-Fi", label: "Wi-Fi" },
              { value: "Rádio", label: "Rádio" },
            ]}
          />
        </Field>
        <Field label="Intervalo de envio" htmlFor="conn-interval" hint="Intervalo menor gasta mais bateria de reserva">
          <Select value={String(draft.intervalMin)} onValueChange={(v) => setDraft({ ...draft, intervalMin: Number(v) })}>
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
          <Select value={String(draft.keepDays)} onValueChange={(v) => setDraft({ ...draft, keepDays: Number(v) })}>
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
      <div className="flex flex-wrap items-center gap-2 border-t-2 border-primary/35 px-3 py-2">
        <Button size="sm" className="h-8" onClick={save} disabled={!changed}>
          <Check /> Salvar
        </Button>
        <span className="text-xs text-muted-foreground">{changed ? "Há mudanças sem salvar: a central só recebe depois de salvar." : "A central recebe a configuração no próximo contato."}</span>
      </div>
    </Panel>
  );
}

const ConnectionTab = ({ items }: { items: SiloItem[] }) => {
  const info = useFarmInfo();
  const [testing, setTesting] = useState(false);
  const { sending } = sendingAll(items);

  // quando a central já falou com o banco, os números são dela; senão, os do exemplo
  const gw = info.gateway;
  const lastAgeMin = gw?.lastSeenAt ? Math.max(0, (Date.now() - gw.lastSeenAt) / 60_000) : LAST_AGE_MIN;
  const signalDbm = gw?.signal ?? gateway.signalDbm;
  const battery = gw?.battery ?? gateway.backupBattery;
  const firmware = gw?.firmware ?? gateway.firmware;
  const connected = lastAgeMin <= gateway.intervalMin;

  const test = () => {
    setTesting(true);
    if (info.live) {
      void info.refresh().then((g) => {
        setTesting(false);
        if (g?.lastSeenAt) toast.success("Central falou com o banco", { description: `Último contato ${ago((Date.now() - g.lastSeenAt) / 60_000)}` });
        else toast("A central ainda não mandou nada", { description: "Confira a chave e o endereço de envio." });
      });
      return;
    }
    setTimeout(() => {
      setTesting(false);
      toast.success("Central respondeu", { description: `Sinal ${signalLabel(gateway.signalDbm).toLowerCase()} (${fmtDbm(gateway.signalDbm)}), ${sending} sensores enviando` });
    }, 1500);
  };

  return (
    <div className="space-y-3">
      <BackendPanel info={info} />
      <SendingPanel />
      <Panel
        icon={RadioTower}
        title="Estado agora"
        side={
          <div className="flex items-center gap-2">
            <Chip tone={connected ? "green" : "amber"} icon={connected ? Check : AlertTriangle}>
              {connected ? "Em contato" : "Sem contato"}
            </Chip>
            <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={test} disabled={testing}>
              <PlugZap /> {testing ? "Testando…" : "Testar central"}
            </Button>
          </div>
        }
        bodyClassName=""
      >
        <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
          <Stat icon={Cpu} label="Central" value={gw?.name ?? gateway.id} hint={firmware ? `firmware ${firmware}` : "firmware desconhecido"} />
          <Stat icon={Clock} label="Última leitura" value={gw && !gw.lastSeenAt ? "nunca" : ago(lastAgeMin)} hint={connected ? "dentro do esperado" : "atrasada"} color={connected ? LEVEL_COLOR.normal : LEVEL_COLOR.atencao} />
          <Stat icon={Radio} label="Envia a cada" value={gateway.intervalMin} unit="min" hint="configuração em uso na central" />
          <Stat icon={Signal} label="Sinal" value={signalLabel(signalDbm)} hint={fmtDbm(signalDbm)} />
          <Stat icon={BatteryMedium} label="Bateria de reserva" value={battery} unit="%" hint={batteryLabel(battery)} color={battery >= 50 ? LEVEL_COLOR.normal : battery >= 20 ? LEVEL_COLOR.atencao : LEVEL_COLOR.critico} />
          <Stat icon={Plug} label="Energia" value={gateway.power} hint={`rede ${gateway.network}`} />
        </div>
        {!info.live && <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">Números de exemplo. Com o banco ligado, vêm da central de verdade.</p>}
      </Panel>
    </div>
  );
};

export default ConnectionTab;
