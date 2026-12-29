/** Usuários: todas as contas, em que fazendas entram, quem é admin; trocar senha, convite, admin, apagar */
import { useMemo, useState } from "react";
import { Check, Clock, Copy, KeyRound, Link2, Search, ShieldCheck, ShieldOff, ShieldPlus, Trash2, UserPlus, Users, Warehouse } from "lucide-react";
import Chip from "@/components/app/Chip";
import MoreMenu, { type MenuItem } from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import AddAdminDialog from "@/components/admin/AddAdminDialog";
import ConfirmDeleteDialog from "@/components/admin/ConfirmDeleteDialog";
import NewClientDialog from "@/components/admin/NewClientDialog";
import PasswordDialog from "@/components/admin/PasswordDialog";
import { AdminChip, copyText, fmtInt, plural, QueryState, RefreshButton, runAdmin, sinceText, useAdminQuery, useInvalidateAdmin, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { BarSpacer, FilterBar, LEVEL_COLOR, Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { adminAdd, adminCall, adminRemove, adminUsers, type AdminUser } from "@/lib/backend/admin";
import { ROLE_LABEL } from "@/lib/backend/team";
import { usePageTitle } from "@/lib/usePageTitle";

type Filter = "todos" | "admins" | "sem-confirmar" | "sem-fazenda";
const NONE: AdminUser[] = [];

const AdminUsers = () => {
  usePageTitle("Central · Usuários");
  const { user: me } = useAuth();
  const users = useAdminQuery(["users"], adminUsers);
  const invalidate = useInvalidateAdmin();
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");
  const [newClient, setNewClient] = useState(false);
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [password, setPassword] = useState<AdminUser | undefined>();
  const [deleting, setDeleting] = useState<AdminUser | undefined>();
  const [invite, setInvite] = useState<{ email: string; url: string } | undefined>();

  const all = users.data ?? NONE;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((u) => {
      if (filter === "admins" && !u.is_admin) return false;
      if (filter === "sem-confirmar" && u.confirmed) return false;
      if (filter === "sem-fazenda" && u.farms.length > 0) return false;
      return !q || `${u.email} ${u.farms.map((f) => f.farm_name).join(" ")}`.toLowerCase().includes(q);
    });
  }, [all, filter, query]);
  const pager = usePager(filtered, 20, `${filter}|${query}`);
  const admins = all.filter((u) => u.is_admin).length;
  const unconfirmed = all.filter((u) => !u.confirmed).length;
  const refreshAll = () => void invalidate();

  const inviteLink = (u: AdminUser) =>
    void runAdmin(
      async () => {
        const out = await adminCall("invite_link", { email: u.email });
        setInvite({ email: u.email, url: out.url });
      },
      { title: "Link de convite pronto", description: "Mande para a pessoa escolher a senha e entrar." },
      "Não deu para gerar o link",
    );
  const toggleAdmin = (u: AdminUser) =>
    void runAdmin(() => (u.is_admin ? adminRemove(u.id) : adminAdd(u.email)), { title: u.is_admin ? "Deixou de ser admin" : "Novo admin", description: u.is_admin ? `${u.email} volta a ver só as fazendas em que entra.` : `${u.email} agora vê e mexe em todas as fazendas.` }, u.is_admin ? "Não deu para tirar o admin" : "Não deu para tornar admin").then(refreshAll);
  const remove = async () => {
    if (!deleting) return;
    const ok = await runAdmin(() => adminCall("delete_user", { user_id: deleting.id }), { title: "Usuário apagado", description: `${deleting.email} não entra mais. As fazendas continuam.` }, "Não deu para apagar");
    if (ok) {
      setDeleting(undefined);
      refreshAll();
    }
  };

  const menuFor = (u: AdminUser): (MenuItem | "sep")[] => {
    const isMe = me?.id === u.id;
    return [
      { label: "Link de convite", icon: Link2, onSelect: () => inviteLink(u) },
      { label: u.is_admin ? "Tirar admin" : "Tornar admin", icon: u.is_admin ? ShieldOff : ShieldPlus, onSelect: () => toggleAdmin(u), disabled: isMe },
      "sep",
      { label: "Apagar usuário", icon: Trash2, danger: true, disabled: isMe || u.is_admin, onSelect: () => setDeleting(u) },
    ];
  };

  const farmsCell = (u: AdminUser) =>
    u.farms.length === 0 ? (
      <span className="text-xs text-muted-foreground">sem fazenda</span>
    ) : (
      <span className="flex flex-wrap gap-1">
        {u.farms.map((f) => (
          <Chip key={f.farm_id} tone={f.status === "ativo" ? "slate" : "amber"} title={`${ROLE_LABEL[f.role]}${f.status === "convidado" ? " · convite pendente" : ""}`}>
            {f.farm_name} · {ROLE_LABEL[f.role].toLowerCase()}
          </Chip>
        ))}
      </span>
    );

  return (
    <div className="space-y-3">
      <PageHeader
        title="Usuários"
        description={users.data ? `${plural(all.length, "conta", "contas")} · ${plural(admins, "admin", "admins")} · ${plural(unconfirmed, "sem confirmar o e-mail", "sem confirmar o e-mail")}` : "Todas as contas da plataforma."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setNewClient(true)}>
              <UserPlus /> Novo cliente
            </Button>
            <Button size="sm" variant="outline" className={`h-8 ${SOFT_HOVER}`} onClick={() => setAddingAdmin(true)}>
              <ShieldPlus /> Tornar alguém admin
            </Button>
            <RefreshButton onClick={() => void invalidate("users")} loading={users.fetching} />
            <MoreMenu items={[{ label: "Ver as fazendas", icon: Warehouse, to: "/admin/fazendas" }]} />
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={Users} label="Contas" value={users.data ? fmtInt(all.length) : "…"} hint="em toda a plataforma" />
        <Stat icon={ShieldCheck} label="Admins" value={users.data ? fmtInt(admins) : "…"} hint="veem todas as fazendas" />
        <Stat icon={Clock} label="Sem confirmar" value={users.data ? fmtInt(unconfirmed) : "…"} hint={unconfirmed ? "mande o link de convite" : "todas confirmadas"} color={unconfirmed ? LEVEL_COLOR.atencao : undefined} />
      </div>

      <FilterBar>
        <label className="relative flex h-8 w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Buscar usuário" placeholder="E-mail ou fazenda…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 pl-8 text-xs" />
        </label>
        <Segmented<Filter>
          label="Mostrar"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: "Todos" },
            { value: "admins", label: "Admins" },
            { value: "sem-confirmar", label: "Sem confirmar" },
            { value: "sem-fazenda", label: "Sem fazenda" },
          ]}
        />
        <BarSpacer />
        <span className="px-1 text-xs text-muted-foreground tabular-nums">{plural(filtered.length, "conta", "contas")}</span>
      </FilterBar>

      <Panel icon={Users} title="Contas" bodyClassName="">
        <QueryState loading={users.loading} error={users.error} onRetry={() => void users.refresh()} empty={filtered.length === 0} emptyIcon={Users} emptyTitle={all.length ? "Nenhuma conta com esse filtro" : "Nenhuma conta"} emptyText={all.length ? "Mude o filtro ou a busca." : "Crie o primeiro cliente."} rows={6}>
          <ul className="divide-y divide-primary/25 xl:hidden">
            {pager.slice.map((u) => (
              <li key={u.id} className="space-y-1.5 px-3 py-2.5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-medium">{u.email}</span>
                      {u.is_admin && <AdminChip />}
                      {me?.id === u.id && <Chip tone="slate">você</Chip>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      criado {whenText(u.created_at)} · último acesso {sinceText(u.last_sign_in_at)}
                      {!u.confirmed && " · e-mail não confirmado"}
                    </p>
                  </div>
                  <MoreMenu title={u.email} label={`Mais ações de ${u.email}`} className="h-7 w-7" items={menuFor(u)} />
                </div>
                <div>{farmsCell(u)}</div>
                <div>
                  <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => setPassword(u)}>
                    <KeyRound /> Trocar senha
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden xl:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>E-mail</Th>
                  <Th>Fazendas</Th>
                  <Th>Confirmado</Th>
                  <Th right>Criado</Th>
                  <Th right>Último acesso</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((u) => (
                  <Tr key={u.id}>
                    <Td>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium">{u.email}</span>
                        {u.is_admin && <AdminChip />}
                        {me?.id === u.id && <Chip tone="slate">você</Chip>}
                      </span>
                    </Td>
                    <Td>{farmsCell(u)}</Td>
                    <Td>
                      {u.confirmed ? (
                        <Chip tone="green" icon={Check}>
                          Sim
                        </Chip>
                      ) : (
                        <Chip tone="amber" icon={Clock} title="Ainda não confirmou o e-mail: mande o link de convite">
                          Não
                        </Chip>
                      )}
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {whenText(u.created_at)}
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {sinceText(u.last_sign_in_at, "nunca entrou")}
                    </Td>
                    <Td right>
                      <span className="flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => setPassword(u)}>
                          <KeyRound /> Trocar senha
                        </Button>
                        <MoreMenu title={u.email} label={`Mais ações de ${u.email}`} className="h-7 w-7" items={menuFor(u)} />
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="contas" />
        </QueryState>
      </Panel>
      <p className="text-xs text-muted-foreground">Apagar um usuário não apaga a fazenda dele: outra pessoa pode virar dona depois. Um admin precisa deixar de ser admin antes de ser apagado.</p>

      <NewClientDialog open={newClient} onOpenChange={setNewClient} onCreated={refreshAll} />
      <AddAdminDialog open={addingAdmin} onOpenChange={setAddingAdmin} onAdded={refreshAll} />
      <PasswordDialog open={Boolean(password)} onOpenChange={(o) => !o && setPassword(undefined)} user={password ? { id: password.id, email: password.email } : undefined} />
      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Apagar ${deleting?.email ?? "o usuário"}?`}
        description="A conta some e a pessoa não entra mais. As fazendas em que ela estava continuam, sem ela."
        name={deleting?.email ?? ""}
        verb="Apagar usuário"
        onConfirm={remove}
      />
      <Dialog open={Boolean(invite)} onOpenChange={(o) => !o && setInvite(undefined)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Link de convite</DialogTitle>
            <DialogDescription>Mande este link para {invite?.email}. Ao abrir, a pessoa escolhe a senha e entra.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-muted/40 p-2">
            <code className="min-w-0 flex-1 truncate text-xs">{invite?.url}</code>
            <Button size="sm" className="h-8 shrink-0" onClick={() => invite && void copyText(invite.url, "Link copiado")}>
              <Copy /> Copiar
            </Button>
          </div>
          <DialogFooter>
            <Button className="h-9" onClick={() => setInvite(undefined)}>
              Pronto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;
