// =====================================================================================================
// AgroMonitor · Edge Function "ingest" · ARQUIVO ÚNICO para colar no painel do Supabase
// (Edge Functions › Deploy a new function › Via Editor · nome: ingest)
// Verify JWT: DESLIGADO · a central manda a chave do silo (x-device-key), não um login
// Secrets (Edge Functions › Secrets): INGEST_SECRET (opcional)
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta sozinho.
// Gerado por scripts/colar.mjs (npm run db:colar) em 2026-12-29 a partir de supabase/functions/ingest/index.ts
// (sem _shared). Edite os originais, não este arquivo.
// =====================================================================================================
// Recebe as leituras da central. POST com o header "x-device-key" (silos.device_key) e corpo:
//
// {
//   "at": "2026-12-29T12:00:00Z",          // opcional: hora da leitura (senão, agora)
//   "battery": 88, "signal": -72,          // opcionais: bateria de reserva (%) e sinal (dBm) da central
//   "firmware": "1.4.2",                   // opcional
//   "readings": [ { "code": "A-C1-P3", "temp": 24.5, "co2": 480, "moisture": 13.1 }, … ],
//   "air": { "co2": 470, "temp_in": 25.1, "humidity_in": 60, "temp_out": 23.4 }   // opcional
// }
//
// Formato antigo ainda aceito: { "sensor_code": "A-C1-P3", "value": 24.5 } → vira uma leitura de temp.
// Se a variável INGEST_SECRET estiver definida, a central também precisa mandar "x-ingest-secret".
// Resposta: { ok, gravadas, ar, ignoradas: [códigos desconhecidos], at }.
//
// Local: `npm run db:functions` (ou `supabase functions serve --no-verify-jwt`) e POST em
// http://127.0.0.1:54321/functions/v1/ingest. Nuvem: `supabase functions deploy ingest --no-verify-jwt`.
import { createClient } from "npm:@supabase/supabase-js@2";

// ============ a função ============
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const INGEST_SECRET = Deno.env.get("INGEST_SECRET")?.trim() || "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-key, x-ingest-secret",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_READINGS = 500;

interface ReadingIn {
  code: string;
  temp: number;
  co2?: number;
  moisture?: number;
}
interface AirIn {
  co2?: number;
  temp_in?: number;
  humidity_in?: number;
  temp_out?: number;
}
interface Batch {
  at?: string;
  battery?: number;
  signal?: number;
  firmware?: string;
  readings: ReadingIn[];
  air?: AirIn;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const optNum = (v: unknown) => v === undefined || v === null || isNum(v);
const inRange = (v: number, min: number, max: number) => v >= min && v <= max;
const orUndef = (v: unknown) => (isNum(v) ? v : undefined);

/** confere o corpo e devolve o lote normalizado, ou a mensagem de erro */
export function parseBody(raw: unknown): { batch: Batch } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "envie um JSON com as leituras" };
  const b = raw as Record<string, unknown>;

  // formato antigo: um valor por envio
  if (typeof b.sensor_code === "string" && b.readings === undefined) {
    if (!isNum(b.value)) return { error: "envie sensor_code e value" };
    return { batch: { readings: [{ code: b.sensor_code, temp: b.value }], battery: orUndef(b.battery) } };
  }

  if (!Array.isArray(b.readings)) return { error: "envie readings: [{ code, temp }]" };
  if (b.readings.length > MAX_READINGS) return { error: `no máximo ${MAX_READINGS} leituras por envio` };
  const readings: ReadingIn[] = [];
  for (const r of b.readings as unknown[]) {
    if (!r || typeof r !== "object") return { error: "cada leitura precisa de code e temp" };
    const x = r as Record<string, unknown>;
    if (typeof x.code !== "string" || !x.code.trim()) return { error: "leitura sem code" };
    if (!isNum(x.temp)) return { error: `leitura ${x.code}: temp precisa ser um número` };
    if (!inRange(x.temp, -60, 120)) return { error: `leitura ${x.code}: temp fora da faixa (−60 a 120 °C)` };
    if (!optNum(x.co2) || !optNum(x.moisture)) return { error: `leitura ${x.code}: co2 e moisture precisam ser números` };
    readings.push({ code: x.code.trim(), temp: x.temp, co2: orUndef(x.co2), moisture: orUndef(x.moisture) });
  }

  let at: string | undefined;
  if (b.at !== undefined && b.at !== null) {
    if (typeof b.at !== "string" || Number.isNaN(Date.parse(b.at))) return { error: "at precisa ser uma data ISO (2026-12-29T12:00:00Z)" };
    at = new Date(b.at).toISOString();
  }
  if (b.battery !== undefined && b.battery !== null && !(Number.isInteger(b.battery) && inRange(b.battery as number, 0, 100))) {
    return { error: "battery precisa ser um inteiro de 0 a 100" };
  }
  if (b.signal !== undefined && b.signal !== null && !(isNum(b.signal) && inRange(b.signal, -150, 0))) {
    return { error: "signal precisa ser o sinal em dBm (−150 a 0)" };
  }
  if (b.firmware !== undefined && b.firmware !== null && typeof b.firmware !== "string") return { error: "firmware precisa ser texto" };

  let air: AirIn | undefined;
  if (b.air !== undefined && b.air !== null) {
    if (typeof b.air !== "object") return { error: "air precisa ser um objeto { co2, temp_in, humidity_in, temp_out }" };
    const a = b.air as Record<string, unknown>;
    if (!optNum(a.co2) || !optNum(a.temp_in) || !optNum(a.humidity_in) || !optNum(a.temp_out)) return { error: "air: todos os campos precisam ser números" };
    if ([a.co2, a.temp_in, a.humidity_in, a.temp_out].every((v) => v === undefined || v === null)) return { error: "air veio vazio" };
    air = { co2: orUndef(a.co2), temp_in: orUndef(a.temp_in), humidity_in: orUndef(a.humidity_in), temp_out: orUndef(a.temp_out) };
  }

  return {
    batch: {
      at,
      battery: orUndef(b.battery),
      signal: orUndef(b.signal),
      firmware: typeof b.firmware === "string" ? b.firmware.trim().slice(0, 40) || undefined : undefined,
      readings,
      air,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET") {
    return json({ ok: true, servico: "agromonitor-ingest", uso: "POST com header x-device-key e corpo { readings: [{ code, temp }], air?, battery?, signal? }" });
  }
  if (req.method !== "POST") return json({ error: "use POST" }, 405);

  if (INGEST_SECRET && (req.headers.get("x-ingest-secret") ?? "") !== INGEST_SECRET) {
    return json({ error: "segredo da central inválido (header x-ingest-secret)" }, 401);
  }

  const key = (req.headers.get("x-device-key") ?? "").trim();
  if (!UUID.test(key)) return json({ error: "chave da central inválida (header x-device-key)" }, 401);

  const raw = await req.json().catch(() => null);
  const parsed = parseBody(raw);
  if ("error" in parsed) return json({ error: parsed.error }, 400);
  const { batch } = parsed;
  const at = batch.at ?? new Date().toISOString();

  const { data: silo, error: siloError } = await db.from("silos").select("id, farm_id").eq("device_key", key).maybeSingle();
  if (siloError) return json({ error: "falha ao procurar o silo da chave", detalhe: siloError.message }, 500);
  if (!silo) return json({ error: "chave da central inválida" }, 401);

  // pontos do silo, por código, para traduzir o que a central manda
  const { data: points, error: pointsError } = await db.from("points").select("id, code").eq("silo_id", silo.id);
  if (pointsError) return json({ error: "falha ao ler os pontos do silo", detalhe: pointsError.message }, 500);
  const byCode = new Map<string, string>((points ?? []).map((p: { id: string; code: string }) => [p.code.toUpperCase(), p.id]));

  const rows: { point_id: string; at: string; temp: number; co2: number | null; moisture: number | null }[] = [];
  const unknown: string[] = [];
  for (const r of batch.readings) {
    const id = byCode.get(r.code.toUpperCase());
    if (!id) {
      unknown.push(r.code);
      continue;
    }
    rows.push({ point_id: id, at, temp: r.temp, co2: r.co2 ?? null, moisture: r.moisture ?? null });
  }
  if (rows.length === 0 && !batch.air) {
    return json({ error: "nenhum ponto conhecido neste envio", ignoradas: unknown }, 404);
  }

  if (rows.length) {
    const { error } = await db.from("readings").insert(rows);
    if (error) return json({ error: "falha ao gravar as leituras", detalhe: error.message }, 500);
  }

  if (batch.air) {
    const { error } = await db.from("air_readings").insert({ silo_id: silo.id, at, ...batch.air });
    if (error) return json({ error: "falha ao gravar o ar do silo", detalhe: error.message }, 500);
  }

  // a central falou agora: atualiza (ou cria) o registro dela na fazenda
  const gatewayPatch: Record<string, unknown> = { last_seen_at: at };
  if (batch.battery !== undefined) gatewayPatch.battery = batch.battery;
  if (batch.signal !== undefined) gatewayPatch.signal = Math.round(batch.signal);
  if (batch.firmware !== undefined) gatewayPatch.firmware = batch.firmware;
  const { data: gateway } = await db.from("gateways").select("id").eq("farm_id", silo.farm_id).order("created_at").limit(1).maybeSingle();
  if (gateway) await db.from("gateways").update(gatewayPatch).eq("id", gateway.id);
  else await db.from("gateways").insert({ farm_id: silo.farm_id, ...gatewayPatch });

  return json({ ok: true, gravadas: rows.length, ar: Boolean(batch.air), ignoradas: unknown, at }, 201);
});
