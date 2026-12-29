/** E-mails: tudo o que saiu (ou não saiu) para todas as fazendas; mandar um teste */
import { useMemo, useState } from "react";
import { Check, Mail, Search, Send, Warehouse, XCircle } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import SendTestEmailDialog from "@/components/admin/SendTestEmailDialog";
import { emailKindLabel, EmailStatusChip, FarmLink, fmtInt, plural, QueryState, RefreshButton, useAdminQuery, useInvalidateAdmin, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { BarSpacer, FilterBar, LEVEL_COLOR, Segmented } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { adminEmails, type AdminEmailRow, type EmailStatus } from "@/lib/backend/admin";
import { usePageTitle } from "@/lib/usePageTitle";

type Filter = "todos" | EmailStatus;
const LIMIT = 300;
const NONE: AdminEmailRow[] = [];

const AdminEmails = () => {
  usePageTitle("Central · E-mails");
  const { user } = useAuth();
  const emails = useAdminQuery(["emails", LIMIT], () => adminEmails(LIMIT));
  const invalidate = useInvalidateAdmin();
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");
  const [testing, setTesting] = useState(false);

  const all = emails.data ?? NONE;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((e) => (filter === "todos" || e.status === filter) && (!q || `${e.to ?? ""} ${e.subject ?? ""} ${e.farm_name ?? ""} ${emailKindLabel(e.kind)}`.toLowerCase().includes(q)));
  }, [all, filter, query]);
  const pager = usePager(filtered, 20, `${filter}|${query}`);
  const failed = all.filter((e) => e.status === "erro").length;
  const simulated = all.filter((e) => e.status === "simulado").length;

  return (
    <div className="space-y-3">
      <PageHeader
        title="E-mails"
        description={emails.data ? `Últimos ${fmtInt(all.length)} e-mails de todas as fazendas · ${plural(failed, "não saiu", "não saíram")}` : "Tudo o que a plataforma mandou por e-mail."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setTesting(true)}>
              <Send /> Enviar teste
            </Button>
            <RefreshButton onClick={() => void invalidate("emails")} loading={emails.fetching} />
            <MoreMenu items={[{ label: "Ver as fazendas", icon: Warehouse, to: "/admin/fazendas" }]} />
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={Mail} label="Na lista" value={emails.data ? fmtInt(all.length) : "…"} hint={`até ${LIMIT} mais novos`} />
        <Stat icon={XCircle} label="Não saíram" value={emails.data ? fmtInt(failed) : "…"} hint={failed ? "conferir a chave do Resend" : "nenhum"} color={failed ? LEVEL_COLOR.critico : undefined} />
        <Stat icon={Check} label="Simulados" value={emails.data ? fmtInt(simulated) : "…"} hint={simulated ? "servidor sem chave de envio" : "nenhum"} color={simulated ? LEVEL_COLOR.atencao : undefined} />
      </div>

      <FilterBar>
        <label className="relative flex h-8 w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Buscar e-mail" placeholder="Para, assunto, fazenda ou modelo…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 pl-8 text-xs" />
        </label>
        <Segmented<Filter>
          label="Situação"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: "Todos" },
            { value: "enviado", label: "Enviados" },
            { value: "erro", label: "Não saíram" },
            { value: "simulado", label: "Simulados" },
          ]}
        />
        <BarSpacer />
        <span className="px-1 text-xs text-muted-foreground tabular-nums">{plural(filtered.length, "e-mail", "e-mails")}</span>
      </FilterBar>

      <Panel icon={Mail} title="E-mails, do mais novo ao mais antigo" bodyClassName="">
        <QueryState loading={emails.loading} error={emails.error} onRetry={() => void emails.refresh()} empty={filtered.length === 0} emptyIcon={Mail} emptyTitle={all.length ? "Nenhum e-mail com esse filtro" : "Nenhum e-mail saiu ainda"} emptyText={all.length ? "Mude o filtro ou a busca." : "Mande um teste para conferir se o envio está de pé."} emptyAction={all.length ? undefined : <Button size="sm" className="h-8" onClick={() => setTesting(true)}><Send /> Enviar teste</Button>} rows={6}>
          <ul className="divide-y divide-primary/25 lg:hidden">
            {pager.slice.map((e) => (
              <li key={e.id} className="space-y-1 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{emailKindLabel(e.kind)}</span>
                  <EmailStatusChip status={e.status} error={e.error} />
                </div>
                <p className="truncate text-xs">{e.subject ?? "—"}</p>
                <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="min-w-0 truncate">
                    {e.to ?? "—"}
                    {e.farm_name ? ` · ${e.farm_name}` : ""}
                  </span>
                  <span className="shrink-0 tabular-nums">{whenText(e.created_at)}</span>
                </p>
                {e.status === "erro" && e.error && <p className="text-xs text-destructive">{e.error}</p>}
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Quando</Th>
                  <Th>Fazenda</Th>
                  <Th>Para</Th>
                  <Th>Modelo</Th>
                  <Th className="max-xl:hidden">Assunto</Th>
                  <Th>Situação</Th>
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((e) => (
                  <Tr key={e.id}>
                    <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{whenText(e.created_at)}</Td>
                    <Td className="max-w-[12rem]">{e.farm_id && e.farm_name ? <FarmLink id={e.farm_id} name={e.farm_name} /> : <span className="text-muted-foreground">—</span>}</Td>
                    <Td className="max-w-[14rem] truncate">{e.to ?? "—"}</Td>
                    <Td className="whitespace-nowrap">{emailKindLabel(e.kind)}</Td>
                    <Td className="max-w-[24rem] truncate text-muted-foreground max-xl:hidden" title={e.subject ?? undefined}>
                      {e.subject ?? "—"}
                    </Td>
                    <Td>
                      <span className="flex items-center gap-1.5">
                        <EmailStatusChip status={e.status} error={e.error} />
                        {e.status === "erro" && e.error && <span className="max-w-[14rem] truncate text-xs text-destructive" title={e.error}>{e.error}</span>}
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="e-mails" />
        </QueryState>
      </Panel>
      <p className="text-xs text-muted-foreground">“Simulado” é e-mail que o servidor registrou sem mandar, porque não tem a chave do Resend. “Não saiu” é erro do provedor: o texto do erro aparece ao lado.</p>

      <SendTestEmailDialog open={testing} onOpenChange={setTesting} defaultTo={user?.email ?? ""} onSent={() => void invalidate("emails")} />
    </div>
  );
};

export default AdminEmails;
