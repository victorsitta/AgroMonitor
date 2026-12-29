/** Fazendas: todos os clientes, com central, avisos e e-mails; ver como cliente, detalhes e mais ações */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Eye, FlaskConical, Info, Pencil, Radio, Search, Sprout, Trash2, UserPlus, Users, Warehouse } from "lucide-react";
import Chip from "@/components/app/Chip";
import MoreMenu, { type MenuItem } from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import ConfirmDeleteDialog from "@/components/admin/ConfirmDeleteDialog";
import NewClientDialog from "@/components/admin/NewClientDialog";
import RenameFarmDialog from "@/components/admin/RenameFarmDialog";
import { FarmLink, fmtInt, OnlineChip, plural, QueryState, RefreshButton, runAdmin, sinceText, useAdminQuery, useInvalidateAdmin, useViewAsClient, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { BarSpacer, FilterBar, Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminDeleteFarm, adminFarms, adminSeedDemo, adminSetDemo, type AdminFarmRow } from "@/lib/backend/admin";
import { adminFarmId, viewFarmAsAdmin } from "@/lib/backend/sync";
import { downloadCsv } from "@/lib/csv";
import { usePageTitle } from "@/lib/usePageTitle";

type Filter = "todas" | "aviso" | "muda" | "exemplo";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "aviso", label: "Com aviso" },
  { value: "muda", label: "Central muda" },
  { value: "exemplo", label: "Exemplo" },
];

const NONE: AdminFarmRow[] = [];

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const AdminFarms = () => {
  usePageTitle("Central · Fazendas");
  const navigate = useNavigate();
  const farms = useAdminQuery(["farms"], adminFarms);
  const invalidate = useInvalidateAdmin();
  const viewAsClient = useViewAsClient();
  const [filter, setFilter] = useState<Filter>("todas");
  const [query, setQuery] = useState("");
  const [newClient, setNewClient] = useState(false);
  const [renaming, setRenaming] = useState<AdminFarmRow | undefined>();
  const [deleting, setDeleting] = useState<AdminFarmRow | undefined>();

  const all = farms.data ?? NONE;
  const filtered = useMemo(() => {
    const q = fold(query.trim());
    return all.filter((f) => {
      if (filter === "aviso" && f.alerts_open === 0) return false;
      if (filter === "muda" && (!f.gateway_name || f.gateway_online)) return false;
      if (filter === "exemplo" && !f.demo) return false;
      if (q && !fold(`${f.name} ${f.owner_email ?? ""} ${f.gateway_name ?? ""}`).includes(q)) return false;
      return true;
    });
  }, [all, filter, query]);
  const pager = usePager(filtered, 15, `${filter}|${query}`);
  const refresh = () => void invalidate("farms");

  const toggleDemo = (f: AdminFarmRow) =>
    void runAdmin(() => adminSetDemo(f.id, !f.demo), { title: f.demo ? "Fazenda de verdade" : "Fazenda de exemplo", description: f.demo ? `${f.name} sai da simulação.` : `${f.name} entra na simulação e ganha leituras automáticas.` }).then(refresh);
  const seed = (f: AdminFarmRow) => void runAdmin(() => adminSeedDemo(f.id), { title: "Dados de exemplo colocados", description: `${f.name} ficou com os silos, estoque e cargas da Fazenda Santa Luzia.` }, "Não deu para pôr os dados de exemplo").then(refresh);
  const remove = async () => {
    if (!deleting) return;
    const f = deleting;
    const ok = await runAdmin(
      async () => {
        if (adminFarmId() === f.id) await viewFarmAsAdmin(undefined);
        await adminDeleteFarm(f.id);
      },
      { title: "Fazenda apagada", description: `${f.name} e tudo o que ela tinha foram apagados.` },
      "Não deu para apagar",
    );
    if (ok) {
      setDeleting(undefined);
      void invalidate();
    }
  };

  const exportCsv = () =>
    downloadCsv(
      "fazendas",
      ["Fazenda", "Exemplo", "Dono", "Membros", "Silos", "Central", "Central em contato", "Última vez da central", "Avisos abertos", "E-mails 7 dias", "Leituras 24 h", "Última leitura", "Cargas abertas", "Criada em"],
      all.map((f) => [f.name, f.demo ? "sim" : "não", f.owner_email ?? "", f.members, f.silos, f.gateway_name ?? "", f.gateway_online ? "sim" : "não", whenText(f.gateway_last_seen), f.alerts_open, f.emails_7d, f.readings_24h, whenText(f.last_reading_at), f.loads_open, whenText(f.created_at)]),
    );

  const menuFor = (f: AdminFarmRow): (MenuItem | "sep")[] => [
    { label: "Renomear", icon: Pencil, onSelect: () => setRenaming(f) },
    { label: f.demo ? "Tirar de exemplo" : "Marcar como exemplo", icon: FlaskConical, onSelect: () => toggleDemo(f) },
    { label: "Pôr dados de exemplo", icon: Sprout, onSelect: () => seed(f) },
    "sep",
    { label: "Apagar fazenda", icon: Trash2, danger: true, onSelect: () => setDeleting(f) },
  ];

  const centralCell = (f: AdminFarmRow) =>
    f.gateway_name ? (
      <span className="flex flex-wrap items-center gap-1.5">
        <OnlineChip online={f.gateway_online} lastSeen={f.gateway_last_seen} />
        <span className="whitespace-nowrap text-xs text-muted-foreground">{sinceText(f.gateway_last_seen)}</span>
      </span>
    ) : (
      <span className="text-xs text-muted-foreground">sem central</span>
    );

  const online = all.filter((f) => f.gateway_online).length;
  const withAlerts = all.filter((f) => f.alerts_open > 0).length;

  return (
    <div className="space-y-3">
      <PageHeader
        title="Fazendas"
        description={farms.data ? `${plural(all.length, "fazenda", "fazendas")} · ${online} com central em contato · ${withAlerts} com aviso aberto` : "Todos os clientes da AgroMonitor."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setNewClient(true)}>
              <UserPlus /> Novo cliente
            </Button>
            <RefreshButton onClick={refresh} loading={farms.fetching} />
            <MoreMenu
              items={[
                { label: "Ver as centrais", icon: Radio, to: "/admin/centrais" },
                { label: "Ver os usuários", icon: Users, to: "/admin/usuarios" },
                "sep",
                { label: "Baixar planilha de fazendas", icon: Download, onSelect: exportCsv, disabled: all.length === 0 },
              ]}
            />
          </>
        }
      />

      <FilterBar>
        <label className="relative flex h-8 w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Buscar fazenda" placeholder="Fazenda, dono ou central…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 pl-8 text-xs" />
        </label>
        <Segmented<Filter> label="Mostrar" value={filter} onChange={setFilter} options={FILTERS} />
        <BarSpacer />
        <span className="px-1 text-xs text-muted-foreground tabular-nums">{filtered.length === all.length ? plural(all.length, "fazenda", "fazendas") : `${filtered.length} de ${all.length}`}</span>
      </FilterBar>

      <Panel icon={Warehouse} title="Clientes" bodyClassName="">
        <QueryState
          loading={farms.loading}
          error={farms.error}
          onRetry={() => void farms.refresh()}
          empty={filtered.length === 0}
          emptyIcon={Warehouse}
          emptyTitle={all.length === 0 ? "Nenhuma fazenda ainda" : "Nenhuma fazenda com esse filtro"}
          emptyText={all.length === 0 ? "Crie o primeiro cliente: a pessoa, a fazenda e, se quiser, os dados de exemplo." : "Mude o filtro ou a busca."}
          emptyAction={
            all.length === 0 ? (
              <Button size="sm" className="h-8" onClick={() => setNewClient(true)}>
                <UserPlus /> Novo cliente
              </Button>
            ) : undefined
          }
          rows={6}
        >
          {/* celular e tablet: um cartão por fazenda */}
          <ul className="divide-y divide-primary/25 xl:hidden">
            {pager.slice.map((f) => (
              <li key={f.id} className="space-y-1.5 px-3 py-2.5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5">
                      <FarmLink id={f.id} name={f.name} />
                      {f.demo && (
                        <Chip tone="blue" icon={FlaskConical}>
                          Exemplo
                        </Chip>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{f.owner_email ?? "sem dono"}</p>
                  </div>
                  <MoreMenu title={f.name} label={`Mais ações de ${f.name}`} className="h-7 w-7" items={menuFor(f)} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {centralCell(f)}
                  <span className="tabular-nums">{plural(f.members, "pessoa", "pessoas")}</span>
                  <span className="tabular-nums">{plural(f.silos, "silo", "silos")}</span>
                  {f.alerts_open > 0 && <Chip tone="red">{plural(f.alerts_open, "aviso", "avisos")}</Chip>}
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" className="h-7 text-xs" onClick={() => void viewAsClient(f.id, f.name)}>
                    <Eye /> Ver como cliente
                  </Button>
                  <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => navigate(`/admin/fazendas/${f.id}`)}>
                    <Info /> Detalhes
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden xl:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Fazenda</Th>
                  <Th right>Pessoas</Th>
                  <Th right>Silos</Th>
                  <Th>Central</Th>
                  <Th right>Avisos</Th>
                  <Th right className="max-2xl:hidden">E-mails 7 d</Th>
                  <Th right>Leituras 24 h</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((f) => (
                  <Tr key={f.id}>
                    <Td>
                      <span className="flex min-w-0 flex-col">
                        <span className="flex items-center gap-1.5">
                          <FarmLink id={f.id} name={f.name} />
                          {f.demo && (
                            <Chip tone="blue" icon={FlaskConical}>
                              Exemplo
                            </Chip>
                          )}
                        </span>
                        <span className="max-w-[16rem] truncate text-xs text-muted-foreground">{f.owner_email ?? "sem dono"}</span>
                      </span>
                    </Td>
                    <Td num>{fmtInt(f.members)}</Td>
                    <Td num>{fmtInt(f.silos)}</Td>
                    <Td>{centralCell(f)}</Td>
                    <Td num>{f.alerts_open > 0 ? <Chip tone="red">{fmtInt(f.alerts_open)}</Chip> : <span className="text-muted-foreground">0</span>}</Td>
                    <Td num className="max-2xl:hidden">{fmtInt(f.emails_7d)}</Td>
                    <Td num>{fmtInt(f.readings_24h)}</Td>
                    <Td right>
                      <span className="flex items-center justify-end gap-1.5">
                        <Button size="sm" className="h-7 text-xs" onClick={() => void viewAsClient(f.id, f.name)}>
                          <Eye /> Ver como cliente
                        </Button>
                        <Button size="sm" variant="outline" className={`h-7 text-xs max-2xl:hidden ${SOFT_HOVER}`} onClick={() => navigate(`/admin/fazendas/${f.id}`)}>
                          Detalhes
                        </Button>
                        <MoreMenu title={f.name} label={`Mais ações de ${f.name}`} className="h-7 w-7" items={menuFor(f)} />
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="fazendas" />
        </QueryState>
      </Panel>

      <NewClientDialog open={newClient} onOpenChange={setNewClient} onCreated={() => void invalidate()} />
      <RenameFarmDialog open={Boolean(renaming)} onOpenChange={(o) => !o && setRenaming(undefined)} farm={renaming} onSaved={() => void invalidate()} />
      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Apagar ${deleting?.name ?? "a fazenda"}?`}
        description={`Somem os silos, as leituras, a equipe, os documentos e os e-mails dessa fazenda. As contas das pessoas continuam existindo.${deleting?.members ? ` ${plural(deleting.members, "pessoa perde", "pessoas perdem")} o acesso.` : ""}`}
        name={deleting?.name ?? ""}
        verb="Apagar fazenda"
        onConfirm={remove}
      />
    </div>
  );
};

export default AdminFarms;
