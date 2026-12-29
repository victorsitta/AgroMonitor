/** Sistema: o relógio do servidor, a simulação, os admins e como publicar no Supabase real */
import { useState } from "react";
import { Check, CheckCircle2, Clock, Database, Play, Send, ShieldCheck, ShieldOff, ShieldPlus, Upload, XCircle } from "lucide-react";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import AddAdminDialog from "@/components/admin/AddAdminDialog";
import SendTestEmailDialog from "@/components/admin/SendTestEmailDialog";
import { plural, QueryState, RefreshButton, runAdmin, sinceText, useAdminQuery, useInvalidateAdmin, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { adminAdmins, adminCron, adminOverview, adminRemove, adminSimulateTick, type AdminAdmin } from "@/lib/backend/admin";
import { isLocalBackend, projectLabel } from "@/lib/backend/supabase";
import { usePageTitle } from "@/lib/usePageTitle";

/** o nome do job em palavras */
const JOB_LABEL: Record<string, string> = { "agromonitor-simulacao": "Simulação das fazendas de exemplo", "agromonitor-notify": "Avisos por e-mail" };

const AdminSystem = () => {
  usePageTitle("Central · Sistema");
  const { user: me } = useAuth();
  const cron = useAdminQuery(["cron"], adminCron);
  const admins = useAdminQuery(["admins"], adminAdmins);
  const overview = useAdminQuery(["overview"], adminOverview);
  const invalidate = useInvalidateAdmin();
  const [adding, setAdding] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState<AdminAdmin | undefined>();
  const [ticking, setTicking] = useState(false);

  const simulate = async () => {
    setTicking(true);
    await runAdmin(adminSimulateTick, { title: "Simulação rodada", description: "As fazendas de exemplo ganharam leituras novas." }, "A simulação não rodou");
    setTicking(false);
    void invalidate();
  };
  const removeAdmin = async () => {
    if (!removing) return;
    await runAdmin(() => adminRemove(removing.user_id), { title: "Deixou de ser admin", description: `${removing.email} volta a ver só as fazendas em que entra.` }, "Não deu para tirar o admin");
    setRemoving(undefined);
    void invalidate();
  };

  const cronOk = overview.data?.cron_ok;

  return (
    <div className="space-y-3">
      <PageHeader
        title="Sistema"
        description="O relógio do servidor, a simulação, quem é admin e como publicar no Supabase real."
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => void simulate()} disabled={ticking}>
              <Play /> {ticking ? "Rodando…" : "Rodar a simulação agora"}
            </Button>
            <Button size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`} onClick={() => setAdding(true)}>
              <ShieldPlus /> Tornar alguém admin
            </Button>
            <RefreshButton onClick={() => void invalidate()} loading={cron.fetching || admins.fetching} />
            <MoreMenu items={[{ label: "Enviar e-mail de teste", icon: Send, onSelect: () => setTesting(true) }]} />
          </>
        }
      />

      <div className="grid gap-3 xl:grid-cols-2">
        <Panel
          icon={Clock}
          title="Relógio do servidor"
          side={
            cronOk === undefined ? undefined : cronOk ? (
              <Chip tone="green" icon={CheckCircle2}>
                Ligado
              </Chip>
            ) : (
              <Chip tone="red" icon={XCircle}>
                Parado
              </Chip>
            )
          }
          bodyClassName=""
        >
          <QueryState loading={cron.loading} error={cron.error} onRetry={() => void cron.refresh()} empty={(cron.data ?? []).length === 0} emptyIcon={Clock} emptyTitle="Nenhum trabalho agendado" emptyText="O banco não tem o pg_cron ligado ou os trabalhos ainda não foram criados (supabase/06_simulacao.sql). Sem ele, a simulação e os avisos por e-mail não rodam sozinhos." rows={2}>
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Trabalho</Th>
                  <Th className="max-sm:hidden">De quanto em quanto</Th>
                  <Th className="max-sm:hidden">Ativo</Th>
                  <Th right>Última rodada</Th>
                  <Th>Como foi</Th>
                </tr>
              </THead>
              <tbody>
                {(cron.data ?? []).map((j) => (
                  <Tr key={j.jobname}>
                    <Td>
                      <span className="block font-medium">{JOB_LABEL[j.jobname] ?? j.jobname}</span>
                      <span className="block text-xs text-muted-foreground">{j.jobname}</span>
                    </Td>
                    <Td className="max-sm:hidden">
                      <code className="text-xs">{j.schedule}</code>
                    </Td>
                    <Td className="max-sm:hidden">
                      {j.active ? (
                        <Chip tone="green" icon={Check}>
                          Sim
                        </Chip>
                      ) : (
                        <Chip tone="red" icon={XCircle}>
                          Não
                        </Chip>
                      )}
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground" title={whenText(j.last_run_at)}>
                      {sinceText(j.last_run_at, "nunca rodou")}
                    </Td>
                    <Td>{j.last_status ? j.last_status === "succeeded" ? <Chip tone="green">Deu certo</Chip> : <Chip tone="red" title={j.last_status}>Falhou</Chip> : <span className="text-xs text-muted-foreground">—</span>}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </QueryState>
          <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">A simulação cria leituras nas fazendas marcadas como exemplo. Os avisos por e-mail conferem todos os silos e mandam o aviso quando um passa do limite.</p>
        </Panel>

        <Panel icon={ShieldCheck} title="Admins da plataforma" side={<span className="text-xs text-muted-foreground">{admins.data ? plural(admins.data.length, "pessoa", "pessoas") : ""}</span>} bodyClassName="">
          <QueryState loading={admins.loading} error={admins.error} onRetry={() => void admins.refresh()} empty={(admins.data ?? []).length === 0} emptyIcon={ShieldCheck} emptyTitle="Nenhum admin" emptyText="Isso não devia acontecer: você está aqui." rows={2}>
            <ul className="divide-y divide-primary/25">
              {(admins.data ?? []).map((a) => (
                <li key={a.user_id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-medium">{a.email}</span>
                      {me?.id === a.user_id && <Chip tone="slate">você</Chip>}
                    </p>
                    <p className="text-xs text-muted-foreground">admin desde {whenText(a.created_at)}</p>
                  </div>
                  <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => setRemoving(a)} disabled={me?.id === a.user_id || (admins.data?.length ?? 0) <= 1}>
                    <ShieldOff /> Tirar admin
                  </Button>
                </li>
              ))}
            </ul>
          </QueryState>
          <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">Um admin vê e mexe em todas as fazendas. Sempre fica pelo menos um, e ninguém tira o próprio acesso.</p>
        </Panel>

        <Panel icon={Database} title="Banco em uso" bodyClassName="">
          <ul className="divide-y divide-primary/25 text-sm">
            <li className="flex items-center justify-between gap-2 px-3 py-2">
              <span>Projeto</span>
              <code className="text-xs">{projectLabel()}</code>
            </li>
            <li className="flex items-center justify-between gap-2 px-3 py-2">
              <span>Onde</span>
              {isLocalBackend() ? (
                <Chip tone="blue">Banco local (Docker)</Chip>
              ) : (
                <Chip tone="green" icon={CheckCircle2}>
                  Supabase na nuvem
                </Chip>
              )}
            </li>
            <li className="flex items-center justify-between gap-2 px-3 py-2">
              <span>Você</span>
              <span className="truncate text-xs text-muted-foreground">{me?.email}</span>
            </li>
          </ul>
        </Panel>

        <Panel icon={Upload} title="Como colocar no Supabase real" bodyClassName="p-3 text-sm">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Abra <code className="text-xs">supabase/colar/LEIA-ME.md</code> no projeto: ele tem a ordem certa e o que colar.
            </li>
            <li>
              No SQL Editor do Supabase, cole <code className="text-xs">supabase/colar/01_tudo.sql</code> (tabelas, regras, relógio e a central de admin).
            </li>
            <li>
              Publique as funções de <code className="text-xs">supabase/colar/functions/</code> (<code className="text-xs">ingest</code>, <code className="text-xs">notify</code>, <code className="text-xs">send-email</code> e <code className="text-xs">admin</code> com “Verify JWT” ligado) e as chaves do Resend.
            </li>
            <li>
              Crie o seu acesso de admin no SQL Editor: <code className="text-xs">select public.admin_bootstrap('seu e-mail', 'sua senha forte');</code>
            </li>
            <li>
              Aponte a plataforma para o projeto (<code className="text-xs">VITE_SUPABASE_URL</code> e <code className="text-xs">VITE_SUPABASE_ANON_KEY</code>), entre e abra <code className="text-xs">/admin</code>.
            </li>
          </ol>
          <p className="mt-3 border-t-2 border-primary/35 pt-2 text-xs text-muted-foreground">Depois de publicar, volte aqui: o relógio tem de aparecer ligado e o e-mail de teste tem de chegar.</p>
        </Panel>
      </div>

      <AddAdminDialog open={adding} onOpenChange={setAdding} onAdded={() => void invalidate()} />
      <SendTestEmailDialog open={testing} onOpenChange={setTesting} defaultTo={me?.email ?? ""} onSent={() => void invalidate("emails")} />
      <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tirar o admin de {removing?.email}?</AlertDialogTitle>
            <AlertDialogDescription>A pessoa volta a ver só as fazendas em que é membro. Dá para tornar admin de novo depois.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void removeAdmin()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <ShieldOff className="h-4 w-4" aria-hidden /> Tirar admin
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminSystem;
