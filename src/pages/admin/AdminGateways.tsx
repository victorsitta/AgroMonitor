/** Centrais: todas as centrais de todas as fazendas, quem está em contato e quem está muda */
import { useMemo, useState } from "react";
import { Radio, RadioTower, Search, Warehouse } from "lucide-react";
import MoreMenu from "@/components/app/MoreMenu";
import PageHeader from "@/components/app/PageHeader";
import Pager, { usePager } from "@/components/app/Pager";
import Stat from "@/components/app/Stat";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { FarmLink, fmtInt, OnlineChip, plural, QueryState, RefreshButton, sinceText, useAdminQuery, useInvalidateAdmin, useViewAsClient } from "@/components/admin/shared";
import Panel from "@/components/silo/Panel";
import { BarSpacer, FilterBar, LEVEL_COLOR, Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { batteryLabel, signalLabel } from "@/data/equipment";
import { adminGateways, type AdminGatewayRow } from "@/lib/backend/admin";
import { usePageTitle } from "@/lib/usePageTitle";

type Filter = "todas" | "contato" | "mudas";
const NONE: AdminGatewayRow[] = [];

const AdminGateways = () => {
  usePageTitle("Central · Centrais");
  const gws = useAdminQuery(["gateways"], adminGateways);
  const invalidate = useInvalidateAdmin();
  const viewAsClient = useViewAsClient();
  const [filter, setFilter] = useState<Filter>("todas");
  const [query, setQuery] = useState("");

  const all = gws.data ?? NONE;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((g) => (filter === "contato" ? g.online : filter === "mudas" ? !g.online : true))
      .filter((g) => !q || `${g.name} ${g.farm_name} ${g.firmware ?? ""}`.toLowerCase().includes(q))
      // quem falou por último em cima; quem nunca falou no fim
      .sort((a, b) => (b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0) - (a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0));
  }, [all, filter, query]);
  const pager = usePager(filtered, 20, `${filter}|${query}`);
  const online = all.filter((g) => g.online).length;
  const mute = all.length - online;
  const readings = all.reduce((s, g) => s + g.readings_24h, 0);

  return (
    <div className="space-y-3">
      <PageHeader
        title="Centrais"
        description={gws.data ? `${plural(online, "em contato", "em contato")} · ${plural(mute, "muda", "mudas")} · ${fmtInt(readings)} leituras em 24 h` : "As centrais de todas as fazendas."}
        actions={
          <>
            <Button size="sm" className="h-8" onClick={() => setFilter("mudas")} disabled={mute === 0}>
              <RadioTower /> Ver as mudas
            </Button>
            <RefreshButton onClick={() => void invalidate("gateways")} loading={gws.fetching} />
            <MoreMenu items={[{ label: "Ver as fazendas", icon: Warehouse, to: "/admin/fazendas" }]} />
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={Radio} label="Em contato" value={gws.data ? fmtInt(online) : "…"} unit={gws.data ? `de ${fmtInt(all.length)}` : undefined} hint="falaram há menos de 2 h" />
        <Stat icon={RadioTower} label="Mudas" value={gws.data ? fmtInt(mute) : "…"} hint={mute ? "ligar para o cliente" : "nenhuma"} color={mute ? LEVEL_COLOR.atencao : undefined} />
        <Stat icon={Radio} label="Leituras em 24 h" value={gws.data ? fmtInt(readings) : "…"} hint="de todas as centrais" />
      </div>

      <FilterBar>
        <label className="relative flex h-8 w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Buscar central" placeholder="Central, fazenda ou versão…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 pl-8 text-xs" />
        </label>
        <Segmented<Filter>
          label="Mostrar"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todas", label: "Todas" },
            { value: "contato", label: "Em contato" },
            { value: "mudas", label: "Mudas" },
          ]}
        />
        <BarSpacer />
        <span className="px-1 text-xs text-muted-foreground tabular-nums">{plural(filtered.length, "central", "centrais")}</span>
      </FilterBar>

      <Panel icon={Radio} title="Centrais por última vez que falaram" bodyClassName="">
        <QueryState loading={gws.loading} error={gws.error} onRetry={() => void gws.refresh()} empty={filtered.length === 0} emptyIcon={Radio} emptyTitle={all.length ? "Nenhuma central com esse filtro" : "Nenhuma central ainda"} emptyText={all.length ? "Mude o filtro ou a busca." : "Uma central aparece aqui ao mandar a primeira leitura."} rows={6}>
          <ul className="divide-y divide-primary/25 xl:hidden">
            {pager.slice.map((g) => (
              <li key={g.id} className="space-y-1 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{g.name}</span>
                  <OnlineChip online={g.online} lastSeen={g.last_seen_at} />
                </div>
                <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <FarmLink id={g.farm_id} name={g.farm_name} className="text-xs" />
                  <span className="whitespace-nowrap">{sinceText(g.last_seen_at)}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {g.battery === null ? "bateria —" : `bateria ${fmtInt(g.battery)} %`} · {g.signal === null ? "sinal —" : `sinal ${signalLabel(g.signal).toLowerCase()}`} · {fmtInt(g.readings_24h)} leituras/24 h
                </p>
                <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void viewAsClient(g.farm_id, g.farm_name)}>
                  Ver como cliente
                </Button>
              </li>
            ))}
          </ul>
          <div className="hidden xl:block">
            <DataTable dense>
              <THead>
                <tr>
                  <Th>Central</Th>
                  <Th>Fazenda</Th>
                  <Th>Situação</Th>
                  <Th right>Última vez</Th>
                  <Th right>Bateria</Th>
                  <Th right>Sinal</Th>
                  <Th right className="max-2xl:hidden">
                    Versão
                  </Th>
                  <Th right>Leituras 24 h</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {pager.slice.map((g) => (
                  <Tr key={g.id}>
                    <Td className="font-medium">{g.name}</Td>
                    <Td>
                      <FarmLink id={g.farm_id} name={g.farm_name} />
                    </Td>
                    <Td>
                      <OnlineChip online={g.online} lastSeen={g.last_seen_at} />
                    </Td>
                    <Td num className="whitespace-nowrap text-muted-foreground">
                      {sinceText(g.last_seen_at)}
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {g.battery === null ? "—" : `${fmtInt(g.battery)} % · ${batteryLabel(g.battery)}`}
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {g.signal === null ? "—" : `${g.signal} dBm · ${signalLabel(g.signal)}`}
                    </Td>
                    <Td num className="text-muted-foreground max-2xl:hidden">
                      {g.firmware ?? "—"}
                    </Td>
                    <Td num>{fmtInt(g.readings_24h)}</Td>
                    <Td right>
                      <Button size="sm" variant="outline" className={`h-7 text-xs ${SOFT_HOVER}`} onClick={() => void viewAsClient(g.farm_id, g.farm_name)}>
                        Ver como cliente
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="centrais" />
        </QueryState>
      </Panel>
      <p className="text-xs text-muted-foreground">“Em contato” é a central que mandou leitura há menos de 2 h. Uma central muda pode ser energia, internet ou o aparelho desligado: vale ligar para o cliente.</p>
    </div>
  );
};

export default AdminGateways;
