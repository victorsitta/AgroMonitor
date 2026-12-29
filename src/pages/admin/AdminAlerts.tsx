/** Avisos: os avisos de silo abertos em todas as fazendas (os que já foram mandados por e-mail) */
import { useMemo, useState } from "react";
import { Bell, CheckCircle2, Mail, Thermometer, Warehouse } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { alertText, FarmLink, fmtInt, LevelChip, plural, QueryState, RefreshButton, sinceText, useAdminQuery, useInvalidateAdmin, useViewAsClient, whenText } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { BarSpacer, FilterBar, LEVEL_COLOR, Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { adminAlerts, type AdminAlertRow, type AlertLevel } from "@/lib/backend/admin";
import { usePageTitle } from "@/lib/usePageTitle";

type Filter = "todos" | AlertLevel;
const NONE: AdminAlertRow[] = [];

const AdminAlerts = () => {
  usePageTitle("Central · Avisos");
  const alerts = useAdminQuery(["alerts"], adminAlerts);
  const invalidate = useInvalidateAdmin();
  const viewAsClient = useViewAsClient();
  const [filter, setFilter] = useState<Filter>("todos");

  const all = alerts.data ?? NONE;
  const filtered = useMemo(() => all.filter((a) => filter === "todos" || a.level === filter).sort((a, b) => new Date(b.notified_at).getTime() - new Date(a.notified_at).getTime()), [all, filter]);
  const pager = usePager(filtered, 20, filter);
  const critical = all.filter((a) => a.level === "critico").length;
  const farms = new Set(all.map((a) => a.farm_id)).size;

  return (
    <div className="space-y-3">
      <PageHeader
        title="Avisos"
        description={alerts.data ? `${plural(all.length, "aviso aberto", "avisos abertos")} em ${plural(farms, "fazenda", "fazendas")} · ${plural(critical, "crítico", "críticos")}` : "Silos esquentando em todas as fazendas."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setFilter("critico")} disabled={critical === 0}>
              <Thermometer /> Ver os críticos
            </Button>
            <RefreshButton onClick={() => void invalidate("alerts")} loading={alerts.fetching} />
            <MoreMenu
              items={[
                { label: "Ver as fazendas", icon: Warehouse, to: "/admin/fazendas" },
                { label: "Ver os e-mails", icon: Mail, to: "/admin/emails" },
              ]}
            />
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={Bell} label="Avisos abertos" value={alerts.data ? fmtInt(all.length) : "…"} hint="já mandados por e-mail" />
        <Stat icon={Thermometer} label="Críticos" value={alerts.data ? fmtInt(critical) : "…"} hint={critical ? "grão em risco" : "nenhum"} color={critical ? LEVEL_COLOR.critico : undefined} />
        <Stat icon={Warehouse} label="Fazendas com aviso" value={alerts.data ? fmtInt(farms) : "…"} hint={farms ? "vale ligar" : "tudo em ordem"} color={farms ? LEVEL_COLOR.atencao : undefined} />
      </div>

      <FilterBar>
        <Segmented<Filter>
          label="Nível"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: "Todos" },
            { value: "atencao", label: "Atenção" },
            { value: "critico", label: "Crítico" },
          ]}
        />
        <BarSpacer />
        <span className="px-1 text-xs text-muted-foreground tabular-nums">{plural(filtered.length, "aviso", "avisos")}</span>
      </FilterBar>

      <Panel icon={Bell} title="Avisos abertos, do mais novo ao mais antigo" bodyClassName="">
        <QueryState loading={alerts.loading} error={alerts.error} onRetry={() => void alerts.refresh()} empty={filtered.length === 0} emptyIcon={CheckCircle2} emptyTitle={all.length ? "Nenhum aviso desse nível" : "Nenhum silo esquentando"} emptyText={all.length ? "Mude o filtro." : "Quando um silo passar do limite e o e-mail sair, o aviso aparece aqui até o silo voltar ao normal."} rows={5}>
          <ul className="divide-y divide-primary/25 md:hidden">
            {pager.slice.map((a) => (
              <li key={`${a.farm_id}/${a.key}`} className="space-y-1 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{alertText(a.key)}</span>
                  <LevelChip level={a.level} />
                </div>
                <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <FarmLink id={a.farm_id} name={a.farm_name} className="text-xs" />
                  <span className="whitespace-nowrap">avisado {sinceText(a.notified_at)}</span>
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Fazenda</Th>
                  <Th>Silo e ponto</Th>
                  <Th>Nível</Th>
                  <Th right>Avisado em</Th>
                  <Th right>Há quanto tempo</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((a) => (
                  <Tr key={`${a.farm_id}/${a.key}`}>
                    <Td>
                      <FarmLink id={a.farm_id} name={a.farm_name} />
                    </Td>
                    <Td className="font-medium">{alertText(a.key)}</Td>
                    <Td>
                      <LevelChip level={a.level} />
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {whenText(a.notified_at)}
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {sinceText(a.notified_at)}
                    </Td>
                    <Td right>
                      <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void viewAsClient(a.farm_id, a.farm_name)}>
                        Ver como cliente
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="avisos" />
        </QueryState>
      </Panel>
      <p className="text-xs text-muted-foreground">O aviso fica aberto enquanto o silo continua acima do limite. Sem aviso não quer dizer seguro: a central precisa estar em contato para medir.</p>
    </div>
  );
};

export default AdminAlerts;
