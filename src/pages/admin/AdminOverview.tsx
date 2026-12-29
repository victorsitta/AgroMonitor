/** Visão geral da central: os números de todas as fazendas e o que pede atenção agora */
import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, AlertTriangle, ArrowUpRight, Bell, CheckCircle2, Clock, Mail, Play, Radio, Send, ShieldCheck, Thermometer, Truck, UserPlus, Users, Warehouse, XCircle } from "lucide-react";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import NewClientDialog from "@/components/admin/NewClientDialog";
import SendTestEmailDialog from "@/components/admin/SendTestEmailDialog";
import { emailKindLabel, EmailStatusChip, FarmLink, fmtInt, plural, QueryState, RefreshButton, runAdmin, sinceText, useAdminQuery, useInvalidateAdmin, useViewAsClient, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { LEVEL_COLOR, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { adminEmails, adminFarms, adminOverview, adminSimulateTick, type AdminFarmRow } from "@/lib/backend/admin";
import { usePageTitle } from "@/lib/usePageTitle";

/** por que a fazenda pede atenção */
function reasons(f: AdminFarmRow): { text: string; tone: "amber" | "red" }[] {
  const out: { text: string; tone: "amber" | "red" }[] = [];
  if (f.alerts_open > 0) out.push({ text: plural(f.alerts_open, "aviso aberto", "avisos abertos"), tone: "red" });
  if (f.gateway_name && !f.gateway_online) out.push({ text: `central muda ${sinceText(f.gateway_last_seen)}`, tone: "amber" });
  if (!f.gateway_name) out.push({ text: "sem central cadastrada", tone: "amber" });
  if (f.silos > 0 && f.readings_24h === 0) out.push({ text: "sem leitura há 24 h", tone: "amber" });
  return out;
}

const AdminOverview = () => {
  usePageTitle("Central · Visão geral");
  const overview = useAdminQuery(["overview"], adminOverview);
  const farms = useAdminQuery(["farms"], adminFarms);
  const emails = useAdminQuery(["emails", 8], () => adminEmails(8));
  const invalidate = useInvalidateAdmin();
  const viewAsClient = useViewAsClient();
  const [newClient, setNewClient] = useState(false);
  const [testEmail, setTestEmail] = useState(false);
  const [ticking, setTicking] = useState(false);

  const o = overview.data;
  const attention = (farms.data ?? []).map((f) => ({ farm: f, why: reasons(f) })).filter((x) => x.why.length > 0);
  const refreshAll = () => void invalidate();

  const simulate = async () => {
    setTicking(true);
    await runAdmin(adminSimulateTick, { title: "Simulação rodada", description: "As fazendas de exemplo ganharam leituras novas." }, "A simulação não rodou");
    setTicking(false);
    refreshAll();
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Visão geral"
        description={o ? `${plural(o.farms, "fazenda", "fazendas")} · ${plural(o.users, "usuário", "usuários")} · ${plural(o.gateways_online, "central em contato", "centrais em contato")}` : "Todas as fazendas da AgroMonitor num olhar."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setNewClient(true)}>
              <UserPlus /> Novo cliente
            </Button>
            <RefreshButton onClick={refreshAll} loading={overview.fetching || farms.fetching} />
            <MoreMenu
              items={[
                { label: "Ver as fazendas", icon: Warehouse, to: "/admin/fazendas" },
                { label: "Ver as centrais", icon: Radio, to: "/admin/centrais" },
                "sep",
                { label: "Rodar a simulação agora", icon: Play, onSelect: () => void simulate(), disabled: ticking },
                { label: "Enviar e-mail de teste", icon: Send, onSelect: () => setTestEmail(true) },
              ]}
            />
          </>
        }
      />

      {overview.error ? (
        <QueryState loading={false} error={overview.error} onRetry={() => void overview.refresh()}>
          {null}
        </QueryState>
      ) : (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Stat icon={Warehouse} label="Fazendas" value={o ? fmtInt(o.farms) : "…"} hint={o ? `${plural(o.farms_demo, "de exemplo", "de exemplo")}` : undefined} />
          <Stat icon={Users} label="Usuários" value={o ? fmtInt(o.users) : "…"} hint={o ? `${plural(o.admins, "admin", "admins")} da plataforma` : undefined} />
          <Stat
            icon={Radio}
            label="Centrais em contato"
            value={o ? fmtInt(o.gateways_online) : "…"}
            unit={o ? `de ${fmtInt(o.gateways_online + o.gateways_offline)}` : undefined}
            hint={o ? (o.gateways_offline ? `${plural(o.gateways_offline, "muda há mais de 2 h", "mudas há mais de 2 h")}` : "nenhuma muda") : undefined}
            color={o && o.gateways_offline > 0 ? LEVEL_COLOR.atencao : undefined}
          />
          <Stat icon={Bell} label="Avisos abertos" value={o ? fmtInt(o.alerts_open) : "…"} hint={o ? (o.alerts_open ? "já mandados por e-mail" : "nenhum silo esquentando") : undefined} color={o && o.alerts_open > 0 ? LEVEL_COLOR.critico : undefined} />
          <Stat
            icon={Mail}
            label="E-mails em 24 h"
            value={o ? fmtInt(o.emails_24h) : "…"}
            hint={o ? (o.emails_failed_7d ? `${plural(o.emails_failed_7d, "não saiu", "não saíram")} em 7 dias` : "todos saíram em 7 dias") : undefined}
            color={o && o.emails_failed_7d > 0 ? LEVEL_COLOR.atencao : undefined}
          />
          <Stat icon={Thermometer} label="Leituras em 24 h" value={o ? fmtInt(o.readings_24h) : "…"} hint="de todas as centrais" />
          <Stat icon={Truck} label="Cargas abertas" value={o ? fmtInt(o.loads_open) : "…"} hint="links de motorista ativos" />
          <Stat
            icon={Clock}
            label="Relógio do servidor"
            value={o ? (o.cron_ok ? "Ligado" : "Parado") : "…"}
            hint={o ? (o.cron_ok ? "simulação e avisos rodando" : "avisos por e-mail não saem") : undefined}
            color={o ? (o.cron_ok ? LEVEL_COLOR.normal : LEVEL_COLOR.critico) : undefined}
          />
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-[1fr_24rem]">
        <Panel
          icon={AlertTriangle}
          title="Fazendas que pedem atenção"
          side={
            <Link to="/admin/fazendas" className="inline-flex items-center gap-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline">
              Todas as fazendas <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          }
          bodyClassName=""
        >
          <QueryState loading={farms.loading} error={farms.error} onRetry={() => void farms.refresh()} empty={attention.length === 0} emptyIcon={CheckCircle2} emptyTitle="Tudo em ordem" emptyText="Nenhuma central muda, nenhum aviso aberto, todas com leitura recente." rows={4}>
            <ul className="divide-y divide-primary/25 md:hidden">
              {attention.map(({ farm, why }) => (
                <li key={farm.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1 text-sm">
                    <FarmLink id={farm.id} name={farm.name} />
                    <p className="mt-0.5 flex flex-wrap gap-1">
                      {why.map((w) => (
                        <Chip key={w.text} tone={w.tone}>
                          {w.text}
                        </Chip>
                      ))}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void viewAsClient(farm.id, farm.name)}>
                    Ver
                  </Button>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <DataTable dense>
                <THead>
                  <tr>
                    <Th>Fazenda</Th>
                    <Th>O que há</Th>
                    <Th>Dono</Th>
                    <Th right>Última leitura</Th>
                    <Th right />
                  </tr>
                </THead>
                <tbody>
                  {attention.map(({ farm, why }) => (
                    <Tr key={farm.id}>
                      <Td>
                        <FarmLink id={farm.id} name={farm.name} />
                      </Td>
                      <Td>
                        <span className="flex flex-wrap gap-1">
                          {why.map((w) => (
                            <Chip key={w.text} tone={w.tone}>
                              {w.text}
                            </Chip>
                          ))}
                        </span>
                      </Td>
                      <Td className="max-w-[12rem] truncate text-muted-foreground">{farm.owner_email ?? "—"}</Td>
                      <Td right className="whitespace-nowrap text-muted-foreground">
                        {sinceText(farm.last_reading_at)}
                      </Td>
                      <Td right>
                        <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void viewAsClient(farm.id, farm.name)}>
                          Ver como cliente
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          </QueryState>
        </Panel>

        <div className="min-w-0 space-y-3">
          <Panel
            icon={Mail}
            title="Últimos e-mails"
            side={
              <Link to="/admin/emails" className="inline-flex items-center gap-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline">
                Todos <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            }
            bodyClassName=""
          >
            <QueryState loading={emails.loading} error={emails.error} onRetry={() => void emails.refresh()} empty={(emails.data ?? []).length === 0} emptyIcon={Mail} emptyTitle="Nenhum e-mail saiu ainda" emptyText="Os avisos de silo e os resumos diários aparecem aqui." rows={4}>
              <ul className="divide-y divide-primary/25">
                {(emails.data ?? []).map((e) => (
                  <li key={e.id} className="px-3 py-2 text-sm">
                    <p className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium">{emailKindLabel(e.kind)}</span>
                      <EmailStatusChip status={e.status} error={e.error} />
                    </p>
                    <p className="mt-0.5 flex justify-between gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0 truncate">
                        {e.to ?? "—"}
                        {e.farm_name ? ` · ${e.farm_name}` : ""}
                      </span>
                      <span className="shrink-0 tabular-nums">{whenText(e.created_at)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </QueryState>
          </Panel>

          <Panel icon={Activity} title="Sistema" bodyClassName="">
            <ul className="divide-y divide-primary/25 text-sm">
              <li className="flex items-center justify-between gap-2 px-3 py-2">
                <span>Relógio do servidor</span>
                {o ? (
                  o.cron_ok ? (
                    <Chip tone="green" icon={CheckCircle2}>
                      Ligado
                    </Chip>
                  ) : (
                    <Chip tone="red" icon={XCircle}>
                      Parado
                    </Chip>
                  )
                ) : (
                  <span className="text-xs text-muted-foreground">…</span>
                )}
              </li>
              <li className="flex items-center justify-between gap-2 px-3 py-2">
                <span>Admins da plataforma</span>
                <Chip tone="slate" icon={ShieldCheck}>
                  {o ? fmtInt(o.admins) : "…"}
                </Chip>
              </li>
              <li className="flex items-center justify-between gap-2 px-3 py-2">
                <span>Simulação das fazendas de exemplo</span>
                <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void simulate()} disabled={ticking}>
                  <Play /> {ticking ? "Rodando…" : "Rodar agora"}
                </Button>
              </li>
            </ul>
            <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
              <Link to="/admin/sistema" className="font-medium text-primary underline-offset-2 hover:underline">
                Ver o sistema
              </Link>{" "}
              · relógio, admins e como publicar no Supabase real.
            </p>
          </Panel>
        </div>
      </div>

      <NewClientDialog open={newClient} onOpenChange={setNewClient} onCreated={refreshAll} />
      <SendTestEmailDialog open={testEmail} onOpenChange={setTestEmail} onSent={() => void invalidate("emails")} />
    </div>
  );
};

export default AdminOverview;
