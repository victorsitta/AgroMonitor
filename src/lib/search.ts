/**
 * Busca geral: silos, avisos, cargas, motoristas, contratos, eventos e as telas, num índice só.
 * Cada entrada sabe para onde levar; a caixa de busca (SearchCommand) só filtra e navega.
 */
import { useMemo } from "react";
import { Bell, Boxes, CalendarDays, Cpu, FileText, LayoutGrid, Settings, Truck, Users, Warehouse, Handshake, type LucideIcon } from "lucide-react";
import { useAlerts } from "./alerts";
import { useEvents, EVENT_KIND_LABEL } from "./calendarStore";
import { fmtDay } from "./dates";
import { contractName, driverName, STATUS_LABEL, useLogistics } from "./logisticsStore";
import { alertUrl } from "./notify";
import { LEVEL_LABEL, type Situation } from "./siloRules";
import { tonsAt, useSiloItems } from "./siloStore";
import { siloName } from "@/data/siloData";

export type SearchGroup = "telas" | "silos" | "avisos" | "cargas" | "motoristas" | "contratos" | "eventos";

export const GROUP_META: Record<SearchGroup, { label: string; icon: LucideIcon }> = {
  silos: { label: "Silos", icon: Warehouse },
  avisos: { label: "Avisos", icon: Bell },
  cargas: { label: "Cargas", icon: Truck },
  motoristas: { label: "Motoristas", icon: Users },
  contratos: { label: "Contratos", icon: Handshake },
  eventos: { label: "Agenda", icon: CalendarDays },
  telas: { label: "Telas", icon: LayoutGrid },
};

export const GROUP_ORDER: SearchGroup[] = ["silos", "avisos", "cargas", "motoristas", "contratos", "eventos", "telas"];

export interface SearchEntry {
  id: string;
  group: SearchGroup;
  title: string;
  subtitle?: string;
  to: string;
  /** texto sem acento e em minúsculas que a busca compara */
  value: string;
  icon?: LucideIcon;
}

/** "Expedição" → "expedicao": a busca não liga para acento nem maiúscula */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const SITUATION_WORD: Record<Situation, string> = { normal: "Normal", atencao: "Atenção", critico: "Crítico", vazio: "Vazio", "sem-medicao": "Sem medição" };

const PAGES: { title: string; to: string; icon: LucideIcon; keywords: string }[] = [
  { title: "Início", to: "/dashboard", icon: LayoutGrid, keywords: "home painel resumo" },
  { title: "Alertas", to: "/dashboard/alerts", icon: Bell, keywords: "avisos problemas" },
  { title: "Estoque", to: "/dashboard/stock", icon: Boxes, keywords: "toneladas lotes movimentos quebra" },
  { title: "Expedição", to: "/dashboard/shipping", icon: Truck, keywords: "cargas caminhão motoristas contratos" },
  { title: "Rota das cargas", to: "/dashboard/shipping?ver=rota", icon: Truck, keywords: "mapa motorista onde está caminhão posição entrega" },
  { title: "Calendário", to: "/dashboard/calendar", icon: CalendarDays, keywords: "agenda vistoria expurgo manutenção" },
  { title: "Relatórios", to: "/dashboard/reports", icon: FileText, keywords: "pdf csv imprimir" },
  { title: "Equipamentos", to: "/dashboard/equipment", icon: Cpu, keywords: "sensores central módulos bateria sinal" },
  { title: "Configurações", to: "/dashboard/settings", icon: Settings, keywords: "ajustes fazenda" },
  { title: "Configurações › Fazenda e silos", to: "/dashboard/settings?aba=fazenda", icon: Settings, keywords: "cadastrar silo editar" },
  { title: "Configurações › Avisos e contatos", to: "/dashboard/settings?aba=avisos", icon: Settings, keywords: "whatsapp telefone quem é avisado" },
  { title: "Configurações › Limites por grão", to: "/dashboard/settings?aba=limites", icon: Settings, keywords: "temperatura atenção crítico" },
  { title: "Configurações › Conexão", to: "/dashboard/settings?aba=conexao", icon: Settings, keywords: "banco central internet supabase" },
  { title: "Configurações › Conta", to: "/dashboard/settings?aba=conta", icon: Settings, keywords: "senha e-mail sair" },
];

const entry = (e: Omit<SearchEntry, "value"> & { keywords?: string }): SearchEntry => ({
  ...e,
  value: fold([e.title, e.subtitle ?? "", e.keywords ?? "", GROUP_META[e.group].label].join(" ")),
});

/** todas as coisas que dá para achar, prontas para a caixa de busca */
export function useSearchIndex(now: number): SearchEntry[] {
  const items = useSiloItems(now);
  const alerts = useAlerts(now);
  const { drivers, contracts, loads } = useLogistics();
  const events = useEvents();
  return useMemo(() => {
    const silos = items.map(({ silo, settings, situation }) =>
      entry({
        id: `silo:${silo.id}`,
        group: "silos",
        title: silo.name,
        subtitle: `${silo.grain} · ${SITUATION_WORD[situation]} · ${tonsAt(silo, settings).toLocaleString("pt-BR")} t`,
        to: `/dashboard/silos/${silo.id}`,
        keywords: "silo",
      }),
    );
    const avisos = alerts
      .filter((a) => a.status !== "resolvido")
      .map((a) =>
        entry({
          id: `aviso:${a.key}`,
          group: "avisos",
          title: a.title,
          subtitle: `${a.item.silo.name} · ${LEVEL_LABEL[a.level]}${a.status !== "aberto" ? ` · ${a.status === "visto" ? "visto" : "alguém cuidando"}` : ""}`,
          to: alertUrl(a),
          keywords: "aviso alerta",
        }),
      );
    const cargas = loads
      .filter((l) => l.status !== "cancelada")
      .map((l) =>
        entry({
          id: `carga:${l.id}`,
          group: "cargas",
          title: `Carga ${l.id} · ${fmtDay(l.day)}`,
          subtitle: `${siloName(l.siloId)} → ${contractName(contracts, l.contractId)} · ${driverName(drivers, l.driverId)} · ${STATUS_LABEL[l.status]}`,
          to: `/dashboard/shipping?carga=${encodeURIComponent(l.id)}`,
          keywords: `carga caminhão ${l.plannedT} t`,
        }),
      );
    const motoristas = drivers.map((d) =>
      entry({
        id: `motorista:${d.id}`,
        group: "motoristas",
        title: d.name,
        subtitle: `${d.vehicle.type} ${d.vehicle.plate} · ${d.phone}`,
        to: "/dashboard/shipping",
        keywords: "motorista caminhoneiro placa",
      }),
    );
    const contratos = contracts.map((c) =>
      entry({
        id: `contrato:${c.id}`,
        group: "contratos",
        title: c.buyer,
        subtitle: `${c.grain} · ${c.totalT.toLocaleString("pt-BR")} t · ${c.city} · até ${fmtDay(c.deadline)}`,
        to: "/dashboard/shipping",
        keywords: "contrato comprador venda",
      }),
    );
    const eventos = events.map((e) =>
      entry({
        id: `evento:${e.id}`,
        group: "eventos",
        title: e.title,
        subtitle: `${EVENT_KIND_LABEL[e.kind]} · ${fmtDay(e.day)}${e.time ? ` ${e.time}` : ""} · ${e.siloId ? siloName(e.siloId) : "Fazenda toda"}${e.done ? " · feito" : ""}`,
        to: `/dashboard/calendar?dia=${e.day}`,
        keywords: "evento agenda calendário",
      }),
    );
    const telas = PAGES.map((p) => entry({ id: `tela:${p.to}`, group: "telas", title: p.title, to: p.to, icon: p.icon, keywords: p.keywords }));
    return [...silos, ...avisos, ...cargas, ...motoristas, ...contratos, ...eventos, ...telas];
  }, [items, alerts, drivers, contracts, loads, events]);
}
