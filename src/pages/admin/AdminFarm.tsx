/** Uma fazenda por dentro: equipe, silos, centrais, avisos, e-mails, links de carga e documentos */
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bell, Boxes, CheckCircle2, Eye, FileJson, FlaskConical, Link2, Mail, Pencil, Radio, Sprout, Thermometer, Trash2, UserCog, UserMinus, UserPlus, Users, Warehouse } from "lucide-react";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import ConfirmDeleteDialog from "@/components/admin/ConfirmDeleteDialog";
import MemberDialog from "@/components/admin/MemberDialog";
import RenameFarmDialog from "@/components/admin/RenameFarmDialog";
import { alertText, emailKindLabel, EmailStatusChip, fmtInt, LevelChip, LoadingRows, MemberStatusChip, OnlineChip, plural, QueryState, RefreshButton, RoleChip, runAdmin, sinceText, useAdminQuery, useInvalidateAdmin, useViewAsClient, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { fmt, GrainChip, LEVEL_COLOR, SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { adminDeleteFarm, adminFarm, adminRemoveMember, adminSeedDemo, adminSetDemo, type AdminMember } from "@/lib/backend/admin";
import { adminFarmId, viewFarmAsAdmin } from "@/lib/backend/sync";
import { signalLabel, batteryLabel } from "@/data/equipment";
import { usePageTitle } from "@/lib/usePageTitle";

const AdminFarm = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const detail = useAdminQuery(["farm", id], () => adminFarm(id), Boolean(id));
  const invalidate = useInvalidateAdmin();
  const viewAsClient = useViewAsClient();
  const d = detail.data;
  usePageTitle(d ? `Central · ${d.farm.name}` : "Central · Fazenda");

  const [member, setMember] = useState<{ open: boolean; member?: AdminMember }>({ open: false });
  const [removing, setRemoving] = useState<AdminMember | undefined>();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const emailsPager = usePager(d?.emails ?? [], 10, id);

  const refresh = () => void invalidate("farm", id);
  const refreshAll = () => void invalidate();

  const toggleDemo = () =>
    d && void runAdmin(() => adminSetDemo(id, !d.farm.demo), { title: d.farm.demo ? "Fazenda de verdade" : "Fazenda de exemplo", description: d.farm.demo ? "Sai da simulação." : "Entra na simulação e ganha leituras automáticas." }).then(refreshAll);
  const seed = () => d && void runAdmin(() => adminSeedDemo(id), { title: "Dados de exemplo colocados", description: "Silos, estoque e cargas da Fazenda Santa Luzia." }, "Não deu para pôr os dados de exemplo").then(refreshAll);
  const removeMember = async () => {
    if (!removing || !d) return;
    const ok = await runAdmin(() => adminRemoveMember(id, removing.id), { title: "Pessoa removida", description: `${removing.email} não entra mais na ${d.farm.name}.` }, "Não deu para remover");
    setRemoving(undefined);
    if (ok) refreshAll();
  };
  const removeFarm = async () => {
    if (!d) return;
    const ok = await runAdmin(
      async () => {
        if (adminFarmId() === id) await viewFarmAsAdmin(undefined);
        await adminDeleteFarm(id);
      },
      { title: "Fazenda apagada", description: `${d.farm.name} e tudo o que ela tinha foram apagados.` },
      "Não deu para apagar",
    );
    if (ok) {
      setDeleting(false);
      void invalidate();
      navigate("/admin/fazendas");
    }
  };

  if (detail.error) {
    return (
      <div className="space-y-3">
        <PageHeader title="Fazenda" />
        <QueryState loading={false} error={detail.error} onRetry={() => void detail.refresh()}>
          {null}
        </QueryState>
        <Button size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`} asChild>
          <Link to="/admin/fazendas">
            <ArrowLeft /> Voltar às fazendas
          </Link>
        </Button>
      </div>
    );
  }

  const gwOnline = d?.gateways.filter((g) => g.online).length ?? 0;
  const owners = d?.members.filter((m) => m.role === "dono" && m.status === "ativo") ?? [];

  return (
    <div className="space-y-3">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {d ? d.farm.name : "Carregando…"}
            {d?.farm.demo && (
              <Chip tone="blue" icon={FlaskConical}>
                Exemplo
              </Chip>
            )}
          </span>
        }
        description={d ? `Cliente desde ${whenText(d.farm.created_at).slice(0, 5)} · ${owners.length ? `dono: ${owners.map((o) => o.email).join(", ")}` : "sem dono ativo"}` : undefined}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => d && void viewAsClient(id, d.farm.name)} disabled={!d}>
              <Eye /> Ver como cliente
            </Button>
            <Button size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`} onClick={() => setMember({ open: true })} disabled={!d}>
              <UserPlus /> Adicionar pessoa
            </Button>
            <RefreshButton onClick={refresh} loading={detail.fetching} />
            <MoreMenu
              items={[
                { label: "Renomear", icon: Pencil, onSelect: () => setRenaming(true), disabled: !d },
                { label: d?.farm.demo ? "Tirar de exemplo" : "Marcar como exemplo", icon: FlaskConical, onSelect: toggleDemo, disabled: !d },
                { label: "Pôr dados de exemplo", icon: Sprout, onSelect: seed, disabled: !d },
                "sep",
                { label: "Todas as fazendas", icon: ArrowLeft, to: "/admin/fazendas" },
                "sep",
                { label: "Apagar fazenda", icon: Trash2, danger: true, onSelect: () => setDeleting(true), disabled: !d },
              ]}
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Stat icon={Users} label="Pessoas" value={d ? fmtInt(d.members.length) : "…"} hint={d ? `${plural(owners.length, "dono", "donos")}` : undefined} />
        <Stat icon={Boxes} label="Silos" value={d ? fmtInt(d.silos.length) : "…"} hint={d ? `${fmt(d.silos.reduce((s, x) => s + Number(x.capacity_t ?? 0), 0), 0)} t de capacidade` : undefined} />
        <Stat icon={Radio} label="Centrais em contato" value={d ? fmtInt(gwOnline) : "…"} unit={d ? `de ${d.gateways.length}` : undefined} color={d && d.gateways.length > gwOnline ? LEVEL_COLOR.atencao : undefined} />
        <Stat icon={Bell} label="Avisos abertos" value={d ? fmtInt(d.alerts.length) : "…"} color={d && d.alerts.length ? LEVEL_COLOR.critico : undefined} />
        <Stat icon={Mail} label="E-mails" value={d ? fmtInt(d.emails.length) : "…"} hint="últimos 50" />
        <Stat icon={FileJson} label="Documentos" value={d ? fmtInt(d.state.length) : "…"} hint={d && d.state.length ? `atualizado ${sinceText(d.state.map((s) => s.updated_at).sort().at(-1))}` : "nada salvo ainda"} />
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <Panel icon={Users} title="Equipe" side={<span className="text-xs text-muted-foreground">{d ? plural(d.members.length, "pessoa", "pessoas") : ""}</span>} bodyClassName="">
          {!d ? (
            <LoadingRows n={3} />
          ) : d.members.length === 0 ? (
            <Empty
              icon={Users}
              title="Ninguém nesta fazenda"
              text="Adicione o dono por e-mail."
              action={
                <Button size="sm" className="h-8" onClick={() => setMember({ open: true })}>
                  <UserPlus /> Adicionar
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-primary/25">
              {d.members.map((m) => (
                <li key={m.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{m.email}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <RoleChip role={m.role} />
                      <MemberStatusChip status={m.status} />
                      {m.name && <span className="text-xs text-muted-foreground">{m.name}</span>}
                    </p>
                  </div>
                  <MoreMenu
                    title={m.email}
                    label={`Mais ações de ${m.email}`}
                    className="h-7 w-7"
                    items={[
                      { label: "Mudar papel ou situação", icon: UserCog, onSelect: () => setMember({ open: true, member: m }) },
                      "sep",
                      { label: "Remover da fazenda", icon: UserMinus, danger: true, onSelect: () => setRemoving(m) },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={Boxes} title="Silos" side={<span className="text-xs text-muted-foreground">{d ? plural(d.silos.length, "silo", "silos") : ""}</span>} bodyClassName="">
          {!d ? (
            <LoadingRows n={3} />
          ) : d.silos.length === 0 ? (
            <Empty icon={Boxes} title="Nenhum silo cadastrado" text="O cliente cadastra em Configurações › Fazenda e silos, ou você põe os dados de exemplo." />
          ) : (
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Silo</Th>
                  <Th>Grão</Th>
                  <Th right>Capacidade</Th>
                  <Th right className="max-sm:hidden">Cabos × pontos</Th>
                  <Th right>Máx.</Th>
                  <Th right className="max-2xl:hidden">Última leitura</Th>
                </tr>
              </THead>
              <tbody>
                {d.silos.map((s) => (
                  <Tr key={s.id}>
                    <Td>
                      <span className="font-medium">{s.name}</span> <span className="text-xs text-muted-foreground">{s.code}</span>
                    </Td>
                    <Td>
                      <span className="flex items-center gap-1.5">
                        <GrainChip grain={s.grain} /> {s.grain}
                      </span>
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {fmt(Number(s.capacity_t ?? 0), 0)} <span className="text-xs text-muted-foreground">t</span>
                    </Td>
                    <Td num className="max-sm:hidden">
                      {fmtInt(s.cables)} × {fmtInt(s.points)}
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {s.max_temp === null || s.max_temp === undefined ? "—" : (
                        <>
                          {fmt(Number(s.max_temp))} <span className="text-xs text-muted-foreground">°C</span>
                        </>
                      )}
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground max-2xl:hidden">
                      {sinceText(s.last_reading_at)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </Panel>

        <Panel icon={Radio} title="Centrais" bodyClassName="">
          {!d ? (
            <LoadingRows n={2} />
          ) : d.gateways.length === 0 ? (
            <Empty icon={Radio} title="Nenhuma central" text="A central aparece aqui quando manda a primeira leitura para o banco." />
          ) : (
            <ul className="divide-y divide-primary/25">
              {d.gateways.map((g) => (
                <li key={g.id} className="space-y-1 px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate font-medium">{g.name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <OnlineChip online={g.online} lastSeen={g.last_seen_at} />
                      <span className="whitespace-nowrap text-xs text-muted-foreground">{sinceText(g.last_seen_at)}</span>
                    </span>
                  </div>
                  <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
                    <span>Bateria: {g.battery === null ? "—" : `${fmtInt(g.battery)} %, ${batteryLabel(g.battery).toLowerCase()}`}</span>
                    <span>Sinal: {g.signal === null ? "—" : `${g.signal} dBm, ${signalLabel(g.signal).toLowerCase()}`}</span>
                    <span>Versão: {g.firmware ?? "—"}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={Bell} title="Avisos abertos" bodyClassName="">
          {!d ? (
            <LoadingRows n={2} />
          ) : d.alerts.length === 0 ? (
            <Empty icon={CheckCircle2} title="Nenhum aviso aberto" text="Nenhum silo desta fazenda está esquentando agora." />
          ) : (
            <ul className="divide-y divide-primary/25">
              {d.alerts.map((a) => (
                <li key={a.key} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Thermometer className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="truncate font-medium">{alertText(a.key)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <LevelChip level={a.level} />
                    <span className="whitespace-nowrap text-xs text-muted-foreground">avisado {sinceText(a.notified_at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={Mail} title="E-mails" side={<span className="text-xs text-muted-foreground">{d ? `últimos ${d.emails.length}` : ""}</span>} className="xl:col-span-2" bodyClassName="">
          {!d ? (
            <LoadingRows n={3} />
          ) : d.emails.length === 0 ? (
            <Empty icon={Mail} title="Nenhum e-mail saiu para esta fazenda" text="Avisos de silo, resumos e cargas entregues aparecem aqui." />
          ) : (
            <>
              <DataTable dense>
                <THead>
                  <tr>
                    <Th>Quando</Th>
                    <Th>Para</Th>
                    <Th className="max-sm:hidden">Modelo</Th>
                    <Th className="max-xl:hidden">Assunto</Th>
                    <Th>Situação</Th>
                  </tr>
                </THead>
                <tbody>
                  {emailsPager.slice.map((e) => (
                    <Tr key={e.id}>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{whenText(e.created_at)}</Td>
                      <Td className="max-w-[7rem] truncate sm:max-w-[14rem]">{e.to ?? "—"}</Td>
                      <Td className="whitespace-nowrap max-sm:hidden">{emailKindLabel(e.kind)}</Td>
                      <Td className="max-w-[22rem] truncate text-muted-foreground max-xl:hidden">{e.subject ?? "—"}</Td>
                      <Td>
                        <EmailStatusChip status={e.status} error={e.error} />
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
              <Pager page={emailsPager.page} pages={emailsPager.pages} onPage={emailsPager.setPage} total={emailsPager.total} from={emailsPager.from} to={emailsPager.to} label="e-mails" />
            </>
          )}
        </Panel>

        <Panel icon={Link2} title="Links de carga abertos" bodyClassName="">
          {!d ? (
            <LoadingRows n={2} />
          ) : d.links.length === 0 ? (
            <Empty icon={Link2} title="Nenhum link de motorista aberto" text="Cada carga planejada gera um link que o motorista abre no celular." />
          ) : (
            <ul className="divide-y divide-primary/25">
              {d.links.map((l) => (
                <li key={l.token} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{l.summary ?? l.load_id}</span>
                    <span className="block truncate text-xs text-muted-foreground">/carga/{l.token.slice(0, 8)}…</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">{l.expires_at ? `vence ${whenText(l.expires_at)}` : "sem vencimento"}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={FileJson} title="Documentos da fazenda" bodyClassName="">
          {!d ? (
            <LoadingRows n={3} />
          ) : d.state.length === 0 ? (
            <Empty icon={FileJson} title="Nada salvo ainda" text="Configurações, estoque, cargas e calendário viram documentos quando o cliente mexe na plataforma." />
          ) : (
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Documento</Th>
                  <Th right>Versão</Th>
                  <Th right>Atualizado</Th>
                </tr>
              </THead>
              <tbody>
                {d.state.map((s) => (
                  <Tr key={s.key}>
                    <Td className="font-medium">{s.key}</Td>
                    <Td num>{fmtInt(s.version)}</Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {whenText(s.updated_at)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </Panel>
      </div>

      <p className="text-xs text-muted-foreground">
        <Warehouse className="mr-1 inline h-3.5 w-3.5 align-text-bottom" aria-hidden />
        Tudo o que você vê aqui é o que o cliente tem no banco. Para olhar como ele vê, use “Ver como cliente”.
      </p>

      {d && (
        <>
          <MemberDialog open={member.open} onOpenChange={(o) => setMember((s) => ({ ...s, open: o }))} farmId={id} farmName={d.farm.name} member={member.member} onSaved={refreshAll} />
          <RenameFarmDialog open={renaming} onOpenChange={setRenaming} farm={{ id, name: d.farm.name }} onSaved={refreshAll} />
          <ConfirmDeleteDialog
            open={deleting}
            onOpenChange={setDeleting}
            title={`Apagar ${d.farm.name}?`}
            description="Somem os silos, as leituras, a equipe, os documentos e os e-mails dessa fazenda. As contas das pessoas continuam existindo."
            name={d.farm.name}
            verb="Apagar fazenda"
            onConfirm={removeFarm}
          />
          <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remover {removing?.email}?</AlertDialogTitle>
                <AlertDialogDescription>Essa pessoa deixa de entrar na {d.farm.name}. Dá para adicionar de novo depois.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => void removeMember()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  <UserMinus className="h-4 w-4" aria-hidden /> Remover
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
};

export default AdminFarm;
