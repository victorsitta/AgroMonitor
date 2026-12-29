// Recebe leituras do ESP32.
// POST com header "x-device-key" (silos.device_key) e corpo:
// { "sensor_code": "TEMP-A", "value": 24.5, "battery": 90 }
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "use POST" }, 405);

  const key = req.headers.get("x-device-key") ?? "";
  if (!UUID.test(key)) return json({ error: "chave inválida" }, 401);

  const body = await req.json().catch(() => null);
  const { sensor_code, value, battery } = body ?? {};
  if (typeof sensor_code !== "string" || !Number.isFinite(value)) {
    return json({ error: "envie sensor_code e value" }, 400);
  }
  if (battery !== undefined && !(Number.isInteger(battery) && battery >= 0 && battery <= 100)) {
    return json({ error: "battery deve ser um inteiro de 0 a 100" }, 400);
  }

  const { data: silo } = await db.from("silos").select("id").eq("device_key", key).maybeSingle();
  if (!silo) return json({ error: "chave inválida" }, 401);

  const { data: sensor } = await db.from("sensors").select("id")
    .eq("silo_id", silo.id).eq("code", sensor_code).maybeSingle();
  if (!sensor) return json({ error: "sensor não encontrado" }, 404);

  const { error } = await db.from("readings").insert({ sensor_id: sensor.id, value });
  if (error) return json({ error: "falha ao gravar" }, 500);

  if (battery !== undefined) {
    await db.from("sensors").update({ battery }).eq("id", sensor.id);
  }
  return json({ ok: true }, 201);
});
