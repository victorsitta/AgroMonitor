/**
 * Gera `supabase/05_estado_de_exemplo.sql` a partir dos seeds REAIS do código (src/data/farm.ts e
 * src/lib/*Store.ts): é o mesmo conteúdo que o modo exemplo mostra no navegador, só que nascendo no
 * banco, em `farm_state`, mais os links/etapas/posições do motorista e alguns e-mails de exemplo.
 *
 *   npm run db:seed-estado          (= npx vite-node scripts/export-seed.ts)
 *
 * Datas: os seeds contam a partir de "hoje". Aqui cada dia ("2026-12-29") vira o marcador
 * "__DIA+3__" e cada instante em ms vira "__MS-93600000__"; a função SQL `seed_relative` troca os
 * marcadores por datas relativas a now() na hora de rodar. Dias passados guardam a hora do relógio
 * ("__HD-3+72000__" = três dias atrás às 20:00), para uma aeração da noite continuar sendo à noite. Por isso o arquivo não envelhece: rode
 * de novo no banco quando quiser "rejuvenescer" a demonstração. Só os textos ficam fixos.
 *
 * Importante: os stores só podem ser importados DEPOIS de `setStoresLive(false)`, senão (com o
 * .env.local apontando para o banco) eles nasceriam vazios e o arquivo sairia sem dados.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setStoresLive } from "@/lib/store";
import { daysBetween, todayKey } from "@/lib/dates";
import { renderEmail, type EmailDataMap, type EmailTemplate } from "../supabase/functions/_shared/emailTemplates";

setStoresLive(false);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "supabase", "05_estado_de_exemplo.sql");
const FARM_NAME = "Fazenda Santa Luzia";
const DEMO_EMAIL = "demo@exemplo.com";
const HOUR = 3_600_000;

/** referência de "agora": os seeds chamam Date.now() ao serem importados, logo abaixo */
const nowRef = Date.now();
const today = todayKey();

const { allStores } = await import("@/lib/store");
// importar os stores cria todos eles (com o seed): a ordem não importa, `allStores()` lista todos
await import("@/lib/siloStore");
await import("@/lib/settingsStore");
await import("@/lib/stockStore");
await import("@/lib/logisticsStore");
await import("@/lib/calendarStore");
await import("@/lib/journal");
const { pastAlertStore } = await import("@/lib/pastAlerts");
await import("@/lib/equipmentStore");
const { seedDriverData } = await import("@/lib/driverStore");
const { logisticsStore } = await import("@/lib/logisticsStore");
const { summarize, LINK_DAYS } = await import("@/lib/backend/driver");

/* ---------- marcadores de data ---------- */

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isEpochMs = (n: number) => Number.isInteger(n) && n > 1e12 && n < 1e13;
const dayMarker = (day: string) => `__DIA${fmtSigned(daysBetween(today, day))}__`;
const midnight = new Date(nowRef);
midnight.setHours(0, 0, 0, 0);
/** dia (a partir de hoje) e segundos desde a meia-noite de um instante de dias passados; hoje conta a partir de agora */
function dayClock(ms: number): { days: number; secs: number } | undefined {
  if (ms >= midnight.getTime()) return undefined;
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return { days: Math.round((d.getTime() - midnight.getTime()) / 86_400_000), secs: Math.round((ms - d.getTime()) / 1000) };
}
const msMarker = (ms: number) => {
  const past = dayClock(ms);
  return past ? `__HD${fmtSigned(past.days)}+${past.secs}__` : `__MS${fmtSigned(Math.round((ms - nowRef) / 1000) * 1000)}__`;
};
const fmtSigned = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** troca dias e instantes por marcadores, em qualquer profundidade */
function relativize(value: unknown): unknown {
  if (typeof value === "string") return DAY_RE.test(value) ? dayMarker(value) : value;
  if (typeof value === "number") return isEpochMs(value) ? msMarker(value) : value;
  if (Array.isArray(value)) return value.map(relativize);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, relativize(v)]));
  return value;
}

/* ---------- SQL ---------- */

const sqlText = (s: string) => `'${s.replace(/'/g, "''")}'`;
/** um JSON dentro de aspas-dólar, já passando pela função que resolve as datas */
const sqlJson = (value: unknown) => {
  const text = JSON.stringify(value);
  if (text.includes("$j$")) throw new Error("o JSON contém $j$ e quebraria a citação");
  return `public.seed_relative($j$${text}$j$::jsonb)`;
};
/** instante relativo a now(), em SQL */
const sqlAt = (ms: number) => {
  const past = dayClock(ms);
  if (past) return `(date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => ${past.days}, secs => ${past.secs})) at time zone 'America/Sao_Paulo'`;
  return `v_base + make_interval(secs => ${Math.round((ms - nowRef) / 1000)})`;
};
const sqlNum = (n: number | undefined) => (n === undefined || n === null ? "null" : String(n));

const out: string[] = [];
const w = (...lines: string[]) => out.push(...lines);

/** os links de motorista do exemplo, para saber se outra fazenda já usa */
const SEED_TOKENS = logisticsStore
  .get()
  .loads.filter((l) => l.token && l.status !== "entregue" && l.status !== "cancelada")
  .map((l) => sqlText(l.token))
  .join(", ");

w(
  `-- GERADO por scripts/export-seed.ts (npm run db:seed-estado) em ${new Date(nowRef).toISOString().slice(0, 10)}. Não edite à mão: mude o seed no código e gere de novo.`,
  `--`,
  `-- O estado de exemplo da "${FARM_NAME}" nascendo NO BANCO: um documento por tela em farm_state (configurações,`,
  `-- contatos, limites, silos, estoque, motoristas, contratos, cargas, agenda, diário, equipamento), os links,`,
  `-- etapas e posições do motorista e alguns e-mails em email_log. É o mesmo conteúdo que o modo exemplo mostra`,
  `-- sem banco; com o banco ligado o navegador não inventa mais nada, só mostra o que está aqui.`,
  `--`,
  `-- Rode DEPOIS de 01_schema.sql, 03_motorista.sql, 04_emails.sql e 02_dados_de_exemplo.sql (a fazenda precisa existir).`,
  `-- Pode rodar de novo quando quiser: substitui os documentos (version + 1, a plataforma aberta puxa na hora) e`,
  `-- recoloca as datas relativas a hoje. Trocou v_email no 02 e o nome da fazenda? Troque p_farm_name na chamada do fim.`,
  ``,
  `-- fazendas de demonstração: a simulação (06_simulacao.sql) só roda nelas`,
  `alter table public.farms add column if not exists demo boolean not null default false;`,
  ``,
  `-- troca os marcadores "__DIA+3__" (dia, a partir de hoje em Brasília) e "__MS-93600000__" (instante em ms,`,
  `-- a partir de agora) por valores de verdade, em qualquer profundidade do JSON`,
  `create or replace function public.seed_relative(j jsonb, base timestamptz default now()) returns jsonb`,
  `language plpgsql stable set search_path = public as $fn$`,
  `declare`,
  `  t text := jsonb_typeof(j);`,
  `  s text;`,
  `  m text[];`,
  `begin`,
  `  if t = 'object' then`,
  `    return coalesce((select jsonb_object_agg(key, public.seed_relative(value, base)) from jsonb_each(j)), '{}'::jsonb);`,
  `  elsif t = 'array' then`,
  `    return coalesce((select jsonb_agg(public.seed_relative(value, base) order by ordinality) from jsonb_array_elements(j) with ordinality), '[]'::jsonb);`,
  `  elsif t = 'string' then`,
  `    s := j #>> '{}';`,
  `    m := regexp_match(s, '^__DIA([+-]\\d+)__$');`,
  `    if m is not null then`,
  `      return to_jsonb(to_char((base at time zone 'America/Sao_Paulo') + make_interval(days => m[1]::int), 'YYYY-MM-DD'));`,
  `    end if;`,
  `    m := regexp_match(s, '^__MS([+-]\\d+)__$');`,
  `    if m is not null then`,
  `      return to_jsonb((extract(epoch from base) * 1000)::bigint + m[1]::bigint);`,
  `    end if;`,
  `    m := regexp_match(s, '^__HD([+-]\\d+)\\+(\\d+)__$');`,
  `    if m is not null then`,
  `      return to_jsonb((extract(epoch from (date_trunc('day', base at time zone 'America/Sao_Paulo') + make_interval(days => m[1]::int, secs => m[2]::int)) at time zone 'America/Sao_Paulo') * 1000)::bigint);`,
  `    end if;`,
  `  end if;`,
  `  return j;`,
  `end $fn$;`,
  ``,
  `-- por id: a central de admin usa para pôr o exemplo em outra fazenda (07_admin.sql › admin_seed_demo)`,
  `create or replace function public.seed_demo_state_farm(p_farm uuid) returns uuid`,
  `language plpgsql security definer set search_path = public as $fn$`,
  `declare`,
  `  v_farm uuid := p_farm;`,
  `  v_base timestamptz := now();`,
  `  -- o link do motorista é único no banco todo: se outra fazenda já usa os do exemplo, esta ganha um final próprio`,
  `  v_sfx  text := '';`,
  `begin`,
  `  if not exists (select 1 from public.farms where id = v_farm) then`,
  `    raise exception 'Fazenda % não encontrada', p_farm;`,
  `  end if;`,
  `  if exists (select 1 from public.load_links where farm_id <> v_farm and token in (${SEED_TOKENS})) then`,
  `    v_sfx := upper(left(replace(v_farm::text, '-', ''), 6));`,
  `  end if;`,
  `  update public.farms set demo = true where id = v_farm;`,
  ``,
  `  -- ---------- um documento por tela (o que o navegador guardava) ----------`,
);

const docs = allStores();
if (!docs.length) throw new Error("nenhum store sincronizado encontrado");
for (const store of docs) {
  const data = relativize(store.get());
  w(
    `  insert into public.farm_state (farm_id, key, data, version) values (v_farm, ${sqlText(store.key)}, ${sqlJson(data)}, 1)`,
    `  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();`,
  );
}

w(
  `  if v_sfx <> '' then`,
  `    update public.farm_state set data = jsonb_set(data, '{loads}', (`,
  `      select jsonb_agg(case when l ? 'token' then jsonb_set(l, '{token}', to_jsonb((l->>'token') || v_sfx)) else l end order by n)`,
  `        from jsonb_array_elements(data->'loads') with ordinality x(l, n)))`,
  `     where farm_id = v_farm and key = 'logistics';`,
  `  end if;`,
);

/* ---------- motorista: links, etapas e posições ---------- */

const { loads } = logisticsStore.get();
const open = loads.filter((l) => l.token && l.status !== "entregue" && l.status !== "cancelada");
const driver = seedDriverData();
const touched = [...new Set([...open.map((l) => l.id), ...driver.events.map((e) => e.loadId), ...driver.positions.map((p) => p.loadId)])];

w(``, `  -- ---------- área do motorista: link de cada carga aberta, etapas e posições do caminhão ----------`);
if (touched.length) {
  const ids = touched.map(sqlText).join(", ");
  w(`  delete from public.load_events where farm_id = v_farm and load_id in (${ids});`, `  delete from public.load_positions where farm_id = v_farm and load_id in (${ids});`);
}
for (const load of open) {
  const summary = relativize(summarize(load));
  const expiresDays = daysBetween(today, load.day) + LINK_DAYS + 1;
  w(
    `  insert into public.load_links (token, farm_id, load_id, summary, expires_at)`,
    `  values (${sqlText(load.token)} || v_sfx, v_farm, ${sqlText(load.id)}, ${sqlJson(summary)}, date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => ${expiresDays}) - interval '1 second')`,
    `  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;`,
  );
}
for (const e of driver.events) {
  w(
    `  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)`,
    `  values (v_farm, ${sqlText(e.loadId)}, ${sqlText(e.stage)}, ${sqlAt(e.at)}, ${sqlNum(e.lat)}, ${sqlNum(e.lon)}, ${e.note ? sqlText(e.note) : "null"}, ${e.ticketNo ? sqlText(e.ticketNo) : "null"}, ${sqlNum(e.netT)});`,
  );
}
if (driver.positions.length) {
  w(`  insert into public.load_positions (farm_id, load_id, at, lat, lon, speed, accuracy) values`);
  w(driver.positions.map((p) => `    (v_farm, ${sqlText(p.loadId)}, ${sqlAt(p.at)}, ${p.lat}, ${p.lon}, ${sqlNum(p.speed)}, ${sqlNum(p.accuracy)})`).join(",\n") + ";");
}

/* ---------- e-mails de exemplo (Configurações › E-mails, ao vivo, lê de email_log) ---------- */

const common = { farmName: FARM_NAME, appUrl: "https://agromonitor.com.br" };
const yesterday7 = new Date(nowRef);
yesterday7.setDate(yesterday7.getDate() - 1);
yesterday7.setHours(7, 0, 0, 0);
const { contracts, drivers } = logisticsStore.get();
const siloLabel = (id: string) => `Silo ${id.slice(-1).toUpperCase()}`;
const GRAIN: Record<string, string> = { "silo-a": "Feijão", "silo-b": "Trigo", "silo-c": "Milho", "silo-d": "Café", "silo-e": "Soja", "silo-f": "Arroz" };
const emails: { template: EmailTemplate; to: string; at: number; data: EmailDataMap[EmailTemplate] }[] = [
  {
    template: "aviso-alerta",
    to: DEMO_EMAIL,
    at: nowRef - 120 * HOUR,
    data: {
      ...common,
      siloId: "silo-d",
      siloName: "Silo D",
      grain: "Café",
      level: "atencao",
      title: "Grão esquentando",
      detail: "28,6 °C no cabo Centro, a 3 m, +3,4 °C em 6 dias.",
      steps: ["Acompanhe este ponto nas próximas 24 h", "Ligue a aeração se o ar de fora estiver mais frio que o grão"],
      at: "há 5 dias",
    },
  },
  {
    template: "convite-equipe",
    to: "carlos.mendes@fazenda.com.br",
    at: nowRef - 72 * HOUR,
    data: { ...common, invitedBy: DEMO_EMAIL, role: "Funcionário", roleHint: "Vê e mexe em tudo, menos na equipe", email: "carlos.mendes@fazenda.com.br" },
  },
  // um e-mail por carga entregue e por aviso que abriu nos últimos 30 dias
  ...loads
    .filter((l) => l.status === "entregue" && l.ticket && l.updatedAt > nowRef - 30 * 24 * HOUR)
    .map((l) => ({
      template: "carga-entregue" as const,
      to: DEMO_EMAIL,
      at: l.updatedAt,
      data: {
        ...common,
        loadId: l.id,
        driver: drivers.find((d) => d.id === l.driverId)?.name ?? "Motorista",
        buyer: contracts.find((c) => c.id === l.contractId)?.buyer ?? "destino",
        siloName: siloLabel(l.siloId),
        tons: Math.round((l.ticket!.grossKg - l.ticket!.tareKg) / 10) / 100,
        ticket: l.ticket!.number,
        at: new Date(l.updatedAt).toLocaleString("pt-BR"),
      },
    })),
  ...pastAlertStore
    .get()
    .filter((p) => p.openedAt > nowRef - 30 * 24 * HOUR)
    .map((p) => ({
      template: "aviso-alerta" as const,
      to: DEMO_EMAIL,
      at: p.openedAt,
      data: { ...common, siloId: p.siloId, siloName: siloLabel(p.siloId), grain: GRAIN[p.siloId], level: p.level, title: p.title, detail: p.detail, steps: [], at: new Date(p.openedAt).toLocaleString("pt-BR") },
    })),
  {
    template: "resumo-diario",
    to: DEMO_EMAIL,
    at: yesterday7.getTime(),
    data: {
      ...common,
      date: yesterday7.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
      silos: [
        { name: "Silo D", grain: "Café", maxTemp: 31.8, situation: "atencao", openAlerts: 1 },
        { name: "Silo C", grain: "Milho", maxTemp: 26.1, situation: "normal", openAlerts: 0 },
        { name: "Silo F", grain: "Arroz", maxTemp: 25.0, situation: "normal", openAlerts: 0 },
        { name: "Silo A", grain: "Feijão", maxTemp: 24.4, situation: "normal", openAlerts: 0 },
        { name: "Silo E", grain: "Soja", maxTemp: 23.0, situation: "normal", openAlerts: 0 },
        { name: "Silo B", grain: "Trigo", maxTemp: 22.7, situation: "normal", openAlerts: 0 },
      ],
      loads: [
        { driver: "Marcos Lima", buyer: "Cooperativa Vale Verde", tons: 37, status: "Planejada" },
        { driver: "Jair Souza", buyer: "Cerealista Boa Safra", tons: 30, status: "Planejada" },
      ],
      todo: ["Silo D: acompanhe o cabo Centro nas próximas 24 h", "Vistoria semanal às 07:30: cheiro, crosta, insetos"],
    },
  },
];

w(``, `  -- ---------- e-mails de exemplo (marcados com provider_id = 'exemplo' para poder rodar de novo) ----------`, `  delete from public.email_log where farm_id = v_farm and provider_id = 'exemplo';`);
emails.sort((a, b) => a.at - b.at);
for (const m of emails) {
  const { subject } = renderEmail(m.template, m.data as never);
  // o resumo leva a data no assunto: vira um laço de 7 dias, com a data montada na hora de rodar
  if (m.template === "resumo-diario") {
    const [before, after] = subject.split((m.data as EmailDataMap["resumo-diario"]).date);
    if (after === undefined) throw new Error("o assunto do resumo diário não tem mais a data");
    w(
      `  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)`,
      `  select v_farm, ${sqlText(m.to)}, 'resumo-diario',`,
      `         ${sqlText(before)} || (array['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'])[extract(dow from d)::int + 1] || ', ' || extract(day from d)::int || ' de '`,
      `           || (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[extract(month from d)::int] || ${sqlText(after)},`,
      `         'simulado', 'exemplo', (d + interval '7 hours') at time zone 'America/Sao_Paulo'`,
      `    from (select date_trunc('day', v_base at time zone 'America/Sao_Paulo') - make_interval(days => n) as d from generate_series(1, 7) n) dias;`,
    );
    continue;
  }
  w(
    `  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)`,
    `  values (v_farm, ${sqlText(m.to)}, ${sqlText(m.template)}, ${sqlText(subject)}, 'simulado', 'exemplo', ${sqlAt(m.at)});`,
  );
}
w(
  `  -- o aviso do Silo D já foi avisado por e-mail: o relógio (notify) não manda de novo no mesmo nível`,
  `  insert into public.alert_notices (farm_id, key, level, notified_at) values (v_farm, 'silo-d/geral', 'atencao', ${sqlAt(nowRef - 120 * HOUR)})`,
  `  on conflict (farm_id, key) do update set level = excluded.level, notified_at = excluded.notified_at;`,
  ``,
  `  -- 30 dias de leituras combinando com os avisos (a função mora no 06_simulacao.sql, que roda depois na primeira vez)`,
  `  if to_regprocedure('public.seed_demo_history(uuid)') is not null then`,
  `    perform public.seed_demo_history(v_farm);`,
  `  end if;`,
  ``,
  `  return v_farm;`,
  `end $fn$;`,
  ``,
  `-- por nome: acha a fazenda e chama a de cima`,
  `create or replace function public.seed_demo_state(p_farm_name text default ${sqlText(FARM_NAME)}) returns uuid`,
  `language plpgsql security definer set search_path = public as $fn$`,
  `declare`,
  `  v_farm uuid;`,
  `begin`,
  `  select id into v_farm from public.farms where name = p_farm_name order by created_at limit 1;`,
  `  if v_farm is null then`,
  `    raise exception 'Fazenda "%" não encontrada: rode antes supabase/02_dados_de_exemplo.sql', p_farm_name;`,
  `  end if;`,
  `  return public.seed_demo_state_farm(v_farm);`,
  `end $fn$;`,
  ``,
  `-- só o servidor (o Supabase dá execute a anon e authenticated por padrão em toda função nova)`,
  `revoke all on function public.seed_demo_state(text) from public, anon, authenticated;`,
  `revoke all on function public.seed_demo_state_farm(uuid) from public, anon, authenticated;`,
  `revoke all on function public.seed_relative(jsonb, timestamptz) from public, anon, authenticated;`,
  ``,
  `-- aplica agora na fazenda de exemplo`,
  `select public.seed_demo_state(${sqlText(FARM_NAME)});`,
  ``,
);

fs.writeFileSync(OUT, out.join("\n"), "utf8");
const keys = docs.map((s) => s.key).join(", ");
console.log(`✔ ${path.relative(ROOT, OUT)} gerado: ${docs.length} documentos (${keys}), ${open.length} links, ${driver.events.length} etapas, ${driver.positions.length} posições, ${emails.length} e-mails.`);
console.log("  Agora: npm run db:reset (local) ou cole no SQL Editor depois do 02_dados_de_exemplo.sql.");
