/**
 * Cadastro de silo com o banco ligado: criar, editar e remover gravam nas tabelas `silos`, `cables` e
 * `points`, e a tela relê a lista de lá. Sem banco, vale o cadastro do navegador (lib/siloStore.ts).
 */
import { buildSilo, SEED_SILO_IDS, silos as currentSilos } from "@/data/siloData";
import { log } from "@/lib/journal";
import { addSilo, editSilo, removeSilo, siloStore, slug, type SiloInput } from "@/lib/siloStore";
import { mapSiloId, refreshReadings } from "./readings";
import { friendlyError, isLive, supabase } from "./supabase";
import { currentFarmId } from "./sync";

type SiloEdit = Partial<Omit<SiloInput, "cables" | "level" | "state">>;

const NO_FARM = "A fazenda ainda não abriu no banco. Espere um instante e tente de novo.";

function client() {
  const farmId = currentFarmId();
  if (!supabase || !farmId) throw new Error(NO_FARM);
  return { db: supabase, farmId };
}

/** código novo e único na fazenda; os do exemplo ficam reservados para ele */
export function newSiloCode(name: string, taken: readonly string[]): string {
  const base = `silo-${slug(name).replace(/^silo-/, "") || "novo"}`;
  const used = new Set([...taken, ...SEED_SILO_IDS]);
  let code = base;
  for (let n = 2; used.has(code); n++) code = `${base}-${n}`;
  return code;
}

/** a linha do banco que corresponde ao silo da tela */
async function rowId(id: string): Promise<string> {
  const { db, farmId } = client();
  const { data, error } = await db.from("silos").select("id, code").eq("farm_id", farmId);
  if (error) throw new Error(friendlyError(error));
  const row = ((data ?? []) as { id: string; code: string }[]).find((r) => mapSiloId(r.code, [id]) === id);
  if (!row) throw new Error("Este silo não está mais no banco. Atualize a página.");
  return row.id;
}

/** cria o silo com os cabos e um ponto a cada 2 m; se algo falhar no meio, desfaz */
export async function createSilo(input: SiloInput): Promise<void> {
  if (!isLive()) {
    addSilo(input);
    return;
  }
  const { db, farmId } = client();
  const { data: rows, error: listError } = await db.from("silos").select("code").eq("farm_id", farmId);
  if (listError) throw new Error(friendlyError(listError));
  const code = newSiloCode(input.name, ((rows ?? []) as { code: string }[]).map((r) => r.code));

  const { data: created, error } = await db
    .from("silos")
    .insert({ farm_id: farmId, code, name: input.name, grain: input.grain, capacity_t: input.capacityT, height_m: input.height, diameter_m: input.diameter })
    .select("id")
    .single();
  if (error) throw new Error(friendlyError(error, "Não deu para criar o silo."));
  const siloId = (created as { id: string }).id;

  // o mesmo desenho da tela diz quantos cabos e em que alturas ficam os sensores
  const plan = buildSilo(code, { ...input, level: input.level ?? 0 });
  try {
    const cables = await db
      .from("cables")
      .insert(plan.cables.map((c, i) => ({ silo_id: siloId, label: c.label, position: i })))
      .select("id, position");
    if (cables.error) throw cables.error;
    const points = await db.from("points").insert(
      (cables.data as { id: string; position: number }[]).flatMap((c) =>
        plan.cables[c.position].points.map((p, i) => ({ silo_id: siloId, cable_id: c.id, height_m: p.height, code: `${code.slice(5).toUpperCase()}-C${c.position + 1}-P${i + 1}` })),
      ),
    );
    if (points.error) throw points.error;
  } catch (e) {
    await db.from("silos").delete().eq("id", siloId);
    throw new Error(friendlyError(e, "Não deu para criar os cabos do silo. Nada foi gravado."));
  }

  const level = Math.min(input.level ?? 0, input.height);
  const state = level > 0 ? (input.state && input.state !== "vazio" ? input.state : "armazenando") : "vazio";
  siloStore.set((all) => ({ ...all, [code]: { state, level, aerating: false, care: {} } }));
  log({ siloId: code, kind: "estado", text: `Silo criado: ${input.name}, ${input.grain}, ${input.capacityT.toLocaleString("pt-BR")} t` });
  await refreshReadings();
}

/** nome, grão e medidas; cabos e sensores não mudam (é instalação) */
export async function updateSiloData(id: string, patch: SiloEdit): Promise<void> {
  if (!isLive()) {
    editSilo(id, patch);
    return;
  }
  const { db } = client();
  const { data, error } = await db
    .from("silos")
    .update({ name: patch.name, grain: patch.grain, capacity_t: patch.capacityT, height_m: patch.height, diameter_m: patch.diameter })
    .eq("id", await rowId(id))
    .select("name");
  if (error) throw new Error(friendlyError(error, "Não deu para salvar o silo."));
  // a regra do banco não dá erro quando a conta só pode ver: simplesmente não muda nenhuma linha
  if (!data?.length) throw new Error("Sua conta não tem permissão para isso nesta fazenda.");
  log({ siloId: id, kind: "estado", text: `Dados do silo atualizados: ${patch.name ?? currentSilos.find((s) => s.id === id)?.name ?? id}` });
  await refreshReadings();
}

/** apaga o silo com cabos, sensores e leituras */
export async function deleteSilo(id: string): Promise<void> {
  if (!isLive()) {
    removeSilo(id);
    return;
  }
  const name = currentSilos.find((s) => s.id === id)?.name ?? id;
  const { db } = client();
  const { data, error } = await db.from("silos").delete().eq("id", await rowId(id)).select("id");
  if (error) throw new Error(friendlyError(error, "Não deu para remover o silo."));
  if (!data?.length) throw new Error("Sua conta não tem permissão para isso nesta fazenda.");
  siloStore.set((all) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== id)));
  log({ kind: "estado", text: `Silo removido: ${name}` });
  await refreshReadings();
}
