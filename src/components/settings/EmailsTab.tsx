/** o que a fazenda recebe por e-mail, os modelos (com preview) e o que já saiu */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Download, Eye, FlaskConical, Mail, MailCheck, MailPlus, RefreshCw, Send, Users, X, XCircle, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Field from "@/components/app/Field";
import MoreMenu from "@/components/app/MoreMenu";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/context/AuthContext";
import { useAlerts } from "@/lib/alerts";
import { appUrl, EMAIL_TEMPLATE_LABEL, EMAIL_TEMPLATES, renderEmail, sampleEmailData, sendEmail, type EmailDataMap, type EmailTemplate } from "@/lib/backend/email";
import { isBackendConfigured, useBackendStatus } from "@/lib/backend/status";
import { supabase } from "@/lib/backend/supabase";
import { currentFarmId, subscribeFarm } from "@/lib/backend/sync";
import { fmtDateTime, fmtTime } from "@/lib/dates";
import { alertEmailData, summaryEmailData } from "@/lib/emailNotify";
import { useEmailLog, type EmailLogItem, type EmailStatus } from "@/lib/emailStore";
import { contractName, driverName, loadTons, useLogistics } from "@/lib/logisticsStore";
import { siloName } from "@/data/siloData";
import { EMAIL_HOURS, emailRecipients, updateEmailSettings, useEmailSettings, useSettings } from "@/lib/settingsStore";
import { useSiloItems } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

const STATUS_TONE: Record<EmailStatus, Tone> = { enviado: "green", simulado: "blue", erro: "red" };
const STATUS_LABEL: Record<EmailStatus, string> = { enviado: "Enviado", simulado: "Simulado", erro: "Não saiu" };
const STATUS_ICON: Record<EmailStatus, LucideIcon> = { enviado: Check, simulado: FlaskConical, erro: XCircle };

const StatusChip = ({ status, error }: { status: EmailStatus; error?: string }) => (
  <Chip tone={STATUS_TONE[status]} icon={STATUS_ICON[status]} title={error}>
    {STATUS_LABEL[status]}
  </Chip>
);
const validEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim());

function Pref({ id, label, hint, checked, onChange, children }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </label>
      {children}
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-label={label} />
    </li>
  );
}

function RecipientDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing: string[] }) {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const e = email.trim().toLowerCase();
  const problem = !validEmail(e) ? "Digite um e-mail válido." : existing.includes(e) ? "Esse e-mail já recebe." : undefined;
  const save = () => {
    setTried(true);
    if (problem) return;
    updateEmailSettings({ to: [...existing, e] });
    onOpenChange(false);
    setEmail("");
    setTried(false);
    toast.success("Destinatário adicionado", { description: `${e} passa a receber os e-mails da fazenda.` });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quem mais recebe os e-mails</DialogTitle>
          <DialogDescription>Avisos de silo, resumo diário e cargas entregues vão para este e-mail também.</DialogDescription>
        </DialogHeader>
        <Field label="E-mail" htmlFor="rcpt-email" error={tried ? problem : undefined}>
          <Input id="rcpt-email" type="email" inputMode="email" placeholder="nome@fazenda.com.br" value={email} onChange={(ev) => setEmail(ev.target.value)} onKeyDown={(ev) => ev.key === "Enter" && save()} className="h-9" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={save}>
            <MailPlus /> Adicionar destinatário
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface LogRow {
  id: string;
  to_email: string | null;
  template: string | null;
  subject: string | null;
  status: EmailStatus | null;
  error: string | null;
  created_at: string;
}

/** a lista de e-mails: do banco (email_log) ao vivo, do navegador no exemplo */
function useEmailHistory(live: boolean) {
  const local = useEmailLog();
  const [remote, setRemote] = useState<EmailLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [farmId, setFarmId] = useState(currentFarmId());
  useEffect(() => subscribeFarm(() => setFarmId(currentFarmId())), []);

  const refresh = useCallback(async () => {
    if (!supabase || !farmId) return;
    setLoading(true);
    const { data } = await supabase.from("email_log").select("id, to_email, template, subject, status, error, created_at").eq("farm_id", farmId).order("created_at", { ascending: false }).limit(200);
    setLoading(false);
    setRemote(
      ((data ?? []) as LogRow[]).map((r) => ({
        id: r.id,
        at: new Date(r.created_at).getTime(),
        to: r.to_email ?? "—",
        template: (r.template ?? "teste") as EmailTemplate,
        subject: r.subject ?? "",
        status: r.status ?? "erro",
        error: r.error ?? undefined,
      })),
    );
  }, [farmId]);

  useEffect(() => {
    if (live && farmId) void refresh();
  }, [live, farmId, refresh]);

  return { items: live ? remote : local, loading, refresh, live: live && Boolean(farmId) };
}

const EmailsTab = () => {
  const [now] = useState(() => Date.now());
  const { user } = useAuth();
  const backend = useBackendStatus();
  const live = isBackendConfigured();
  const emails = useEmailSettings();
  const { farm, contacts } = useSettings();
  const items = useSiloItems(now);
  const alerts = useAlerts(now);
  const logistics = useLogistics();
  const farmName = backend.farmName ?? farm.name;
  const recipients = emailRecipients(emails, user?.email);
  const emailContacts = contacts.filter((c) => c.channels.includes("email"));
  const [adding, setAdding] = useState(false);
  const [sending, setSending] = useState(false);
  const [template, setTemplate] = useState<EmailTemplate>("aviso-alerta");
  const modelsRef = useRef<HTMLDivElement>(null);
  const history = useEmailHistory(live);
  const pager = usePager(history.items, 10, history.items.length);

  /** dados de exemplo da própria fazenda para cada modelo */
  const preview = useMemo(() => {
    const common = { farmName, appUrl: appUrl() };
    const me = user?.email ?? "voce@fazenda.com.br";
    const open = alerts.find((a) => a.status === "aberto") ?? alerts.find((a) => a.status !== "resolvido");
    const delivered = logistics.loads.filter((l) => l.status === "entregue").sort((a, b) => b.updatedAt - a.updatedAt)[0];
    const data: EmailDataMap = {
      "bem-vindo": { ...common, name: me },
      "convite-equipe": { ...sampleEmailData("convite-equipe", common), invitedBy: me },
      "aviso-alerta": open ? alertEmailData(open, farmName) : sampleEmailData("aviso-alerta", common),
      "resumo-diario": summaryEmailData(items, alerts, logistics, farmName),
      "carga-entregue": delivered
        ? { ...common, loadId: delivered.id, driver: driverName(logistics.drivers, delivered.driverId), buyer: contractName(logistics.contracts, delivered.contractId), siloName: siloName(delivered.siloId), tons: loadTons(delivered), ticket: delivered.ticket?.number, at: `${fmtDateTime(delivered.updatedAt).replace(",", " às")}` }
        : sampleEmailData("carga-entregue", common),
      teste: { ...common, sentBy: me, mode: live ? "ao-vivo" : "exemplo" },
    };
    return Object.fromEntries(EMAIL_TEMPLATES.map((t) => [t, renderEmail(t, data[t])])) as Record<EmailTemplate, ReturnType<typeof renderEmail>>;
  }, [alerts, items, logistics, farmName, user?.email, live]);

  const current = preview[template];

  const sendTest = async () => {
    const to = user?.email ? [user.email] : recipients;
    if (!to.length) {
      toast.error("Sem e-mail para receber", { description: "Entre com a sua conta ou adicione um destinatário." });
      return;
    }
    setSending(true);
    const result = await sendEmail({ to, template: "teste", data: { farmName, appUrl: appUrl(), sentBy: user?.email, mode: live ? "ao-vivo" : "exemplo" } });
    setSending(false);
    if (result.status === "enviado") toast.success("E-mail de teste enviado", { description: `Olhe a caixa de ${to[0]} (e o spam, na primeira vez).` });
    else if (result.status === "simulado") toast("E-mail de teste registrado", { description: live ? "O banco está ligado, mas ainda sem a chave do Resend: ficou como simulado." : `De exemplo: ficou na lista abaixo e no diário, para ${to[0]}.` });
    else toast.error("O e-mail de teste não saiu", { description: result.error });
    if (history.live) void history.refresh();
  };

  const download = () => {
    const blob = new Blob([current.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agromonitor-${template}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const removeRecipient = (e: string) => {
    updateEmailSettings({ to: emails.to.filter((x) => x !== e) });
    toast("Destinatário removido", { description: `${e} não recebe mais os e-mails.` });
  };

  const toggle = (patch: Parameters<typeof updateEmailSettings>[0], message: string) => {
    updateEmailSettings(patch);
    toast(message);
  };

  return (
    <div className="space-y-3">
      <Panel
        icon={Mail}
        title="O que a fazenda recebe por e-mail"
        side={
          <div className="flex items-center gap-1.5">
            <Button size="sm" className="h-7 text-xs" onClick={() => void sendTest()} disabled={sending}>
              <Send />{" "}
              {sending ? (
                "Enviando…"
              ) : (
                <>
                  <span className="sm:hidden">Testar</span>
                  <span className="max-sm:hidden">Enviar e-mail de teste</span>
                </>
              )}
            </Button>
            <MoreMenu
              title="E-mails"
              className="h-7 w-7"
              items={[
                { label: "Adicionar destinatário", icon: MailPlus, onSelect: () => setAdding(true) },
                { label: "Ver modelos de e-mail", icon: Eye, onSelect: () => modelsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }) },
                "sep",
                { label: "Quem é avisado", icon: Users, to: "/dashboard/settings?aba=avisos" },
              ]}
            />
          </div>
        }
        bodyClassName=""
      >
        <ul className="divide-y divide-primary/25">
          <Pref id="email-alerts" label="Avisos novos de silo" hint="Cada aviso que abre (grão esquentando, foco de calor, sensor mudo) vira um e-mail com o que fazer" checked={emails.alerts} onChange={(v) => toggle({ alerts: v }, v ? "Avisos de silo por e-mail ligados" : "Avisos de silo por e-mail desligados")} />
          <Pref id="email-daily" label="Resumo diário" hint="Uma tabela com todos os silos, as cargas do dia e o que fazer hoje" checked={emails.dailySummary} onChange={(v) => toggle({ dailySummary: v }, v ? `Resumo diário ligado, às ${emails.dailyHour}h` : "Resumo diário desligado")}>
            <Select value={String(emails.dailyHour)} onValueChange={(v) => toggle({ dailyHour: Number(v) }, `Resumo diário às ${v}h`)} disabled={!emails.dailySummary}>
              <SelectTrigger aria-label="Hora do resumo" className="h-8 w-24 text-xs tabular-nums">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={SOFT_ITEMS}>
                {EMAIL_HOURS.map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {String(h).padStart(2, "0")}:00
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Pref>
        </ul>
        <div className="border-t-2 border-primary/35 px-3 py-2">
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">Quem recebe</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {emails.to.length === 0 && user?.email && (
              <Chip tone="green" icon={MailCheck} title="Sem lista própria, vai para quem está logado" className="max-w-full overflow-hidden">
                <span className="truncate">{user.email}</span>
              </Chip>
            )}
            {emails.to.map((e) => (
              <span key={e} className="inline-flex max-w-full items-center gap-0.5 rounded-full bg-[#0aac23]/10 pl-2 pr-0.5 text-xs font-semibold text-[#0a6b1a] dark:bg-[#0aac23]/20 dark:text-[#5fd97a]">
                <span className="truncate">{e}</span>
                <button type="button" aria-label={`Remover ${e}`} onClick={() => removeRecipient(e)} className={cn("grid h-5 w-5 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", SOFT_HOVER)}>
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            ))}
            {recipients.length === 0 && <span className="text-xs text-muted-foreground">Ninguém ainda.</span>}
            <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={() => setAdding(true)}>
              <MailPlus /> Adicionar destinatário
            </Button>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {emailContacts.length
              ? `Contatos que pediram e-mail: ${emailContacts.map((c) => c.name).join(", ")}. O cadastro de contato guarda só o telefone; o endereço de e-mail entra aqui. `
              : "Nenhum contato pediu aviso por e-mail. "}
            <Link to="/dashboard/settings?aba=avisos" className="text-primary hover:underline">
              Ver quem é avisado
            </Link>
          </p>
        </div>
      </Panel>

      <div ref={modelsRef} className="scroll-mt-20">
        <Panel
          icon={Eye}
          title="Modelos de e-mail"
          side={
            <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={download}>
              <Download /> Baixar HTML
            </Button>
          }
          bodyClassName=""
        >
          <div className="min-w-0 border-b-2 border-primary/35 px-3 py-2">
            <Segmented<EmailTemplate> label="Modelo" value={template} onChange={setTemplate} options={EMAIL_TEMPLATES.map((t) => ({ value: t, label: EMAIL_TEMPLATE_LABEL[t] }))} />
          </div>
          <div className="bg-muted/50 p-3">
            {/* o e-mail como ele chega: um quadro com a linha de assunto e o corpo */}
            <div className="overflow-hidden rounded-md border border-primary/40 bg-card shadow-sm">
              <div className="flex min-w-0 items-baseline gap-x-2 border-b border-primary/25 px-3 py-2 text-sm">
                <span className="shrink-0 text-xs text-muted-foreground">Assunto</span>
                <span className="min-w-0 flex-1 truncate font-medium" title={current.subject}>
                  {current.subject}
                </span>
              </div>
              <iframe title={`Prévia do e-mail ${EMAIL_TEMPLATE_LABEL[template]}`} sandbox="" srcDoc={current.html} className="block h-[440px] w-full max-w-full bg-[#f3f5f4] md:h-[520px]" />
            </div>
          </div>
          <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">Prévia com os dados desta fazenda. Os links do e-mail apontam para {appUrl().replace(/^https?:\/\//, "")}.</p>
        </Panel>
      </div>

      <Panel
        icon={MailCheck}
        title="Enviados"
        side={
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground tabular-nums">{history.items.length ? `${history.items.length} ${history.items.length === 1 ? "e-mail" : "e-mails"} · guarda até 200` : ""}</span>
            {history.live && (
              <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={() => void history.refresh()} disabled={history.loading}>
                <RefreshCw className={history.loading ? "animate-spin motion-reduce:animate-none" : undefined} /> {history.loading ? "Lendo…" : "Atualizar"}
              </Button>
            )}
          </div>
        }
        bodyClassName=""
      >
        {history.items.length === 0 ? (
          <Empty
            icon={Mail}
            title={history.loading ? "Lendo os e-mails…" : "Nenhum e-mail ainda"}
            text={history.loading ? undefined : "Os avisos de silo e o resumo diário entram aqui sozinhos. Para ver o primeiro, mande um teste."}
            action={
              history.loading ? undefined : (
                <Button size="sm" className="h-8" onClick={() => void sendTest()} disabled={sending}>
                  <Send /> {sending ? "Enviando…" : "Enviar teste"}
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* celular: um cartão por e-mail, sem rolar de lado */}
            <ul className="divide-y divide-primary/25 md:hidden">
              {pager.slice.map((m) => (
                <li key={m.id} className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={m.subject}>
                      {m.subject}
                    </span>
                    <StatusChip status={m.status} error={m.error} />
                  </div>
                  <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="tabular-nums">{fmtDateTime(m.at)}</span>
                    <span>{EMAIL_TEMPLATE_LABEL[m.template] ?? m.template}</span>
                    <span className="min-w-0 max-w-full truncate">para {m.to}</span>
                  </p>
                  {m.error && <p className="mt-0.5 text-xs font-medium text-destructive">{m.error}</p>}
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Quando</Th>
                  <Th>Para</Th>
                  <Th>Modelo</Th>
                  <Th>Assunto</Th>
                  <Th>Situação</Th>
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((m) => (
                  <Tr key={m.id}>
                    <Td className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                      {fmtDateTime(m.at)}
                      <span className="sr-only"> {fmtTime(m.at)}</span>
                    </Td>
                    <Td className="max-w-[12rem] truncate text-xs">{m.to}</Td>
                    <Td className="whitespace-nowrap text-xs">{EMAIL_TEMPLATE_LABEL[m.template] ?? m.template}</Td>
                    <Td className="max-w-[18rem] truncate text-xs" title={m.subject}>
                      {m.subject}
                    </Td>
                    <Td>
                      <StatusChip status={m.status} error={m.error} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            </div>
            <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="e-mails" />
          </>
        )}
        <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          {live
            ? "Lista vinda do banco da fazenda. Sem a chave do Resend cadastrada no servidor, os e-mails ficam como simulados; com ela, saem de verdade."
            : "Os e-mails ficam registrados aqui e no diário; com o banco ligado e a chave do Resend eles saem de verdade."}
        </p>
      </Panel>

      <RecipientDialog open={adding} onOpenChange={setAdding} existing={emails.to} />
    </div>
  );
};

export default EmailsTab;
