/**
 * Configurações em abas: fazenda, avisos, limites, conexão e conta.
 * A aba fica na URL (?aba=) para o link de outras telas cair no lugar certo.
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/app/PageHeader";
import AccountTab from "@/components/settings/AccountTab";
import ConnectionTab from "@/components/settings/ConnectionTab";
import ContactsTab from "@/components/settings/ContactsTab";
import FarmTab from "@/components/settings/FarmTab";
import LimitsTab from "@/components/settings/LimitsTab";
import { FilterBar, Segmented } from "@/components/silo/ui";
import { useSiloItems } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";

type Tab = "fazenda" | "avisos" | "limites" | "conexao" | "conta";
const TABS: { value: Tab; label: string }[] = [
  { value: "fazenda", label: "Fazenda e silos" },
  { value: "avisos", label: "Avisos e contatos" },
  { value: "limites", label: "Limites por grão" },
  { value: "conexao", label: "Conexão da central" },
  { value: "conta", label: "Conta" },
];
const isTab = (v: string | null): v is Tab => TABS.some((t) => t.value === v);

const SettingsPage = () => {
  usePageTitle("Configurações");
  const [now] = useState(() => Date.now());
  const items = useSiloItems(now);
  const [params, setParams] = useSearchParams();
  const raw = params.get("aba");
  const tab: Tab = isTab(raw) ? raw : "fazenda";
  const setTab = (t: Tab) => setParams(t === "fazenda" ? {} : { aba: t }, { replace: true });

  return (
    <div className="space-y-3">
      <PageHeader title="Configurações" description="fazenda, quem é avisado, limites por grão e a central" />
      <FilterBar>
        <Segmented<Tab> label="Seção" value={tab} onChange={setTab} options={TABS} />
      </FilterBar>
      {tab === "fazenda" && <FarmTab />}
      {tab === "avisos" && <ContactsTab />}
      {tab === "limites" && <LimitsTab />}
      {tab === "conexao" && <ConnectionTab items={items} />}
      {tab === "conta" && <AccountTab />}
      <p className="text-xs text-muted-foreground">Configurações de exemplo, guardadas só neste navegador.</p>
    </div>
  );
};

export default SettingsPage;
