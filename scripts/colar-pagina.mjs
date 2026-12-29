/**
 * supabase/colar/ABRIR.html: o pacote inteiro numa página com botão de copiar em cada pedaço.
 * Chamado pelo scripts/colar.mjs. Fica só no computador (está no .gitignore): traz o endereço do projeto,
 * lido de `.env.nuvem.local`. Nenhuma chave secreta entra aqui.
 */
import fs from "node:fs";
import path from "node:path";

const readEnv = (file) => {
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^(\w+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
};

export function buildPage({ root, out, functions }) {
  const env = readEnv(path.join(root, ".env.nuvem.local"));
  const url = env.VITE_SUPABASE_URL || "";
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
  const ref = /^https:\/\/([a-z0-9]+)\.supabase\.co$/.exec(url)?.[1] || "";
  const panel = (p) => (ref ? `https://supabase.com/dashboard/project/${ref}/${p}` : "https://supabase.com/dashboard");
  const file = (p) => fs.readFileSync(path.join(out, p), "utf8");
  const codes = { sql: file("01_tudo.sql"), relogio: file("separados/extra_relogio_dos_avisos.sql") };
  for (const f of functions) codes[`fn-${f.name}`] = file(`functions/${f.name}.ts`);
  const WHAT = {
    ingest: "Recebe as leituras da central de cada silo.",
    "send-email": "Manda os e-mails da plataforma (teste, convite, avisos).",
    notify: "De hora em hora, procura avisos novos e manda por e-mail.",
    admin: "Central de admin: criar cliente, trocar senha, link de convite.",
  };
  const lines = (c) => c.split("\n").length.toLocaleString("pt-BR");
  const copy = (id, label = "Copiar") => `<button class="copy" data-code="${id}">${label}</button>`;
  const row = (name, value, note, { edit, ph = "" } = {}) =>
    `<div class="kv"><div class="k"><code>${name}</code><button class="copy soft" data-text="${name}">Copiar nome</button></div><div class="v">${
      edit ? `<input data-field="${name}" placeholder="${ph}" value="${value}" autocomplete="off" spellcheck="false" aria-label="${name}">` : `<code class="val">${value || "falta preencher"}</code>`
    }<button class="copy" ${edit ? `data-input="${name}"` : `data-text="${value}"`}>Copiar valor</button></div><p>${note}</p></div>`;
  const step = (n, title, link, linkText, body) =>
    `<section id="p${n}"><header><label><input type="checkbox" data-done="${n}"><span class="n">${n}</span><h2>${title}</h2></label>${link ? `<a href="${link}" target="_blank" rel="noopener">${linkText}</a>` : ""}</header><div class="body">${body}</div></section>`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AgroMonitor: colar no Supabase</title>
<style>
:root{--g:#1f7a4d;--gd:#155c39;--line:#1f7a4d59;--ink:#1c2620;--mut:#5b6a61;--bg:#f4f7f5}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,"Segoe UI",sans-serif}
main{max-width:860px;margin:0 auto;padding:28px 16px 64px}h1{margin:0;font-size:25px;letter-spacing:-.02em}.lead{margin:4px 0 18px;color:var(--mut)}
section{background:#fff;border:1px solid var(--line);border-radius:12px;margin:0 0 14px;overflow:hidden}
section>header{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:10px 14px;background:#1f7a4d0d;border-bottom:2px solid var(--g)}
header label{display:flex;align-items:center;gap:10px;cursor:pointer}header input{width:18px;height:18px;accent-color:var(--g)}
.n{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:var(--g);color:#fff;font-weight:700;font-size:14px}h2{margin:0;font-size:17px}
a{color:var(--g);font-weight:600}.body{padding:14px}.body>p{margin:0 0 10px}.body>p:last-child{margin-bottom:0}
button{font:600 13px system-ui,"Segoe UI",sans-serif;border-radius:8px;padding:8px 13px;cursor:pointer;border:1px solid var(--gd);background:var(--g);color:#fff;white-space:nowrap}
button:hover{background:var(--gd)}button.soft{background:#fff;color:var(--g);border-color:var(--line);padding:3px 9px;font-size:12px}button.soft:hover{background:#1f7a4d14}
button.ok{background:#0b5!important;border-color:#0a4!important;color:#fff!important}button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #1f7a4d66;outline-offset:1px}
code{font:13px ui-monospace,Consolas,monospace}.kv,.fn{border-top:1px solid var(--line);padding:12px 0}.kv:first-of-type,.fn:first-of-type{border-top:0;padding-top:2px}.kv:last-child,.fn:last-child{padding-bottom:0}
.k,.v,.fnh{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.k code,.fnh code{font-weight:700;font-size:14px}.v{margin:6px 0 4px}.v .val,.v input{flex:1 1 260px;min-width:0;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;overflow-wrap:anywhere}
input:not([type=checkbox]){font:14px ui-monospace,Consolas,monospace;color:var(--ink);width:100%}.kv p,.fn p{margin:4px 0 0;color:var(--mut);font-size:13.5px}
.fnh .copy:not(.soft){margin-left:auto}details{margin-top:8px}summary{cursor:pointer;color:var(--g);font-size:13.5px;font-weight:600}pre{margin:8px 0 0;max-height:320px;overflow:auto;background:#14201a;color:#dfeee5;border-radius:8px;padding:12px;font:12px/1.5 ui-monospace,Consolas,monospace}
.warn{background:#fff6dd;border:1px solid #e5c469;border-radius:8px;padding:9px 12px}.conta{margin:0 0 14px}.grid{display:grid;gap:10px;grid-template-columns:1fr 1fr;margin-bottom:10px}.grid label{font-size:13px;color:var(--mut)}.grid input{margin-top:3px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px}
@media(max-width:560px){.grid{grid-template-columns:1fr}.fnh .copy:not(.soft){margin-left:0}}
</style></head><body><main>
<h1>Colar o AgroMonitor no Supabase</h1>
<p class="lead">Faça na ordem. Marque cada passo quando terminar.${ref ? ` Projeto: <code>${ref}</code>` : ""}</p>
<p class="warn conta"><b>Antes de abrir os links:</b> entre com as suas contas pessoais do Supabase e do Cloudflare, onde estão este projeto e o site. Não é a conta usada no Claude.</p>
${step(1, "Ligar as extensões", panel("database/extensions"), "Abrir Extensions", `<p>Procure e ligue as duas: <code>pg_cron</code> <button class="copy soft" data-text="pg_cron">Copiar</button> e <code>pg_net</code> <button class="copy soft" data-text="pg_net">Copiar</button></p>`)}
${step(2, "Colar o SQL", panel("sql/new"), "Abrir SQL Editor", `<p>Copie, cole no editor vazio e aperte <b>Run</b>. É um arquivo só, com ${lines(codes.sql)} linhas. Rode uma vez.</p><p>${copy("sql", "Copiar o SQL inteiro")}</p><details><summary>Ver o SQL</summary><pre data-pre="sql"></pre></details>`)}
${step(3, "Criar o seu login de admin", panel("sql/new"), "Abrir SQL Editor", `<p>Preencha, copie e rode numa consulta nova. O que você digitar não sai desta página e não fica salvo.</p><div class="grid"><label>Seu e-mail<input id="ae" type="email" autocomplete="off" placeholder="seu@email.com.br"></label><label>Senha (8 letras ou mais)<input id="ap" type="password" autocomplete="new-password"></label></div><p><button id="ab">Copiar o comando do login</button> <span id="am" role="status"></span></p><p>Depois de rodar, apague a consulta do editor, porque a senha aparece nela.</p>`)}
${step(4, "Criar as quatro funções", panel("functions"), "Abrir Edge Functions", `<p>Para cada uma: <b>Deploy a new function › Via Editor</b>, apague o código de exemplo, cole o nome e o código, e clique em <b>Deploy</b>.</p><p class="warn">Em cada função, abra <b>Details</b> e deixe <b>Verify JWT desligado</b>. A própria função confere quem chamou.</p>${functions.map((f) => `<div class="fn"><div class="fnh"><code>${f.name}</code><button class="copy soft" data-text="${f.name}">Copiar nome</button>${copy(`fn-${f.name}`, "Copiar código")}</div><p>${WHAT[f.name] || ""} ${lines(codes[`fn-${f.name}`])} linhas.</p><details><summary>Ver o código</summary><pre data-pre="fn-${f.name}"></pre></details></div>`).join("")}`)}
${step(5, "Chaves das funções", panel("functions/secrets"), "Abrir Secrets", `<p>Só a primeira é obrigatória. As chaves do próprio Supabase ele já coloca sozinho.</p>${row("APP_URL", "", "<b>Obrigatória.</b> O endereço do seu site, sem barra no fim. Vai nos links dos e-mails e convites.", { edit: true, ph: "https://endereco-do-seu-site" })}${row("RESEND_API_KEY", "", "Opcional. Começa com <code>re_</code> e sai do painel do Resend. Sem ela, os e-mails ficam como simulados.", { edit: true, ph: "re_..." })}${row("EMAIL_FROM", "AgroMonitor &lt;avisos@seudominio.com.br&gt;", "Só com o Resend. Troque pelo seu domínio verificado lá.", { edit: true })}`)}
${step(6, "Endereço do site no login", panel("auth/url-configuration"), "Abrir URL Configuration", `<p>Em <b>Site URL</b>, ponha o endereço do seu site. Em <b>Redirect URLs</b>, adicione o mesmo endereço com <code>/**</code> no fim.</p>`)}
${step(7, "Ligar o site ao banco (por último)", "https://dash.cloudflare.com/?to=/:account/workers-and-pages", "Abrir Cloudflare", `<p class="warn">Só depois dos passos 1 a 6, e quando a versão nova da plataforma estiver no GitHub.</p><p>Abra <b>agromonitor › Settings › Build › Variables and secrets</b> e adicione as duas. Depois publique de novo.</p>${row("VITE_SUPABASE_URL", url, "Endereço do seu projeto.")}${row("VITE_SUPABASE_PUBLISHABLE_KEY", key, "Chave pública: pode ir no site.")}`)}
${step(8, "Avisos automáticos por e-mail (opcional)", panel("settings/vault/secrets"), "Abrir Vault", `<p>Só se for usar o Resend. No Vault, crie os dois segredos abaixo e depois rode o SQL do relógio.</p>${row("project_url", url, "Endereço do seu projeto.")}<div class="kv"><div class="k"><code>service_role_key</code><button class="copy soft" data-text="service_role_key">Copiar nome</button></div><p>O valor é a chave <b>service_role</b>, em Project Settings › API Keys. Ela é secreta: cole só no Vault e não mande para ninguém.</p></div><div class="kv">${copy("relogio", "Copiar o SQL do relógio")}</div>`)}
</main>
<script>
const CODES=${JSON.stringify(codes).replace(/</g, "\\u003c")};
const $=(s)=>document.querySelectorAll(s);
async function put(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;opacity:0";document.body.append(a);a.select();let r=false;try{r=document.execCommand("copy")}catch{}a.remove();return r}}
async function run(b,t){const l=b.dataset.l??=b.textContent;const ok=t&&await put(t);b.textContent=ok?"Copiado":t?"Não copiou":"Preencha antes";b.classList.toggle("ok",!!ok);setTimeout(()=>{b.textContent=l;b.classList.remove("ok")},1600)}
$(".copy").forEach(b=>b.addEventListener("click",()=>run(b,b.dataset.code?CODES[b.dataset.code]:b.dataset.input?document.querySelector('[data-field="'+b.dataset.input+'"]').value.trim():b.dataset.text)));
$("details").forEach(d=>d.addEventListener("toggle",()=>{const p=d.querySelector("pre");if(!p.textContent)p.textContent=CODES[p.dataset.pre]}));
const q=(s)=>"'"+s.replace(/'/g,"''")+"'";
document.getElementById("ab").addEventListener("click",(e)=>{const m=document.getElementById("ae").value.trim(),p=document.getElementById("ap").value,o=document.getElementById("am");if(!/^\\S+@\\S+\\.\\S+$/.test(m)){o.textContent="Confira o e-mail.";return}if(p.length<8){o.textContent="A senha precisa de 8 letras ou mais.";return}o.textContent="";run(e.target,"select public.admin_bootstrap("+q(m)+", "+q(p)+");")});
$("[data-done]").forEach(c=>{const k="colar-"+c.dataset.done;try{c.checked=localStorage.getItem(k)==="1"}catch{}c.addEventListener("change",()=>{try{localStorage.setItem(k,c.checked?"1":"0")}catch{}})});
</script></body></html>`;
  fs.writeFileSync(path.join(out, "ABRIR.html"), html, "utf8");
  return path.relative(root, path.join(out, "ABRIR.html"));
}
