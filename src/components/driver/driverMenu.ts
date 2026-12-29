/** as ações do link do motorista que aparecem no "Mais ações" de cada carga da Expedição */
import { Link2, Map, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import type { MenuItem } from "@/components/app/MoreMenu";
import type { Contract, Driver, Load } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { contractName, ensureLoadToken } from "@/lib/logisticsStore";
import { driverLink, phoneDigits, whatsappLink } from "./links";

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // sem permissão de área de transferência (http, navegador antigo): mostra para copiar à mão
    window.prompt("Copie o link do motorista:", text);
    return false;
  }
}

export function copyDriverLink(load: Load) {
  const link = driverLink(ensureLoadToken(load));
  void copyText(link).then((ok) => {
    if (ok) toast.success("Link copiado", { description: `Mande para o motorista: ${link}` });
  });
}

export function openWhatsApp(load: Load, drivers: Driver[], contracts: Contract[]) {
  const driver = drivers.find((d) => d.id === load.driverId);
  const url = whatsappLink(driver, load, ensureLoadToken(load), contractName(contracts, load.contractId), siloName(load.siloId));
  window.open(url, "_blank", "noopener,noreferrer");
}

interface Options {
  load: Load;
  drivers: Driver[];
  contracts: Contract[];
  onShowRoute?: (load: Load) => void;
  /** inclui "Ligar para o motorista" */
  withCall?: boolean;
}

/** itens do menu, prontos para o MoreMenu (sem separador no início) */
export function driverMenuItems({ load, drivers, contracts, onShowRoute, withCall }: Options): (MenuItem | "sep")[] {
  const closed = load.status === "entregue" || load.status === "cancelada";
  const driver = drivers.find((d) => d.id === load.driverId);
  const items: (MenuItem | "sep")[] = [
    { label: "Copiar link do motorista", icon: Link2, onSelect: () => copyDriverLink(load), disabled: closed },
    { label: "Mandar link por WhatsApp", icon: MessageCircle, onSelect: () => openWhatsApp(load, drivers, contracts), disabled: closed },
  ];
  if (withCall && driver) items.push({ label: `Ligar para ${driver.name.split(" ")[0]}`, icon: Phone, href: `tel:${phoneDigits(driver.phone)}` });
  if (onShowRoute) items.push({ label: "Ver rota", icon: Map, onSelect: () => onShowRoute(load) });
  return items;
}
