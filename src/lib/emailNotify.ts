/**
 * E-mails automáticos em modo exemplo: um aviso novo de silo vira um "aviso-alerta"; na hora
 * configurada sai o "resumo-diario". As chaves já avisadas ficam no navegador (como notify.ts faz)
 * para não mandar duas vezes. Com o banco ligado, quem faz isso é o relógio no servidor
 * (função `notify` + pg_cron), então aqui nada roda.
 */
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { LEVEL_LABEL, type Situation } from "@/lib/siloRules";
import { useAlerts, type AlertItem } from "./alerts";
import { appUrl, sendEmail, type SummaryData, type SummaryLoad, type SummarySilo } from "./backend/email";
import { isBackendConfigured } from "./backend/status";
import { fmtDayLong, fmtTime, todayKey } from "./dates";
import { contractName, driverName, loadTons, STATUS_LABEL as LOAD_STATUS_LABEL, useLogistics } from "./logisticsStore";
import { emailRecipients, useEmailSettings, useSettings, type EmailSettings } from "./settingsStore";
import { useSiloItems, type SiloItem } from "./siloStore";

const SEEN_KEY = "agromonitor_emailed_alerts";
const DAILY_KEY = "agromonitor_daily_email";
/** de quanto em quanto tempo olhar o relógio para o resumo diário */
const TICK_MS = 5 * 60_000;

const readSeen = (): string[] | undefined => {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as string[]) : undefined;
  } catch {
    return undefined;
  }
};
const writeSeen = (keys: string[]) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(keys));
  } catch {
    // sem espaço: na próxima checagem avisa de novo, o mal menor
  }
};
const readDaily = () => {
  try {
    return localStorage.getItem(DAILY_KEY) ?? undefined;
  } catch {
    return undefined;
  }
};
const writeDaily = (day: string) => {
  try {
    localStorage.setItem(DAILY_KEY, day);
  } catch {
    // segue só na memória
  }
};

const SITUATION_MAP: Record<Situation, SummarySilo["situation"]> = { normal: "normal", atencao: "atencao", critico: "critico", vazio: "vazio", "sem-medicao": "sem-medicao" };

/** o aviso do app no formato do e-mail */
export function alertEmailData(a: AlertItem, farmName: string, base = appUrl()) {
  return {
    farmName,
    appUrl: base,
    siloId: a.item.silo.id,
    siloName: a.item.silo.name,
    grain: a.item.silo.grain,
    level: a.level,
    title: a.title,
    detail: a.detail,
    steps: a.steps,
    at: `hoje às ${fmtTime(Date.now())}`,
  };
}

/** o resumo do dia a partir do que as telas já sabem */
export function summaryEmailData(items: SiloItem[], alerts: AlertItem[], logistics: ReturnType<typeof useLogistics>, farmName: string, base = appUrl(), today = todayKey()): SummaryData {
  const open = alerts.filter((a) => a.status !== "resolvido" && a.active);
  const silos: SummarySilo[] = items.map((i) => ({
    name: i.silo.name,
    grain: i.silo.grain,
    maxTemp: i.evaluation.hottest ? Math.round(i.evaluation.hottest.value * 10) / 10 : null,
    situation: SITUATION_MAP[i.situation],
    openAlerts: open.filter((a) => a.item.silo.id === i.silo.id).length,
  }));
  const loads: SummaryLoad[] = logistics.loads
    .filter((l) => l.day === today && l.status !== "cancelada")
    .map((l) => ({ driver: driverName(logistics.drivers, l.driverId), buyer: contractName(logistics.contracts, l.contractId), tons: loadTons(l), status: LOAD_STATUS_LABEL[l.status] }));
  const todo = open
    .slice(0, 5)
    .map((a) => `${a.item.silo.name}: ${(a.steps[0] ?? `${a.title} (${LEVEL_LABEL[a.level].toLowerCase()})`).replace(/^./, (c) => c.toLowerCase())}`);
  const pending = loads.filter((l) => l.status !== LOAD_STATUS_LABEL.entregue).length;
  if (pending) todo.push(`${pending} ${pending === 1 ? "carga" : "cargas"} de hoje ainda sem ticket: confira na balança`);
  return { farmName, appUrl: base, date: fmtDayLong(today), silos, loads, todo };
}

/** passou da hora do resumo e ele ainda não saiu hoje? */
export function dailyDue(settings: EmailSettings, lastSentDay: string | undefined, at = new Date()) {
  if (!settings.dailySummary) return false;
  if (lastSentDay === todayKey()) return false;
  return at.getHours() >= settings.dailyHour;
}

/**
 * Liga os e-mails automáticos em modo exemplo. Uma linha no AppShell: `useEmailNotifications(now)`.
 */
export function useEmailNotifications(now: number) {
  const alerts = useAlerts(now);
  const items = useSiloItems(now);
  const logistics = useLogistics();
  const emails = useEmailSettings();
  const { farm } = useSettings();
  const { user } = useAuth();
  const live = isBackendConfigured();
  const to = emailRecipients(emails, user?.email);

  // avisos novos
  useEffect(() => {
    if (live || !emails.alerts || to.length === 0) return;
    const open = alerts.filter((a) => a.status === "aberto").map((a) => a.key);
    const seen = readSeen();
    if (seen === undefined) {
      // primeira vez: só anota o que já estava aberto, sem disparar tudo de uma vez
      writeSeen(open);
      return;
    }
    const fresh = alerts.filter((a) => a.status === "aberto" && !seen.includes(a.key));
    fresh.forEach((a) => void sendEmail({ to, template: "aviso-alerta", data: alertEmailData(a, farm.name) }));
    writeSeen(open);
    // `to` muda de identidade a cada render; o conteúdo é o que importa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts, live, emails.alerts, to.join(","), farm.name]);

  // resumo diário: olha o relógio agora e de 5 em 5 minutos
  useEffect(() => {
    if (live || !emails.dailySummary || to.length === 0) return;
    const check = () => {
      if (!dailyDue(emails, readDaily())) return;
      writeDaily(todayKey());
      void sendEmail({ to, template: "resumo-diario", data: summaryEmailData(items, alerts, logistics, farm.name) });
    };
    check();
    const id = window.setInterval(check, TICK_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, emails.dailySummary, emails.dailyHour, to.join(","), farm.name, items, alerts, logistics]);
}
