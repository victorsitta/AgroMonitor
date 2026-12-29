/**
 * Configurações em abas: fazenda, avisos, e-mails, limites, conexão, equipe e conta.
 * A aba fica na URL (?aba=) para o link de outras telas cair no lugar certo.
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bell, Mail, Radio, Thermometer, UserRound, Users, Warehouse, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/app/PageHeader";
import AccountTab from "@/components/settings/AccountTab";
import ConnectionTab from "@/components/settings/ConnectionTab";
import ContactsTab from "@/components/settings/ContactsTab";
import EmailsTab from "@/components/settings/EmailsTab";
import FarmTab from "@/components/settings/FarmTab";
import LimitsTab from "@/components/settings/LimitsTab";
import TeamTab from "@/components/settings/TeamTab";
import { FilterBar, Segmented } from "@/components/silo/ui";
import { useBackendStatus } from "@/lib/backend/status";
import { useSiloItems } from "@/lib/siloStore";
import { usePageTitle } from "@/lib/usePageTitle";

type Tab = "fazenda" | "avisos" | "emails" | "limites" | "conexao" | "equipe" | "conta";
const TABS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: "fazenda", label: "Fazenda e silos", icon: Warehouse },
  { value: "avisos", label: "Avisos e contatos", icon: Bell },
  { value: "emails", label: "E-mails", icon: Mail },
  { value: "limites", label: "Limites por grão", icon: Thermometer },
  { value: "conexao", label: "Conexão da central", icon: Radio },
  { value: "equipe", label: "Equipe", icon: Users },
  { value: "conta", label: "Conta", icon: UserRound },
];
const isTab = (v: string | null): v is Tab => TABS.some((t) => t.value === v);

const SettingsPage = () => {
  usePageTitle("Configurações");
  const [now] = useState(() => Date.now());
  const items = useSiloItems(now);
  const backend = useBackendStatus();
  const [params, setParams] = useSearchParams();
  const raw = params.get("aba");
  const tab: Tab = isTab(raw) ? raw : "fazenda";
  const setTab = (t: Tab) => setParams(t === "fazenda" ? {} : { aba: t }, { replace: true });

  return (
    <div className="space-y-3">
      <PageHeader title="Configurações" description="A fazenda e os silos, quem é avisado, os limites por grão, a central e a equipe." />
      <FilterBar>
        <Segmented<Tab>
          label="Seção"
          value={tab}
          onChange={setTab}
          options={TABS.map((t) => ({
            value: t.value,
            label: (
              <>
                <t.icon className="hidden h-3.5 w-3.5 shrink-0 xl:block" aria-hidden /> {t.label}
              </>
            ),
          }))}
        />
      </FilterBar>
      {tab === "fazenda" && <FarmTab />}
      {tab === "avisos" && <ContactsTab />}
      {tab === "emails" && <EmailsTab />}
      {tab === "limites" && <LimitsTab />}
      {tab === "conexao" && <ConnectionTab items={items} />}
      {tab === "equipe" && <TeamTab />}
      {tab === "conta" && <AccountTab />}
      <p className="text-xs text-muted-foreground">
        {backend.mode === "ao-vivo" && backend.farmName
          ? `Guardado no banco da fazenda ${backend.farmName}: o que você muda aqui vale para toda a equipe.`
          : "Configurações de exemplo, guardadas só neste navegador."}
      </p>
    </div>
  );
};

export default SettingsPage;
