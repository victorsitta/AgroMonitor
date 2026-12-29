#!/usr/bin/env node
/**
 * Uma central de mentira: manda leituras plausíveis para a função `ingest` do banco local, a cada 60 s,
 * para cada silo da fazenda de exemplo. Node 18+, sem dependências.
 *
 *   npm run db:simular:central      (precisa de `npm run db:start` e `npm run db:functions` rodando)
 *   (a simulação padrão agora roda dentro do banco: supabase/06_simulacao.sql e `npm run db:simular`)
 *   node scripts/simulate-gateway.mjs --once      manda uma vez e sai
 *
 * Lê VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY do .env.local, entra como a conta de exemplo
 * (SIM_EMAIL / SIM_PASSWORD, padrão demo@exemplo.com / agromonitor123) para descobrir os silos, as
 * chaves (device_key) e os códigos dos pontos, e então faz como a central faria: POST em
 * /functions/v1/ingest com o header x-device-key. Variáveis: SIM_EVERY_S (60), INGEST_URL, INGEST_SECRET.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** lê um arquivo .env simples (CHAVE=valor), ignorando comentários */
function readEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
  return out;
}

const env = { ...readEnv(path.join(ROOT, ".env.local")), ...readEnv(path.join(ROOT, "supabase", ".env.local")), ...process.env };
const URL_BASE = (env.VITE_SUPABASE_URL || "http://127.0.0.1:54321").replace(/\/+$/, "");
const ANON = env.VITE_SUPABASE_ANON_KEY || "";
const INGEST_URL = env.INGEST_URL || `${URL_BASE}/functions/v1/ingest`;
const EMAIL = env.SIM_EMAIL || "demo@exemplo.com";
const PASSWORD = env.SIM_PASSWORD || "agromonitor123";
const EVERY_MS = Math.max(5, Number(env.SIM_EVERY_S) || 60) * 1000;
const ONCE = process.argv.includes("--once");

const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const die = (msg) => {
  console.error("\n" + msg);
  process.exit(1);
};

if (!ANON) die("Não achei VITE_SUPABASE_ANON_KEY no .env.local. Rode antes: npm run db:start (ou npm run db:env).");

async function login() {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  }).catch((e) => die(`Sem resposta do banco em ${URL_BASE} (${e.message}). O banco local está de pé? npm run db:start`));
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) die(`Não deu para entrar como ${EMAIL}: ${body.error_description || body.msg || body.error || res.status}. Rode npm run db:reset para recriar a conta de exemplo.`);
  return body.access_token;
}

async function loadSilos(token) {
  const q = "select=id,code,name,height_m,device_key,points(code,height_m,cable_id)&order=code";
  const res = await fetch(`${URL_BASE}/rest/v1/silos?${q}`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
  if (!res.ok) die(`Não deu para ler os silos (${res.status}): ${await res.text()}`);
  const silos = await res.json();
  if (!silos.length) die("A fazenda não tem silos no banco. Rode npm run db:reset para recriar os dados de exemplo.");
  return silos;
}

/* ---------- o clima de mentira ---------- */

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = (v) => Math.round(v * 10) / 10;

/** temperatura do ar de fora ao longo do dia: mínima às 5 h, máxima às 15 h */
function outsideTemp(now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  return 22 + 6 * Math.sin(((h - 9) / 24) * 2 * Math.PI);
}

/** pico de cada silo do exemplo (o Silo D é o que está esquentando) */
const PEAK = { "silo-a": 24.5, "silo-b": 22.8, "silo-c": 26.3, "silo-d": 32.1, "silo-e": 23.1, "silo-f": 25.0 };

/** estado que anda devagar entre envios, por ponto */
const state = new Map();
function pointState(silo, p) {
  const key = `${silo.code}/${p.code}`;
  let s = state.get(key);
  if (!s) {
    const peak = PEAK[silo.code] ?? 24;
    // mais fundo e mais no centro é um pouco mais quente; o cabo do meio do Silo D tem o foco
    const cables = [...new Set(silo.points.map((x) => x.cable_id))];
    const centerIdx = Math.floor(cables.length / 2);
    const isCenter = cables.indexOf(p.cable_id) === centerIdx;
    const depth = 1 - Number(p.height_m) / Number(silo.height_m);
    const hot = silo.code === "silo-d" && isCenter && Number(p.height_m) === 3 ? 1.5 : 0;
    s = { temp: peak - 1.8 + depth * 0.8 + hot + rnd(-0.3, 0.3), moisture: rnd(12.6, 13.8), co2: rnd(430, 500), drift: silo.code === "silo-d" ? 0.01 : 0 };
    state.set(key, s);
  }
  s.temp = clamp(s.temp + rnd(-0.12, 0.12) + s.drift, 5, 45);
  s.moisture = clamp(s.moisture + rnd(-0.05, 0.05), 10, 18);
  s.co2 = clamp(s.co2 + rnd(-8, 8) + s.drift * 300, 380, 2500);
  return s;
}

function batchFor(silo) {
  const out = outsideTemp();
  const readings = silo.points.map((p) => {
    const s = pointState(silo, p);
    return { code: p.code, temp: r1(s.temp), moisture: r1(s.moisture), co2: Math.round(s.co2) };
  });
  const avg = readings.reduce((a, r) => a + r.temp, 0) / Math.max(1, readings.length);
  return {
    at: new Date().toISOString(),
    battery: clamp(Math.round(88 - rnd(0, 2)), 0, 100),
    signal: Math.round(rnd(-78, -66)),
    firmware: "1.4.2",
    readings,
    air: { co2: Math.round(rnd(440, 520)), temp_in: r1(avg + rnd(-0.5, 0.5)), humidity_in: Math.round(rnd(56, 66)), temp_out: r1(out + rnd(-0.4, 0.4)) },
  };
}

async function send(silo) {
  const headers = { "Content-Type": "application/json", "x-device-key": silo.device_key, apikey: ANON, Authorization: `Bearer ${ANON}` };
  if (env.INGEST_SECRET) headers["x-ingest-secret"] = env.INGEST_SECRET;
  try {
    const res = await fetch(INGEST_URL, { method: "POST", headers, body: JSON.stringify(batchFor(silo)) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return `${silo.name}: erro ${res.status} — ${body.error ?? "sem detalhe"}${body.detalhe ? ` (${body.detalhe})` : ""}`;
    const ign = body.ignoradas?.length ? `, ${body.ignoradas.length} ignoradas` : "";
    return `${silo.name}: ${body.gravadas} leituras${body.ar ? " + ar" : ""}${ign}`;
  } catch (e) {
    return `${silo.name}: sem resposta de ${INGEST_URL} (${e.message}). As funções estão rodando? npm run db:functions`;
  }
}

async function tick(silos) {
  const lines = await Promise.all(silos.map(send));
  console.log(`[${hora()}] ` + lines.join(" · "));
}

const token = await login();
const silos = await loadSilos(token);
console.log(`Central de mentira: ${silos.length} silos, ${silos.reduce((a, s) => a + s.points.length, 0)} pontos → ${INGEST_URL}`);
console.log(ONCE ? "Mandando uma vez…" : `Mandando a cada ${EVERY_MS / 1000} s (Ctrl+C para parar).`);
await tick(silos);
if (!ONCE) setInterval(() => void tick(silos), EVERY_MS);
