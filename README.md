# **AgroMonitor**
## **IoT Monitoring Platform**
## **ESP32 + Node.js + PostgreSQL + React (Em Desenvolvimento)**
________________________________________
### **1. Visão Geral**
Este projeto implementa uma arquitetura completa de monitoramento IoT, integrando hardware embarcado, backend em Node.js, banco de dados e uma interface web para visualização de dados.
O sistema coleta dados físicos por meio de sensores conectados a um ESP32, envia essas informações para um servidor backend desenvolvido em Node.js, armazena os registros em banco de dados e disponibiliza os dados organizados em uma aplicação web.
O objetivo é demonstrar, de forma prática, a integração entre dispositivos físicos e aplicações web modernas, seguindo uma arquitetura organizada e escalável.

________________________________________

### **2. Arquitetura do Sistema**
- A arquitetura segue o seguinte fluxo:

ESP32 --> Envio de dados via Wi-Fi (HTTP / JSON) --> Backend em Node.js (API REST) --> Banco de Dados --> Aplicação Web (Dashboard)

________________________________________

### **Responsabilidade de cada camada**
**ESP32**
- Coleta dados dos sensores
- Estrutura as informações em formato JSON
- Envia requisições HTTP ao backend

**Backend (Node.js)**
- Recebe dados do dispositivo
- Realiza validação das informações
- Armazena registros no banco de dados
- Disponibiliza endpoints para consulta

**Banco de Dados**
- Armazena histórico de leituras
- Permite consultas por período
- Organiza dados para futuras análises

**Frontend Web**
- Consome a API do backend
- Exibe dados em tempo real
- Mostra status do sistema
- Apresenta histórico de medições

________________________________________

### **3. Problema Abordado**
Sistemas que realizam apenas leitura local de sensores apresentam limitações como:
- Ausência de histórico persistente
- Falta de monitoramento remoto
- Dados brutos sem validação
- Dificuldade de análise comparativa

Este projeto resolve essas limitações ao implementar:
- Centralização de dados
- Persistência estruturada
- Separação de responsabilidades
- Visualização organizada
________________________________________

### **4. Tecnologias Utilizadas**
Hardware
- ESP32 (C++)
- Sensores ambientais (exemplo: temperatura e umidade)
Backend
- Node.js
- Framework para API REST (Express)
Banco de Dados
- PostgreSQL
- Estrutura para armazenamento de leituras
Frontend
- React
- TypeScript
- TailwindCSS
________________________________________

### **5. Funcionalidades Implementadas**
- Coleta automática de dados via ESP32
- Envio periódico para o backend
- Armazenamento em banco de dados
- Consulta de histórico de medições
- Exibição em dashboard web
- Indicadores de status do sistema
- Estrutura preparada para expansão
________________________________________

### **6. Estrutura do Projeto**
/esp32
→ Código para leitura dos sensores e envio via HTTP (JSON)

/backend
→ API REST desenvolvida com Node.js + Express
→ Endpoints para recebimento (POST) e consulta (GET)

/database
→ Script de criação de tabelas e estrutura do PostgreSQL

/web
→ Aplicação React + TypeScript para visualização dos dados
________________________________________

### **7. Conceitos Aplicados**
- Arquitetura em camadas
- Separação de responsabilidades
- Comunicação HTTP entre dispositivo e servidor
- Estruturação de API REST
- Persistência de dados
- Integração entre hardware e software
- Organização de projeto escalável
________________________________________

### **8. Possíveis Evoluções**
- Implementação de autenticação JWT
- Sistema de alertas automáticos
- Dashboard com gráficos analíticos
- Controle de múltiplos dispositivos
- Deploy em ambiente de nuvem
-	Monitoramento em tempo real via WebSocket
________________________________________

### **9. Aplicabilidade**
A arquitetura proposta pode ser aplicada em:
- Monitoramento agrícola
- Controle ambiental
- Automação residencial
- Monitoramento industrial
- Projetos acadêmicos
________________________________________

### **10. Conclusão**
Este projeto demonstra a construção de uma arquitetura IoT completa:
- Dispositivo embarcado
- Backend em Node.js
- Banco de dados
- Interface web moderna

## **A arquitetura adotada segue princípios de organização e escalabilidade, permitindo expansão futura e aplicação em cenários reais.**

________________________________________

### **11. Ligar o banco**

Sem banco, a plataforma roda inteira com dados de exemplo, guardados só no navegador. O banco de verdade é o Supabase (Postgres + login + funções), e dá para ligar de dois jeitos: **no seu computador**, para testar tudo sem gastar nada, ou **na nuvem**, para usar na fazenda. Os dois usam os mesmos arquivos: `supabase/01_schema.sql` (tabelas e regras), `02_dados_de_exemplo.sql` (a Fazenda Santa Luzia: conta, silos, cabos, leituras), `03_motorista.sql` (área do motorista), `04_emails.sql` (e-mails), `05_estado_de_exemplo.sql` (o resto da fazenda de exemplo em `farm_state`: configurações, estoque, cargas, agenda, diário…), `06_simulacao.sql` (a central de mentira dentro do banco) e as funções em `supabase/functions/`.

**Com o banco ligado, o navegador não inventa nada.** Em modo ao vivo cada store começa vazio e mostra só o que está em `farm_state`; se o banco não tem o documento, a tela mostra o estado vazio ("primeiros passos"), e a primeira mudança do produtor é que cria o documento. A lista de silos também passa a ser a da tabela `silos` (com cabos e pontos), não mais os seis do código. Os dados de exemplo ao vivo nascem no banco, pelo `05_estado_de_exemplo.sql`, que é **gerado** dos mesmos seeds do código (`npm run db:seed-estado`, com datas relativas a hoje: rode de novo no banco para "rejuvenescer" a demonstração). A simulação da central (`06_simulacao.sql`) roda no próprio Postgres pelo `pg_cron`, a cada 5 minutos, só nas fazendas com `demo = true`: leituras novas por ponto, o Silo D esquentando até ~34 °C, ar de fora pela hora do dia, central "falando", um sensor mudo de vez em quando, e nunca mais de 30 dias de leituras.

#### O que já está pronto × o que o dono precisa fazer

| Já está pronto | O dono precisa fazer |
| --- | --- |
| Projeto Supabase local versionado (`supabase/config.toml`, migrações, seed) | Instalar o Docker Desktop uma vez (local) |
| `npm run db:start` cria o banco, as tabelas, a fazenda de exemplo e preenche o `.env.local` | Criar o projeto no supabase.com (nuvem) e rodar `link` + `db push` |
| Conta de exemplo `demo@exemplo.com` / `agromonitor123` para entrar sem cadastro | Cadastrar as duas variáveis `VITE_` no Cloudflare |
| Funções `ingest` (central), `send-email` e `notify` compilam e rodam no local | Chave do Resend (`RESEND_API_KEY`) para os e-mails saírem de verdade |
| Simulação da central dentro do banco (`06_simulacao.sql`, `pg_cron` a cada 5 min; `npm run db:simular` acelera para 60 s) | Apontar a central de verdade para o endereço e a chave de cada silo (e `update farms set demo = false`) |
| Pacote para colar no painel (`supabase/colar/`: `01_tudo.sql`, SQL separados, funções em arquivo único, `LEIA-ME.md`) | Colar no SQL Editor e criar as 4 funções pelo editor do painel (passo a passo no LEIA-ME) |
| Login, cadastro, equipe, chaves dos silos e sincronização ao vivo com realtime | — |

#### Caminho 1 — no computador (banco local)

1. **Docker.** Instale o Docker Desktop e abra uma vez (espere "Engine running"):
   ```powershell
   winget install -e --id Docker.DockerDesktop
   ```
   Já tem Docker dentro do WSL (Ubuntu) com o CLI do Supabase? Serve também: o script acha sozinho e roda lá dentro.
2. **Subir o banco.** Na pasta do projeto:
   ```bash
   npm run db:start
   ```
   Na primeira vez baixa as imagens (alguns minutos). Ele monta as migrações a partir dos `supabase/0N_*.sql` (os `*_de_exemplo.sql` viram o seed: 02 a fazenda, 05 o estado dela), sobe o Supabase, roda o esquema, o seed e a simulação, e escreve `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env.local`.
3. **Entrar.** Reinicie o `npm run dev` e entre com **demo@exemplo.com** / **agromonitor123**. Configurações › Conexão da central mostra "ao vivo", o projeto, o botão **Testar conexão** e a chave de cada silo. Para a central de admin (`/admin`), entre com **admin@agromonitor.com.br** / **agromonitor123**: essa conta só existe no banco local (`supabase/08_admin_local_de_exemplo.sql`) e não vai no pacote para colar. No Supabase real, o admin nasce com `admin_bootstrap` (LEIA-ME, passo 2b).
4. **Funções e central de mentira** (cada um no seu terminal):
   ```bash
   npm run db:functions          # ingest, send-email, notify e admin em http://127.0.0.1:54321/functions/v1/<nome>
   npm run db:simular            # chama select public.simulate_tick() no banco a cada 60 s (--once: uma vez)
   npm run db:simular:central    # alternativa: uma central falsa fazendo POST na função ingest (precisa do db:functions)
   ```
   O `pg_cron` do banco local já roda a simulação sozinho a cada 5 minutos; o `db:simular` só acelera.
5. **Olhar por dentro.** Studio (tabelas): `http://127.0.0.1:54323` · E-mails que o local "mandou" (Mailpit): `http://127.0.0.1:54324`.

Outros comandos: `npm run db:reset` (apaga e recria tudo com o seed), `npm run db:env` (reescreve o `.env.local`; rode se o navegador parar de achar o banco), `npm run db:status`, `npm run db:stop`, `npm run db:migrations` (só regenera `supabase/migrations/` e `supabase/seed.sql`), `npm run db:seed-estado` (regenera `supabase/05_estado_de_exemplo.sql` a partir dos seeds do código; rode depois de mudar `src/data/farm.ts` ou um seed de store), `npm run db:colar` (regenera `supabase/colar/`).

Os arquivos que a gente edita continuam sendo os `supabase/0N_*.sql` (menos o 05, que é gerado pelo `scripts/export-seed.ts`); `supabase/migrations/`, `supabase/seed.sql` e `supabase/colar/` são gerados (não edite lá). Segredos das funções no local vão em `supabase/.env.local` (copiado de `supabase/.env.example` na primeira vez).

#### Caminho 2 — na nuvem (Supabase)

**Sem programar, pelo painel:** siga o `supabase/colar/LEIA-ME.md`. Ele diz o que ligar antes (`pg_cron`, `pg_net`), manda colar o `supabase/colar/01_tudo.sql` no SQL Editor (ou os `separados/` um por vez), criar as quatro funções pelo editor do painel com os arquivos de `supabase/colar/functions/` (e qual fica com "Verify JWT" desligado), quais segredos definir e as duas variáveis `VITE_` do Cloudflare. O caminho abaixo, pela linha de comando, chega no mesmo lugar.

1. **Criar o projeto** em [supabase.com](https://supabase.com) (região São Paulo). Em Authentication › Providers deixe "Email" ligado; para entrar sem confirmar e-mail, desligue "Confirm email". Em Database › Extensions ligue `pg_cron` (simulação e relógio) e `pg_net` (relógio dos avisos).
2. **Mandar o esquema** (as mesmas migrações do local):
   ```bash
   npx supabase@3 login
   npx supabase@3 link --project-ref <ref-do-projeto>
   npm run db:migrations
   npx supabase@3 db push
   ```
   Quer a fazenda de exemplo também? Rode `supabase/02_dados_de_exemplo.sql` e depois `supabase/05_estado_de_exemplo.sql` no SQL Editor **trocando `v_email` pelo seu e-mail** no 02 (se a conta ainda não existir ela é criada com a senha do arquivo — troque a senha depois, ou apague a conta demo). O `06_simulacao.sql` já foi com as migrações: a simulação só roda nas fazendas com `demo = true` (o 02 marca a Santa Luzia); quando a central de verdade entrar, `update public.farms set demo = false`.
3. **Publicar as funções e os segredos:**
   ```bash
   npx supabase@3 functions deploy ingest --no-verify-jwt   # a central manda a chave dela, não um login
   npx supabase@3 functions deploy send-email notify
   npx supabase@3 secrets set RESEND_API_KEY=... EMAIL_FROM="AgroMonitor <avisos@seudominio.com.br>" APP_URL=https://seu-site
   npx supabase@3 secrets set INGEST_SECRET=...            # opcional: a central também manda x-ingest-secret
   npx supabase@3 secrets set WHATSAPP_TOKEN=... WHATSAPP_PHONE_ID=... TWILIO_ACCOUNT_SID=... TWILIO_AUTH_TOKEN=... TWILIO_FROM=+55...
   ```
   Para o relógio dos avisos (`04_emails.sql`): ligue `pg_cron` e `pg_net` em Database › Extensions, guarde `project_url` e `service_role_key` no Vault e rode o arquivo de novo.
4. **Variáveis no Cloudflare.** Em Workers & Pages › agromonitor › Settings › Build › Variables and secrets cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (Project Settings › API) e faça um novo deploy. No computador, as mesmas duas em `.env.nuvem.local` e `npm run dev:nuvem`; o `npm run dev` segue no banco local.
5. **Entrar.** No primeiro login a fazenda "Minha fazenda" é criada com você de dono; o que você mudar passa a ficar no banco e aparece na hora para quem mais estiver logado (realtime).

#### Cadastrar a central

- Cada silo do banco tem uma `device_key`. Ela aparece em Configurações › Conexão da central (botão copiar). No seed, as chaves são fixas: `a0000000-0000-4000-8000-00000000000a` (silo-a) … `…00f` (silo-f).
- A central envia `POST` para `<URL do projeto>/functions/v1/ingest` (no projeto da nuvem a função se chama `smooth-task`; Configurações › Conexão mostra o endereço certo) com o header `x-device-key: <device_key>` (e `x-ingest-secret`, se `INGEST_SECRET` foi definido) e o corpo:
```json
{
  "at": "2026-12-29T12:00:00Z",
  "battery": 88, "signal": -72, "firmware": "1.4.2",
  "readings": [{ "code": "A-C1-P3", "temp": 24.5, "co2": 480, "moisture": 13.1 }],
  "air": { "co2": 470, "temp_in": 25.1, "humidity_in": 60, "temp_out": 23.4 }
}
```
- `code` é o código do ponto cadastrado na tabela `points` ("letra do silo-cabo-ponto"). O formato antigo `{ "sensor_code": "A-C1-P3", "value": 24.5 }` ainda é aceito.
- A resposta diz quantas leituras foram gravadas e quais códigos não foram reconhecidos (`ignoradas`). `GET` no mesmo endereço mostra como usar.

**Equipe:** em Configurações › Equipe o dono convida por e-mail. O convite vale quando a pessoa cria a conta com esse e-mail; ela já entra na fazenda com o papel escolhido (funcionário mexe em tudo; nosso técnico só olha e cuida da central).
