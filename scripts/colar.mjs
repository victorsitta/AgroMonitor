#!/usr/bin/env node
/**
 * Monta `supabase/colar/`: o pacote para colar no painel do Supabase, gerado a partir dos originais
 * (para nunca divergir deles). Sem dependências além do TypeScript que já está no projeto.
 *
 *   npm run db:colar
 *
 * Saída:
 *   supabase/colar/01_tudo.sql           todos os SQL na ordem certa, com separadores (um colar só)
 *   supabase/colar/separados/N_nome.sql  os mesmos, um por arquivo, numerados na ordem de rodar
 *   supabase/colar/functions/<nome>.ts   cada Edge Function num arquivo só (o _shared/ entra inline),
 *                                        com um cabeçalho dizendo o nome e se "Verify JWT" fica desligado
 * O LEIA-ME.md da pasta é escrito à mão e não é tocado aqui.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { buildPage } from "./colar-pagina.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUPA = path.join(ROOT, "supabase");
const OUT = path.join(SUPA, "colar");

/** ordem de execução no SQL Editor (não é a ordem numérica dos arquivos) */
const SQL_ORDER = ["01_schema.sql", "03_motorista.sql", "04_emails.sql", "07_admin.sql", "02_dados_de_exemplo.sql", "05_estado_de_exemplo.sql", "06_simulacao.sql", "09_historico.sql"];

/** as funções e o que cada uma precisa no painel */
const FUNCTIONS = [
  {
    name: "ingest",
    verifyJwt: false,
    why: "a central manda a chave do silo (x-device-key), não um login",
    secrets: ["INGEST_SECRET (opcional)"],
  },
  {
    name: "send-email",
    verifyJwt: false,
    why: "a função confere o login por dentro; a conferência do painel pode recusar os logins no formato novo (ES256)",
    secrets: ["RESEND_API_KEY (sem ela o e-mail fica como simulado)", "EMAIL_FROM", "APP_URL"],
  },
  {
    name: "notify",
    verifyJwt: false,
    why: "é chamada pelo relógio (pg_cron) com a chave de serviço ou x-cron-secret",
    secrets: ["RESEND_API_KEY", "EMAIL_FROM", "APP_URL", "CRON_SECRET", "WHATSAPP_TOKEN / WHATSAPP_PHONE_ID (opcionais)", "TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM (opcionais)"],
  },
  {
    name: "admin",
    verifyJwt: false,
    why: "a função confere por dentro o login e se você é admin; a conferência do painel pode recusar os logins no formato novo (ES256)",
    secrets: ["APP_URL", "RESEND_API_KEY (só para o e-mail de teste sair de verdade)", "EMAIL_FROM"],
  },
];

const read = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const write = (p, body) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body, "utf8");
  return path.relative(ROOT, p);
};
const stamp = new Date().toISOString().slice(0, 10);

/* ---------- SQL ---------- */

/** arquivos que criam tabelas: se a tabela já existe, o pacote para antes de mexer em qualquer coisa */
const GUARD = { "01_schema.sql": "farms", "03_motorista.sql": "load_links", "04_emails.sql": "email_log" };

/**
 * No computador os arquivos apagam e recriam as tabelas; na internet isso levaria embora os dados dos clientes.
 * Aqui saem todos os "drop table" e entra a trava.
 */
function safeForCloud(file, body) {
  const table = GUARD[file];
  const kept = body.replace(/^drop table .*;[ \t]*$\n?/gim, "").replace("Pode rodar de novo: apaga e recria tudo o que é nosso.", "Só roda uma vez: se já estiver instalado, para sem mudar nada.");
  if (/^\s*(drop table|truncate)\b/im.test(kept)) throw new Error(`supabase/${file} apaga tabela: não pode ir no pacote.`);
  if (!table) return kept;
  return [
    `do $$ begin`,
    `  if to_regclass('public.${table}') is not null then`,
    `    raise exception 'Este projeto já tem as tabelas do AgroMonitor (${table}). Nada foi mudado. Veja o LEIA-ME antes de rodar de novo.';`,
    `  end if;`,
    `end $$;`,
    ``,
    kept,
  ].join("\n");
}

function buildSql() {
  const written = [];
  const parts = [];
  SQL_ORDER.forEach((file, i) => {
    const full = path.join(SUPA, file);
    if (!fs.existsSync(full)) throw new Error(`Falta supabase/${file}. Gere o 05 com npm run db:seed-estado.`);
    // o pacote vai para um projeto na internet: a conta demo nasce com senha sorteada, que ninguém conhece
    const body = safeForCloud(file, read(full).trim())
      .replace("v_password  text := 'agromonitor123';", "v_password  text := encode(extensions.gen_random_bytes(24), 'hex');")
      .replace("demo@exemplo.com / agromonitor123 (se não existir)", "demo@exemplo.com com senha sorteada (se não existir)")
      .replace("raise notice 'Conta de exemplo criada: % (senha: %)', v_email, v_password;", "raise notice 'Conta de exemplo criada: % (senha sorteada: veja a fazenda pela central de admin)', v_email;");
    if (body.includes("agromonitor123")) throw new Error(`supabase/${file} ainda tem a senha de exemplo: ela não pode ir no pacote.`);
    const step = i + 1;
    const title = file.slice(3, -4);
    const bar = "-".repeat(96);
    parts.push([`-- ${bar}`, `-- PASSO ${step} de ${SQL_ORDER.length} · supabase/${file}`, `-- ${bar}`, "", body, ""].join("\n"));
    written.push(write(path.join(OUT, "separados", `${step}_${title}.sql`), `-- PASSO ${step} de ${SQL_ORDER.length} · copiado de supabase/${file} por scripts/colar.mjs em ${stamp}. Edite o original.\n\n${body}\n`));
  });
  // o relógio dos avisos sozinho: é o único pedaço que se roda outra vez (depois de guardar os segredos no Vault)
  const mails = read(path.join(SUPA, "04_emails.sql"));
  const from = mails.indexOf("-- ---------- o relógio:");
  if (from < 0) throw new Error("não achei o relógio dos avisos em supabase/04_emails.sql");
  written.push(write(path.join(OUT, "separados", "extra_relogio_dos_avisos.sql"), `-- Pode rodar quantas vezes quiser: só agenda (ou reagenda) o relógio dos avisos. Não apaga nada.\n\n${mails.slice(from).trim()}\n`));
  // só os dados simulados: para quem já instalou o pacote e quer a fazenda de exemplo completa. Não cria nem apaga tabela.
  const demo = ["09_historico.sql", "05_estado_de_exemplo.sql", "06_simulacao.sql"].map((f) => safeForCloud(f, read(path.join(SUPA, f)).trim()));
  written.push(
    write(
      path.join(OUT, "separados", "extra_dados_simulados.sql"),
      [
        `-- AgroMonitor · atualização: histórico do ar e dados simulados da fazenda de exemplo · gerado por scripts/colar.mjs em ${stamp}.`,
        `-- Para quem JÁ colou o 01_tudo.sql. Pode rodar quantas vezes quiser: refaz só a "Fazenda Santa Luzia" (cargas,`,
        `-- contratos, motoristas, agenda, estoque, diário, avisos, e-mails e 30 dias de leituras) com datas em volta de hoje.`,
        `-- O que foi mudado à mão nessa fazenda de exemplo volta ao começo. As fazendas dos clientes não são tocadas.`,
        "",
        ...demo,
        "",
      ].join("\n"),
    ),
  );
  const header = [
    `-- AgroMonitor · TUDO num colar só · gerado por scripts/colar.mjs (npm run db:colar) em ${stamp}. Edite os originais em supabase/0N_*.sql.`,
    `-- Cole inteiro no SQL Editor do projeto (ou rode os arquivos de supabase/colar/separados/ um por vez, na ordem).`,
    `-- Antes: Database › Extensions › ligar pg_cron e pg_net. Roda uma vez só: se já estiver instalado, para sem mudar nada.`,
    `-- Ordem: ${SQL_ORDER.map((f, i) => `${i + 1}. ${f}`).join(" · ")}`,
    "",
    "",
  ].join("\n");
  written.unshift(write(path.join(OUT, "01_tudo.sql"), header + parts.join("\n")));
  return written;
}

/* ---------- Edge Functions ---------- */

const SHARED_DIR = path.join(SUPA, "functions", "_shared");
/** quem depende de quem dentro do _shared (mailer usa emailTemplates) */
const SHARED_ORDER = ["emailTemplates", "mailer"];

/** nomes declarados no nível de cima de um arquivo TS (valores e tipos), para achar colisões */
function topLevelNames(code, fileName) {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const names = new Set();
  const add = (n) => n && ts.isIdentifier(n) && names.add(n.text);
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach((d) => add(d.name));
    else if (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) add(st.name);
    else if (ts.isImportDeclaration(st) && st.importClause) {
      add(st.importClause.name);
      const nb = st.importClause.namedBindings;
      if (nb && ts.isNamedImports(nb)) nb.elements.forEach((e) => add(e.name));
      else if (nb && ts.isNamespaceImport(nb)) add(nb.name);
    }
  }
  return names;
}

/** troca um identificador no código inteiro, sem pegar `obj.nome` nem partes de outras palavras */
const renameIdent = (code, from, to) => code.replace(new RegExp(`(?<![\\w$.])${from}(?![\\w$])`, "g"), to);

/** nome importado → de onde, no nível de cima de um arquivo */
function importedFrom(code, fileName) {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const out = new Map();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause) continue;
    const from = st.moduleSpecifier.text;
    if (st.importClause.name) out.set(st.importClause.name.text, from);
    const nb = st.importClause.namedBindings;
    if (nb && ts.isNamedImports(nb)) nb.elements.forEach((e) => out.set(e.name.text, from));
  }
  return out;
}

/** tira estes nomes dos imports do código (o mesmo import já existe na função); import que fica vazio some */
function stripImports(code, names) {
  const sf = ts.createSourceFile("x.ts", code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const edits = [];
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause) continue;
    const nb = st.importClause.namedBindings;
    if (!nb || !ts.isNamedImports(nb)) continue;
    const keep = nb.elements.filter((e) => !names.has(e.name.text));
    if (keep.length === nb.elements.length) continue;
    const typeOnly = st.importClause.isTypeOnly ? "type " : "";
    const text = keep.length ? `import ${typeOnly}{ ${keep.map((e) => e.getText(sf)).join(", ")} } from ${st.moduleSpecifier.getText(sf)};` : "";
    edits.push({ start: st.getStart(sf), end: st.getEnd(), text });
  }
  for (const e of edits.reverse()) code = code.slice(0, e.start) + e.text + code.slice(e.end);
  return code;
}

function inlineFunction(fn) {
  const file = path.join(SUPA, "functions", fn.name, "index.ts");
  let main = read(file);

  // tira os imports do _shared e anota quais módulos entram
  const needed = new Set();
  main = main.replace(/^import[^;]*?from\s+"\.\.\/_shared\/([\w-]+)\.ts";[ \t]*\n?/gm, (_, mod) => {
    needed.add(mod);
    return "";
  });
  if (needed.has("mailer")) needed.add("emailTemplates");
  const mods = SHARED_ORDER.filter((m) => needed.has(m));

  let shared = "";
  for (const m of mods) {
    let code = read(path.join(SHARED_DIR, `${m}.ts`));
    // imports entre módulos do _shared também somem (o outro módulo está logo acima)
    code = code.replace(/^import[^;]*?from\s+"\.\/[\w-]+\.ts";[ \t]*\n?/gm, "");
    shared += `\n// ============ inline de supabase/functions/_shared/${m}.ts ============\n${code.trim()}\n`;
  }

  // colisão de nome entre o que a função declara e o que veio do _shared: se os dois importam a
  // mesma coisa do mesmo lugar, o import repetido do _shared some; senão, a função é renomeada
  const renamed = [];
  if (shared) {
    const sharedNames = topLevelNames(shared, "shared.ts");
    const mainNames = topLevelNames(main, "main.ts");
    const mainImports = importedFrom(main, "main.ts");
    const sharedImports = importedFrom(shared, "shared.ts");
    const dupImports = new Set();
    for (const n of mainNames) {
      if (!sharedNames.has(n)) continue;
      if (mainImports.has(n) && sharedImports.get(n) === mainImports.get(n)) {
        dupImports.add(n);
        continue;
      }
      const to = `${n}_local`;
      if (mainNames.has(to) || sharedNames.has(to)) throw new Error(`${fn.name}: não deu para renomear ${n} (já existe ${to})`);
      main = renameIdent(main, n, to);
      renamed.push(`${n} → ${to}`);
    }
    if (dupImports.size) shared = stripImports(shared, dupImports);
  }

  // imports da própria função ficam em cima; o _shared entra logo depois; o resto segue
  const lines = main.split("\n");
  let cut = 0;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(\/\/|$)/.test(lines[i]) || /^import\b/.test(lines[i])) cut = i + 1;
    else break;
  }
  const head = lines.slice(0, cut).join("\n").trimEnd();
  const rest = lines.slice(cut).join("\n").trim();

  const banner = [
    `// =====================================================================================================`,
    `// AgroMonitor · Edge Function "${fn.name}" · ARQUIVO ÚNICO para colar no painel do Supabase`,
    `// (Edge Functions › Deploy a new function › Via Editor · nome: ${fn.name})`,
    `// Verify JWT: ${fn.verifyJwt ? "LIGADO (padrão)" : "DESLIGADO"} · ${fn.why}`,
    `// Secrets (Edge Functions › Secrets): ${fn.secrets.join(", ")}`,
    `// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta sozinho.`,
    `// Gerado por scripts/colar.mjs (npm run db:colar) em ${stamp} a partir de supabase/functions/${fn.name}/index.ts`,
    `// ${shared ? `+ _shared/${mods.join(".ts, _shared/")}.ts` : "(sem _shared)"}. Edite os originais, não este arquivo.`,
    renamed.length ? `// Renomeado aqui para não bater com o _shared: ${renamed.join(", ")}` : null,
    `// =====================================================================================================`,
  ]
    .filter(Boolean)
    .join("\n");

  const out = `${banner}\n${head}\n${shared}\n// ============ a função ============\n${rest}\n`;
  check(fn.name, out);
  return write(path.join(OUT, "functions", `${fn.name}.ts`), out);
}

/** confere que o arquivo montado é TypeScript válido e não tem nome declarado duas vezes */
function check(name, code) {
  const result = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  const errors = (result.diagnostics ?? []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    const msg = errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")).join("\n");
    throw new Error(`${name}: o arquivo montado não é TypeScript válido:\n${msg}`);
  }
  const sf = ts.createSourceFile(`${name}.ts`, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const seen = new Map();
  const dup = [];
  const note = (n, kind) => {
    if (!n || !ts.isIdentifier(n)) return;
    const prev = seen.get(n.text);
    // interface + const com o mesmo nome é permitido em TS (espaços diferentes); valor duas vezes não
    if (prev && (prev === "value" || kind === "value") && prev === kind) dup.push(n.text);
    seen.set(n.text, kind);
  };
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach((d) => note(d.name, "value"));
    else if (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) note(st.name, "value");
    else if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st)) note(st.name, "type");
    else if (ts.isImportDeclaration(st) && st.importClause) {
      const nb = st.importClause.namedBindings;
      if (nb && ts.isNamedImports(nb)) nb.elements.forEach((e) => note(e.name, st.importClause.isTypeOnly || e.isTypeOnly ? "type" : "value"));
    }
  }
  if (dup.length) throw new Error(`${name}: nome declarado duas vezes no arquivo montado: ${[...new Set(dup)].join(", ")}`);
}

/* ---------- roda ---------- */

fs.mkdirSync(OUT, { recursive: true });
// limpa o que é gerado (o LEIA-ME fica)
for (const dir of ["separados", "functions"]) fs.rmSync(path.join(OUT, dir), { recursive: true, force: true });
const written = [...buildSql(), ...FUNCTIONS.map(inlineFunction)];
written.unshift(buildPage({ root: ROOT, out: OUT, functions: FUNCTIONS }));
console.log("Pacote para colar pronto em supabase/colar/:");
for (const w of written) console.log("  •", w);
if (!fs.existsSync(path.join(OUT, "LEIA-ME.md"))) console.log("  (falta o LEIA-ME.md: ele é escrito à mão)");
