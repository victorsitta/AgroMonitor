# Colocar o AgroMonitor no Supabase (painel, sem programar)

**Mais fácil:** rode `npm run db:colar` e abra `supabase/colar/ABRIR.html` no navegador. É este mesmo
passo a passo, com botão de copiar em cada SQL, função e chave.

Esta pasta tem tudo o que vai no projeto do Supabase: os SQL (tabelas, regras, a fazenda de exemplo
a central de admin e a simulação) e as quatro funções. É só colar no painel, na ordem abaixo. Leva uns 15 minutos.

Com isso, a plataforma na internet deixa de mostrar dados inventados pelo navegador: tudo o que
aparece vem do banco. A Fazenda Santa Luzia (silos, cargas, agenda, diário…) nasce no banco e a
"central de mentira" roda dentro dele, gerando leituras novas a cada 5 minutos, sozinha.

Os arquivos daqui são GERADOS pelo `npm run db:colar` a partir de `supabase/0N_*.sql` e
`supabase/functions/`. Não edite aqui: edite os originais e gere de novo.

## 0. O que você precisa ter

- Um projeto no [supabase.com](https://supabase.com) (plano gratuito serve; região **São Paulo**).
- Em **Project Settings › API**, anote: **Project URL** (`https://xxxx.supabase.co`) e a chave **publishable** (`sb_publishable_…`).
- **Opcional, só para e-mail de verdade:** uma conta no [Resend](https://resend.com) com um domínio
  verificado e a chave da API (`re_…`). Sem isso tudo funciona igual; os e-mails ficam marcados como
  "simulado" em Configurações › E-mails.

## 1. Ligar as extensões (antes de qualquer SQL)

No painel: **Database › Extensions**. Procure e ligue (botão verde):

| Extensão | Para quê | Obrigatório? |
| --- | --- | --- |
| `pg_cron` | roda a simulação a cada 5 min e o relógio dos avisos de hora em hora | **Sim** (sem ela a simulação não anda sozinha) |
| `pg_net` | o relógio dos avisos chama a função `notify` | Só se quiser e-mail de aviso automático |

`pgcrypto` já vem ligada. Em **Database › Replication** (ou Realtime), a publicação `supabase_realtime`
já existe; o SQL adiciona as tabelas nela sozinho.

## 2. Colar o SQL

**SQL Editor › New query.** Abra o arquivo **`01_tudo.sql`**, copie TUDO, cole e aperte **Run**.
Leva alguns segundos. No fim aparecem avisos (`NOTICE`) dizendo o que foi criado: a conta de exemplo,
a fazenda, a simulação agendada. Avisos em amarelo são normais; só **erro em vermelho** é problema.

Prefere passo a passo? Rode os arquivos de **`separados/`** um por vez, na ordem dos números:

| Ordem | Arquivo | O que faz |
| --- | --- | --- |
| 1 | `1_schema.sql` | tabelas, regras de acesso (RLS), funções de consulta, realtime |
| 2 | `2_motorista.sql` | área do motorista: link da carga, etapas, posição do caminhão |
| 3 | `3_emails.sql` | registro dos e-mails e o relógio dos avisos (precisa de `pg_cron` + `pg_net`) |
| 4 | `4_admin.sql` | a central de admin: quem é admin, a regra que deixa o admin ver todas as fazendas e as ações dela |
| 5 | `5_dados_de_exemplo.sql` | a conta **demo@exemplo.com** (com senha sorteada), a Fazenda Santa Luzia, 6 silos, cabos, pontos, 3 dias de leituras |
| 6 | `6_estado_de_exemplo.sql` | o resto da fazenda de exemplo: configurações, contatos, estoque, motoristas, contratos, cargas, agenda, diário, links do motorista, e-mails |
| 7 | `7_simulacao.sql` | a central de mentira dentro do banco: `simulate_tick()` a cada 5 minutos para a fazenda demo |
| 8 | `8_historico.sql` | as consultas do passado do ar, da umidade e do CO₂ (gráficos do Histórico) |

**Cole uma vez só.** Se as tabelas já existirem, o SQL para com um aviso e não muda nada: os dados dos
clientes ficam como estão. O passo 6 pode ser repetido: ele recoloca a fazenda de exemplo
"como nova", com as datas em volta de hoje.

**Quer a fazenda na SUA conta, em vez da demo?** Antes de rodar o passo 5, troque
`v_email := 'demo@exemplo.com'` pelo seu e-mail (e a senha). Se a conta ainda não existir, ela é
criada com essa senha; se já existir, a fazenda só é ligada a ela.

**Já tinha colado uma versão sem a central de admin?** Não rode o `01_tudo.sql` de novo: rode só
`separados/4_admin.sql` e depois `separados/6_estado_de_exemplo.sql`.

**Já instalou e quer só atualizar os dados simulados?** Cole `separados/extra_dados_simulados.sql`. Ele traz as
consultas do histórico e refaz a Fazenda Santa Luzia (30 dias de leituras, cargas, contratos, agenda, avisos e
e-mails) em volta de hoje. Pode rodar de novo quando quiser; não toca nas fazendas dos clientes.

## 2b. Seu acesso de admin

O SQL **não** cria nenhum admin. No **SQL Editor**, troque os dois valores e rode:

```sql
select public.admin_bootstrap('seu@email.com.br', 'sua-senha-forte');
```

Se a conta não existe, ela é criada já confirmada. Se já existe, a **senha é trocada** pela que você
escreveu. Depois apague essa consulta do editor, para a senha não ficar guardada no histórico. Entre
no site com esse e-mail e abra **`/admin`**.

O admin vê e muda os dados de **todas** as fazendas: use uma senha só sua. Para dar acesso a outra
pessoa, use a tela Sistema da central de admin (a pessoa precisa ter conta).

## 3. Criar as quatro funções (Edge Functions)

No painel: **Edge Functions › Deploy a new function › Via Editor**. Para cada arquivo de **`functions/`**:

1. Nome da função: exatamente o nome do arquivo sem `.ts` (`ingest`, `send-email`, `notify`, `admin`).
2. Apague o código de exemplo do editor, cole o arquivo inteiro e clique em **Deploy**.
3. Depois, em **Edge Functions › (a função) › Details**, ajuste **Verify JWT**:

| Função | Verify JWT | Por quê |
| --- | --- | --- |
| `ingest` | **Desligado** | a central manda a chave do silo (`x-device-key`), não um login |
| `send-email` | **Desligado** | a função confere o login por dentro |
| `notify` | **Desligado** | é o relógio (`pg_cron`) que chama, com a chave de serviço |
| `admin` | **Desligado** | a função confere por dentro o login e se você é admin |

São as quatro desligadas de propósito: projetos novos assinam o login num formato novo, que essa
conferência do painel pode recusar. Nenhuma função fica aberta: cada uma confere quem chamou.

Cada arquivo tem no topo um comentário repetindo isso.

## 4. Segredos das funções

**Edge Functions › Secrets** (ou Project Settings › Edge Functions). Adicione:

| Segredo | Valor | Obrigatório? |
| --- | --- | --- |
| `APP_URL` | o endereço do site (ex.: `https://agromonitor.pages.dev`), sem barra no fim | Sim (vai nos links dos e-mails e nos convites de cliente) |
| `RESEND_API_KEY` | a chave do Resend (`re_…`) | Não: sem ela os e-mails ficam como "simulado" |
| `EMAIL_FROM` | `AgroMonitor <avisos@seudominio.com.br>` (domínio verificado no Resend) | Só com Resend |
| `CRON_SECRET` | uma senha longa qualquer (ex.: 32 letras e números) | Não: só se for chamar `notify` por fora do banco |
| `INGEST_SECRET` | uma senha longa; a central também manda no header `x-ingest-secret` | Não: proteção extra para a central de verdade |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` o Supabase já põe sozinho.

**Relógio dos avisos por e-mail (opcional).** O passo 3 do SQL só agenda o relógio se achar dois
segredos no **Vault** (Project Settings › Vault › Add new secret): `project_url` = a Project URL e
`service_role_key` = a chave **service_role** (Project Settings › API, a secreta). Guarde os dois e
rode `separados/extra_relogio_dos_avisos.sql`: ele agenda `notify` para todo começo de hora.

## 5. As duas variáveis do site (Cloudflare)

**Só depois dos passos 2, 2b e 3.** Com elas o site passa a usar o banco; se ele estiver vazio, ninguém consegue usar.

**Workers & Pages › agromonitor › Settings › Build › Variables and secrets** (são usadas na hora de montar o site):

| Variável | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | a Project URL (`https://xxxx.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | a chave **publishable** (`sb_publishable_…`) |

Depois faça um novo deploy (Deployments › Retry deployment ou um push). No computador, as mesmas
duas linhas no `.env.local` (o `npm run db:env` escreve as do banco local).

Em **Authentication › URL Configuration** coloque o endereço do site em **Site URL** e nos
**Redirect URLs** (e `http://localhost:8080` para testar no computador).

## 6. Conferir

1. Entre no site com o seu login de admin (passo 2b) e abra **`/admin`**. Em Fazendas, escolha a
   Fazenda Santa Luzia e clique em **Ver como cliente**: silos, cargas, agenda e diário vêm do banco.
2. **Configurações › Conexão da central**: aparece a central (falou há poucos minutos, bateria,
   sinal) e a chave de cada silo. Espere 5 minutos: a hora da última leitura anda sozinha.
3. No **SQL Editor**, `select * from cron.job;` mostra `agromonitor-simulacao` ativo. Para uma
   rodada na hora: `select public.simulate_tick();` (devolve quantas leituras gravou).
4. **Configurações › E-mails › Mandar teste**: sem Resend, aparece como "simulado" na lista; com
   Resend, chega na caixa de entrada.


## O que é opcional e o que não é

- **Não é opcional:** passos 1 (`pg_cron`), 2 (SQL inteiro), 3 (as quatro funções) e 5 (variáveis do site).
- **Opcional:** e-mail de verdade (Resend + `EMAIL_FROM`), o relógio dos avisos (Vault + `pg_net`),
  `CRON_SECRET`, `INGEST_SECRET`, WhatsApp/SMS (segredos `WHATSAPP_*` e `TWILIO_*`, ver o topo de `functions/notify.ts`).
- **Para tirar a simulação** quando a central de verdade estiver instalada: `update public.farms set demo = false;`
  (ou `select cron.unschedule('agromonitor-simulacao');` para desligar de vez).

## Se der errado

- *"Este projeto já tem as tabelas do AgroMonitor"*: já está instalado, e nada foi mudado. Não apague as tabelas para tentar de novo: nelas ficam os dados dos clientes.
- *"Fazenda … não encontrada"* no passo 6: o passo 5 não rodou (ou o nome da fazenda foi trocado; ajuste `p_farm_name` no fim do arquivo).
- *"pg_cron não pôde ser ligado"*: volte ao passo 1, ligue a extensão e rode `7_simulacao.sql` de novo.
- A plataforma mostra "As tabelas ainda não existem": o SQL não rodou neste projeto, ou as variáveis do site apontam para outro.
- Entrou e está tudo vazio: a conta que entrou não é membro de nenhuma fazenda. Pela central de admin,
  abra a fazenda e adicione o e-mail na equipe.
