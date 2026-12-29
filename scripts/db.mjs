#!/usr/bin/env node
/**
 * O banco local do AgroMonitor (Supabase no Docker), num comando só. Sem dependências novas.
 *
 *   node scripts/db.mjs migrations   copia supabase/0N_*.sql → supabase/migrations/ e monta supabase/seed.sql
 *                                    (os *_de_exemplo.sql viram o seed, na ordem: 02 fazenda, 05 estado)
 *   node scripts/db.mjs start        migrations + `supabase start` + escreve o .env.local
 *   node scripts/db.mjs reset        migrations + `supabase db reset` (apaga e recria tudo, com o seed)
 *   node scripts/db.mjs env          lê `supabase status` e atualiza VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY no .env.local
 *   node scripts/db.mjs functions    `supabase functions serve` com supabase/.env.local (todas as funções)
 *   node scripts/db.mjs simular      chama `select public.simulate_tick()` no banco local a cada 60 s (--once: uma vez)
 *   node scripts/db.mjs stop | status
 *
 * Onde roda o CLI: com o Docker nativo (Docker Desktop) usa `npx supabase@3`; sem ele, se houver um
 * WSL com docker e supabase instalados, roda o CLI lá dentro (mesma pasta, via /mnt/c). Forçar com
 * AGRO_DB_RUNNER=npx|wsl e AGRO_WSL_DISTRO=<distro>.
 *
 * Detalhe do WSL: o Windows só enxerga as portas do WSL (127.0.0.1:54321…) enquanto existe alguma
 * sessão wsl.exe aberta. Por isso o `start` deixa uma sessão parada no ar (agromonitor-wsl-relay) e o
 * `stop` encerra. Se o navegador não achar o banco, rode `npm run db:env` que ela volta.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUPA = path.join(ROOT, "supabase");
const MIGRATIONS = path.join(SUPA, "migrations");
const SEED = path.join(SUPA, "seed.sql");
const ENV_LOCAL = path.join(ROOT, ".env.local");
const FN_ENV = path.join(SUPA, ".env.local");
const FN_ENV_EXAMPLE = path.join(SUPA, ".env.example");
/** prefixo das migrações geradas: 20261229 0000 NN (14 dígitos, como o CLI espera) */
const STAMP = "202612290000";
const WIN = process.platform === "win32";

class Falha extends Error {}

const log = (...a) => console.log(...a);

/* ---------- migrações e seed ---------- */

/** os arquivos supabase/0N_*.sql que a gente edita, em ordem */
function sourceFiles() {
  return fs
    .readdirSync(SUPA)
    .filter((f) => /^\d{2}_.+\.sql$/.test(f))
    .sort()
    .map((f) => ({ file: f, n: f.slice(0, 2), name: f.slice(3, -4), full: path.join(SUPA, f) }));
}

/** os arquivos de exemplo rodam depois do esquema (seed): 02 cria a fazenda, 05 o estado dela */
const isSeed = (src) => src.n === "02" || /_de_exemplo$/.test(src.name);

export function migrations() {
  fs.mkdirSync(MIGRATIONS, { recursive: true });
  const sources = sourceFiles();
  if (!sources.length) throw new Falha("Nenhum supabase/0N_*.sql encontrado.");
  const written = [];
  const seeds = [];
  for (const src of sources) {
    const body = fs.readFileSync(src.full, "utf8");
    if (isSeed(src)) {
      seeds.push({ src, body });
      continue;
    }
    // apaga a versão anterior com o mesmo número (o nome pode ter mudado)
    for (const old of fs.readdirSync(MIGRATIONS)) {
      if (old.startsWith(`${STAMP}${src.n}_`)) fs.unlinkSync(path.join(MIGRATIONS, old));
    }
    const target = path.join(MIGRATIONS, `${STAMP}${src.n}_${src.name}.sql`);
    fs.writeFileSync(target, `-- GERADO por scripts/db.mjs a partir de supabase/${src.file}. Edite o original e rode \`npm run db:migrations\`.\n\n${body}`);
    written.push(path.relative(ROOT, target));
  }
  if (seeds.length) {
    const header = `-- GERADO por scripts/db.mjs a partir de ${seeds.map((s) => `supabase/${s.src.file}`).join(", ")}. Edite o original e rode \`npm run db:migrations\`.\n-- Roda depois das migrações em \`supabase db reset\` (config.toml › [db.seed]).\n\n`;
    fs.writeFileSync(SEED, header + seeds.map((s) => s.body).join("\n\n"));
    written.push(path.relative(ROOT, SEED));
  }
  log("Migrações prontas:");
  for (const w of written) log("  •", w);
  const strangers = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && !f.startsWith(STAMP));
  if (strangers.length) log("  (outras migrações mantidas: " + strangers.join(", ") + ")");
  return written;
}

/* ---------- onde roda o CLI ---------- */

function sh(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: "utf8", windowsHide: true, ...opts });
}

function nativeDockerOk() {
  if (WIN && !process.env.DOCKER_HOST && !fs.existsSync("\\\\.\\pipe\\docker_engine")) return false;
  const r = sh(WIN ? "docker.exe" : "docker", ["info"], { stdio: "ignore" });
  return r.status === 0;
}

/** distros WSL instaladas (saída do wsl.exe é UTF-16) */
function wslDistros() {
  const r = spawnSync("wsl.exe", ["-l", "-q"], { windowsHide: true });
  if (r.status !== 0 || !r.stdout) return [];
  return r.stdout
    .toString("utf16le")
    .replace(/\0/g, "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function wslHasDockerAndSupabase(distro) {
  const r = sh("wsl.exe", ["-d", distro, "--", "bash", "-lc", "docker info >/dev/null 2>&1 && command -v supabase >/dev/null 2>&1"], { stdio: "ignore" });
  return r.status === 0;
}

function findWsl() {
  if (!WIN) return undefined;
  const wanted = process.env.AGRO_WSL_DISTRO;
  const candidates = wanted ? [wanted] : wslDistros();
  for (const d of candidates) if (wslHasDockerAndSupabase(d)) return d;
  return undefined;
}

const DOCKER_HELP = [
  "O Docker não respondeu. O banco local precisa dele:",
  "  1. Instale o Docker Desktop:   winget install -e --id Docker.DockerDesktop",
  "  2. Abra o Docker Desktop uma vez e espere aparecer \"Engine running\" (pode pedir para reiniciar).",
  "  3. Rode de novo:   npm run db:start",
  "",
  "Enquanto isso a plataforma continua rodando com os dados de exemplo (npm run dev).",
].join("\n");

let runner;
/** decide uma vez como chamar o CLI; sem Docker, explica o que instalar */
function getRunner() {
  if (runner) return runner;
  const forced = process.env.AGRO_DB_RUNNER;
  if (forced !== "wsl" && nativeDockerOk()) {
    runner = { kind: "npx" };
    log("» Docker nativo encontrado: usando npx supabase@3");
    return runner;
  }
  if (forced !== "npx") {
    const distro = findWsl();
    if (distro) {
      runner = { kind: "wsl", distro };
      log(`» Docker nativo não respondeu; usando o docker e o supabase do WSL (${distro})`);
      return runner;
    }
  }
  throw new Falha(DOCKER_HELP);
}

/** roda `supabase <args>`; com capture devolve stdout, senão herda o terminal */
function supabase(args, { capture = false } = {}) {
  const r = getRunner();
  const stdio = capture ? ["ignore", "pipe", "pipe"] : "inherit";
  let res;
  if (r.kind === "wsl") {
    res = spawnSync("wsl.exe", ["-d", r.distro, "--cd", ROOT, "--", "supabase", ...args], { encoding: "utf8", windowsHide: true, stdio });
  } else {
    res = spawnSync(WIN ? "npx.cmd" : "npx", ["supabase@3", ...args], { encoding: "utf8", windowsHide: true, stdio, cwd: ROOT, shell: WIN });
  }
  if (res.error) throw new Falha(`Não deu para rodar o CLI do Supabase: ${res.error.message}`);
  if (capture) return { code: res.status ?? 1, out: res.stdout ?? "", err: res.stderr ?? "" };
  if (res.status !== 0) throw new Falha(`O comando "supabase ${args.join(" ")}" terminou com erro (código ${res.status}).`);
  return { code: 0, out: "", err: "" };
}

/** roda um SQL no Postgres do stack local (docker exec no contêiner do banco) e devolve a saída */
function psql(sqlText) {
  const r = getRunner();
  const args = ["exec", "-i", DB_CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-Atc", sqlText];
  const res = r.kind === "wsl"
    ? spawnSync("wsl.exe", ["-d", r.distro, "--", "docker", ...args], { encoding: "utf8", windowsHide: true })
    : spawnSync(WIN ? "docker.exe" : "docker", args, { encoding: "utf8", windowsHide: true });
  if (res.error) throw new Falha(`Não deu para falar com o banco local: ${res.error.message}`);
  if (res.status !== 0) {
    const msg = (res.stderr || res.stdout || "").trim();
    // erro do SQL (ERROR: …) é uma coisa; não achar o contêiner é outra
    throw new Falha(/ERROR:/.test(msg) ? `O banco local respondeu com erro:\n${msg}` : `Não deu para falar com o banco local (${DB_CONTAINER}):\n${msg}\nEle está de pé? npm run db:start`);
  }
  return (res.stdout || "").replace(/\0/g, "").trim();
}

/* ---------- WSL: manter as portas visíveis no Windows ---------- */

const RELAY_MARK = "agromonitor-wsl-relay";
/** nome que o CLI dá ao contêiner do Postgres: supabase_db_<project_id do config.toml> */
const DB_CONTAINER = "supabase_db_agromonitor";

function relayAlive(distro) {
  return sh("wsl.exe", ["-d", distro, "--", "pgrep", "-f", RELAY_MARK], { stdio: "ignore" }).status === 0;
}

/** deixa uma sessão WSL parada no ar, solta deste processo, para o Windows continuar vendo 127.0.0.1:54321 */
function keepWslRelay() {
  const r = getRunner();
  if (r.kind !== "wsl") return;
  if (relayAlive(r.distro)) return;
  // Start-Process solta o wsl.exe deste terminal (fechar o npm não derruba a sessão)
  const inner = `exec -a ${RELAY_MARK} sleep infinity`;
  const ps = `Start-Process -WindowStyle Hidden -FilePath wsl.exe -ArgumentList @('-d','${r.distro}','--','bash','-c','"${inner}"')`;
  const started = sh("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], { stdio: "ignore" });
  if (started.status !== 0) {
    const child = spawn("wsl.exe", ["-d", r.distro, "--", "bash", "-c", inner], { detached: true, stdio: "ignore", windowsHide: true });
    child.unref();
  }
  // dá um instante para o relay do Windows abrir as portas
  const until = Date.now() + 4000;
  while (Date.now() < until) {
    /* espera ativa curta: o relay sobe em ~1-2 s */
  }
  log(`» Sessão WSL deixada aberta (${RELAY_MARK}) para o Windows enxergar as portas do banco; \`npm run db:stop\` encerra.`);
}

function dropWslRelay() {
  const r = getRunner();
  if (r.kind !== "wsl") return;
  sh("wsl.exe", ["-d", r.distro, "--", "pkill", "-f", RELAY_MARK], { stdio: "ignore" });
}

/* ---------- .env.local ---------- */

/** acha um valor em qualquer nível do JSON do `status -o json` (nomes mudam entre versões do CLI) */
function deepFind(obj, test) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string" && test(k)) return v;
  }
  for (const v of Object.values(obj)) {
    const found = deepFind(v, test);
    if (found) return found;
  }
  return undefined;
}

/** lê a saída do status (JSON ou texto) e devolve url, anon key, studio e mailpit */
export function parseStatus(text) {
  const out = {};
  let json;
  try {
    json = JSON.parse(text.trim());
  } catch {
    json = undefined;
  }
  if (json) {
    out.url = deepFind(json, (k) => /^api[_ ]?url$/i.test(k));
    out.anon = deepFind(json, (k) => /^(anon[_ ]?key|publishable[_ ]?key)$/i.test(k));
    out.studio = deepFind(json, (k) => /^studio[_ ]?url$/i.test(k));
    out.mail = deepFind(json, (k) => /^(mailpit|inbucket)[_ ]?url$/i.test(k));
    out.db = deepFind(json, (k) => /^db[_ ]?url$/i.test(k));
  } else {
    const grab = (re) => text.match(re)?.[1]?.trim();
    out.url = grab(/API URL:\s*(\S+)/i) ?? grab(/API_URL="?([^"\n]+)/);
    out.anon = grab(/anon key:\s*(\S+)/i) ?? grab(/ANON_KEY="?([^"\n]+)/) ?? grab(/Publishable key:\s*(\S+)/i);
    out.studio = grab(/Studio URL:\s*(\S+)/i) ?? grab(/STUDIO_URL="?([^"\n]+)/);
    out.mail = grab(/(?:Mailpit|Inbucket) URL:\s*(\S+)/i) ?? grab(/(?:MAILPIT|INBUCKET)_URL="?([^"\n]+)/);
    out.db = grab(/DB URL:\s*(\S+)/i) ?? grab(/DB_URL="?([^"\n]+)/);
  }
  return out;
}

/** troca (ou acrescenta) só as linhas destas variáveis, mantendo o resto do arquivo */
export function upsertEnv(content, vars) {
  const lines = content ? content.split(/\r?\n/) : [];
  const seen = new Set();
  const next = lines.map((line) => {
    const m = line.match(/^\s*#?\s*([A-Z_][A-Z0-9_]*)\s*=/);
    if (m && vars[m[1]] !== undefined) {
      seen.add(m[1]);
      return `${m[1]}=${vars[m[1]]}`;
    }
    return line;
  });
  while (next.length && next[next.length - 1] === "") next.pop();
  for (const [k, v] of Object.entries(vars)) if (!seen.has(k)) next.push(`${k}=${v}`);
  return next.join("\n") + "\n";
}

function ensureFunctionsEnv() {
  if (!fs.existsSync(FN_ENV) && fs.existsSync(FN_ENV_EXAMPLE)) {
    fs.copyFileSync(FN_ENV_EXAMPLE, FN_ENV);
    log(`» Criei supabase/.env.local a partir do .env.example (preencha RESEND_API_KEY quando tiver).`);
  }
}

export function env() {
  const r = supabase(["status", "-o", "json"], { capture: true });
  let st = parseStatus(r.out);
  if (!st.url || !st.anon) {
    const txt = supabase(["status"], { capture: true });
    st = { ...parseStatus(txt.out + "\n" + txt.err), ...Object.fromEntries(Object.entries(st).filter(([, v]) => v)) };
  }
  if (!st.url || !st.anon) {
    throw new Falha("O banco local não está de pé (supabase status não devolveu a URL). Rode: npm run db:start\n" + (r.err || r.out).trim());
  }
  keepWslRelay();
  const current = fs.existsSync(ENV_LOCAL) ? fs.readFileSync(ENV_LOCAL, "utf8") : "";
  fs.writeFileSync(ENV_LOCAL, upsertEnv(current, { VITE_SUPABASE_URL: st.url, VITE_SUPABASE_ANON_KEY: st.anon }));
  ensureFunctionsEnv();
  log("");
  log("✔ .env.local atualizado com o banco local (reinicie o `npm run dev` se já estava aberto).");
  log(`  API:      ${st.url}`);
  log(`  Studio:   ${st.studio ?? "http://127.0.0.1:54323"}`);
  log(`  E-mails:  ${st.mail ?? "http://127.0.0.1:54324"}  (Mailpit: tudo que o local "manda" cai aqui)`);
  if (st.db) log(`  Postgres: ${st.db}`);
  log("  Entrar:   demo@exemplo.com / agromonitor123  (conta de exemplo do seed)");
  log("  Depois:   npm run db:functions   (funções ingest, send-email, notify, admin)");
  log("            npm run db:simular     (simulação dentro do banco: leituras novas a cada 60 s)");
  log("            (o pg_cron do banco já roda a mesma simulação sozinho a cada 5 min)");
  return st;
}

/* ---------- comandos ---------- */

const commands = {
  migrations,
  start() {
    getRunner();
    migrations();
    log("» Subindo o banco local (na primeira vez baixa as imagens; pode levar alguns minutos)…");
    supabase(["start"]);
    env();
  },
  reset() {
    getRunner();
    migrations();
    log("» Recriando o banco local com o esquema e o seed…");
    supabase(["db", "reset"]);
    log("✔ Banco recriado. Conta de exemplo: demo@exemplo.com / agromonitor123");
  },
  env,
  functions() {
    getRunner();
    ensureFunctionsEnv();
    log("» Servindo as funções edge (Ctrl+C para parar). Endereço: http://127.0.0.1:54321/functions/v1/<nome>");
    supabase(["functions", "serve", "--env-file", "supabase/.env.local", "--no-verify-jwt"]);
  },
  stop() {
    supabase(["stop"]);
    dropWslRelay();
  },
  /** a simulação da central roda DENTRO do banco (06_simulacao.sql); aqui só a chamamos mais seguido */
  simular() {
    const once = process.argv.includes("--once");
    const everyMs = Math.max(5, Number(process.env.SIM_EVERY_S) || 60) * 1000;
    const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const tick = () => {
      try {
        const out = psql("select public.simulate_tick()");
        let resumo = out;
        try {
          const j = JSON.parse(out);
          resumo = `${j.fazendas} fazenda(s) demo · ${j.leituras} leituras · ${j.ar} ar · ${j.sensores_mudos} sensor(es) mudo(s)`;
        } catch {
          /* saída fora do esperado: mostra como veio */
        }
        log(`[${hora()}] ${resumo}`);
      } catch (e) {
        if (!(e instanceof Falha)) throw e;
        console.error(`[${hora()}] ${e.message}`);
        if (/function public\.simulate_tick\(\) does not exist/i.test(e.message)) console.error("  A função simulate_tick não está no banco: rode npm run db:reset (ou supabase/06_simulacao.sql).");
        if (once) process.exit(1);
      }
    };
    log(`» Simulação no banco local (${DB_CONTAINER}): select public.simulate_tick()${once ? " uma vez" : ` a cada ${everyMs / 1000} s (Ctrl+C para parar)`}`);
    tick();
    if (!once) setInterval(tick, everyMs);
  },
  status() {
    supabase(["status"]);
  },
};

const cmd = process.argv[2];
if (!cmd || !commands[cmd]) {
  log("uso: node scripts/db.mjs <migrations|start|reset|env|functions|simular|stop|status>");
  process.exit(cmd ? 1 : 0);
}
try {
  commands[cmd]();
} catch (e) {
  if (e instanceof Falha) {
    console.error("\n" + e.message);
    process.exit(1);
  }
  throw e;
}
