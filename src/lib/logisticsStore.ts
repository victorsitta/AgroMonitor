/** expedição: motoristas, contratos e cargas. Carga entregue vira saída de estoque. */
import { netTons, seedLogistics, type Contract, type Driver, type Load, type LoadStatus, type Logistics, type Ticket } from "@/data/farm";
import { findSilo, siloName } from "@/data/siloData";
import { daysBetween, fmtDay, todayKey } from "./dates";
import { blockingEvent, calendarStore } from "./calendarStore";
import { isBackendConfigured } from "./backend/status";
import { log } from "./journal";
import { addMovement, stockStore } from "./stockStore";
import { createStore, uid } from "./store";

export const logisticsStore = createStore<Logistics>("logistics", seedLogistics);

export const useLogistics = logisticsStore.use;

export const STATUS_LABEL: Record<LoadStatus, string> = {
  planejada: "Planejada",
  aguardando: "Aguardando",
  carregando: "Carregando",
  saiu: "Em viagem",
  entregue: "Entregue",
  cancelada: "Cancelada",
};

export const STATUS_ORDER: LoadStatus[] = ["planejada", "aguardando", "carregando", "saiu", "entregue"];

export const PERIOD_LABEL = { manha: "Manhã", tarde: "Tarde" } as const;

export const loadTons = (l: Load) => (l.ticket ? netTons(l.ticket) : l.plannedT);

export const isOpen = (l: Load) => l.status !== "entregue" && l.status !== "cancelada";

const fmtT = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** letras e números fáceis de ditar por telefone: sem 0/O/1/I */
const TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newToken(length = 10) {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  let out = "";
  for (let i = 0; i < length; i++) out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
  return out;
}

/** o código do link do motorista; cargas salvas antes de existir o link ganham um na hora */
export function ensureLoadToken(load: Load): string {
  if (load.token) return load.token;
  const token = newToken();
  updateLoad(load.id, { token });
  return token;
}

/** com o banco ligado, o link do motorista (`load_links`) acompanha a carga; sem banco, nada a fazer */
function publishLink(load: Load) {
  if (!isBackendConfigured()) return;
  void import("./backend/driver").then((m) => m.publishLoadLink(load)).catch(() => undefined);
}

export function addLoad(load: Omit<Load, "id" | "status" | "updatedAt" | "token"> & { status?: LoadStatus; token?: string }) {
  const last = logisticsStore.get().loads.reduce((max, l) => Math.max(max, Number(l.id.slice(2)) || 0), 1000);
  const next: Load = { ...load, id: `C-${last + 1}`, status: load.status ?? "planejada", token: load.token ?? newToken(), updatedAt: Date.now() };
  logisticsStore.set((s) => ({ ...s, loads: [...s.loads, next] }));
  const contract = logisticsStore.get().contracts.find((c) => c.id === load.contractId);
  log({ siloId: load.siloId, kind: "carga", text: `Carga ${next.id} planejada: ${fmtT(load.plannedT)} t para ${contract?.buyer ?? "destino"}` });
  publishLink(next);
  return next;
}

export function updateLoad(id: string, patch: Partial<Load>) {
  logisticsStore.set((s) => ({ ...s, loads: s.loads.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: Date.now() } : l)) }));
  const next = logisticsStore.get().loads.find((l) => l.id === id);
  if (next) publishLink(next);
}

/** muda a situação; "entregue" baixa o estoque com o peso do ticket (ou o planejado) */
export function setLoadStatus(id: string, status: LoadStatus, ticket?: Ticket) {
  const { loads, contracts } = logisticsStore.get();
  const load = loads.find((l) => l.id === id);
  if (!load || load.status === status) return;
  const contract = contracts.find((c) => c.id === load.contractId);
  updateLoad(id, { status, ticket: ticket ?? load.ticket });
  if (status === "entregue") {
    const t = ticket ?? load.ticket;
    const tons = t ? netTons(t) : load.plannedT;
    // a mesma carga nunca baixa o estoque duas vezes (ex.: motorista e fazenda marcando quase juntos)
    const alreadyOut = stockStore.get().movements.some((m) => m.type === "saida" && m.loadId === id);
    if (!alreadyOut) addMovement({ type: "saida", siloId: load.siloId, tons, moisture: t?.moisture, impurity: t?.impurity, ticket: t?.number, loadId: id, note: `Carga ${id} para ${contract?.buyer ?? "destino"}` });
    log({ siloId: load.siloId, kind: "carga", text: `Carga ${id} entregue: ${fmtT(tons)} t para ${contract?.buyer ?? "destino"}` });
  } else if (status === "cancelada") {
    log({ siloId: load.siloId, kind: "carga", text: `Carga ${id} cancelada` });
  } else {
    log({ siloId: load.siloId, kind: "carga", text: `Carga ${id}: ${STATUS_LABEL[status].toLowerCase()}` });
  }
}

export function saveDriver(driver: Omit<Driver, "id"> & { id?: string }) {
  logisticsStore.set((s) => {
    const id = driver.id ?? uid();
    const next = { ...driver, id };
    const exists = s.drivers.some((d) => d.id === id);
    return { ...s, drivers: exists ? s.drivers.map((d) => (d.id === id ? next : d)) : [...s.drivers, next] };
  });
}

export function saveContract(contract: Omit<Contract, "id"> & { id?: string }) {
  logisticsStore.set((s) => {
    const id = contract.id ?? uid();
    const next = { ...contract, id };
    const exists = s.contracts.some((c) => c.id === id);
    return { ...s, contracts: exists ? s.contracts.map((c) => (c.id === id ? next : c)) : [...s.contracts, next] };
  });
}

export interface ContractProgress {
  contract: Contract;
  deliveredT: number;
  /** cargas abertas (planejadas, aguardando, carregando, em viagem) */
  scheduledT: number;
  remainingT: number;
  /** o que ainda não tem carga marcada */
  unscheduledT: number;
  daysLeft: number;
  pct: number;
}

export function contractProgress(contract: Contract, loads: Load[], today = todayKey()): ContractProgress {
  const own = loads.filter((l) => l.contractId === contract.id);
  const deliveredT = own.filter((l) => l.status === "entregue").reduce((s, l) => s + loadTons(l), 0);
  const scheduledT = own.filter(isOpen).reduce((s, l) => s + l.plannedT, 0);
  const remainingT = Math.max(0, contract.totalT - deliveredT);
  return {
    contract,
    deliveredT,
    scheduledT,
    remainingT,
    unscheduledT: Math.max(0, remainingT - scheduledT),
    daysLeft: daysBetween(today, contract.deadline),
    pct: Math.min(100, (deliveredT / contract.totalT) * 100),
  };
}

export interface DriverSuggestion {
  driver: Driver;
  /** pode carregar nesse dia */
  available: boolean;
  reason: string;
  /** viagens que ainda cabem no dia */
  tripsLeft: number;
  /** toneladas que ainda consegue levar nesse dia */
  tonsPossible: number;
  loadsThatDay: Load[];
  cnhDaysLeft: number;
}

/** quem leva mais nesse dia: capacidade × viagens que cabem, tirando o que já está marcado */
export function suggestDrivers(day: string, loads: Load[], drivers: Driver[], today = todayKey()): DriverSuggestion[] {
  const WORKDAY_HOURS = 12;
  return drivers
    .map((driver): DriverSuggestion => {
      const loadsThatDay = loads.filter((l) => l.driverId === driver.id && l.day === day && isOpen(l));
      const tripsFit = Math.max(1, Math.floor(WORKDAY_HOURS / driver.cycleHours));
      const tripsLeft = Math.max(0, tripsFit - loadsThatDay.length);
      const cnhDaysLeft = daysBetween(today, driver.cnhUntil);
      const away = driver.unavailableUntil !== undefined && driver.unavailableUntil >= day;
      const cnhExpired = cnhDaysLeft < 0;
      const available = !away && !cnhExpired && tripsLeft > 0;
      const reason = cnhExpired
        ? "CNH vencida"
        : away
          ? driver.note ?? `Fora até ${fmtDay(driver.unavailableUntil!)}`
          : tripsLeft === 0
            ? `Já tem ${loadsThatDay.length} ${loadsThatDay.length > 1 ? "cargas" : "carga"} nesse dia`
            : `${driver.vehicle.type} de ${driver.vehicle.capacityT} t · ${tripsLeft} ${tripsLeft > 1 ? "viagens cabem" : "viagem cabe"} no dia`;
      return { driver, available, reason, tripsLeft, tonsPossible: available ? tripsLeft * driver.vehicle.capacityT : 0, loadsThatDay, cnhDaysLeft };
    })
    .sort((a, b) => Number(b.available) - Number(a.available) || b.tonsPossible - a.tonsPossible || b.driver.vehicle.capacityT - a.driver.vehicle.capacityT);
}

/** motivo pelo qual essa carga não deveria sair hoje, se houver */
export function loadWarning(load: Load, drivers: Driver[]) {
  const block = blockingEvent(calendarStore.get(), load.siloId, load.day);
  if (block) return `${siloName(load.siloId)} em carência de expurgo até ${fmtDay(block.untilDay ?? block.day)}: não expedir`;
  const silo = findSilo(load.siloId);
  const driver = drivers.find((d) => d.id === load.driverId);
  if (driver && load.plannedT > driver.vehicle.capacityT) return `${fmtT(load.plannedT)} t passam da capacidade do ${driver.vehicle.type} (${driver.vehicle.capacityT} t)`;
  if (driver && daysBetween(load.day, driver.cnhUntil) < 0) return `CNH de ${driver.name} vencida`;
  if (!driver && isOpen(load)) return "Sem motorista definido";
  if (silo && load.plannedT > silo.capacityT) return "Mais do que o silo comporta";
  return undefined;
}

export const driverName = (drivers: Driver[], id?: string) => drivers.find((d) => d.id === id)?.name ?? "Sem motorista";

export const contractName = (contracts: Contract[], id: string) => contracts.find((c) => c.id === id)?.buyer ?? id;
