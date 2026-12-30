# Código e comandos

Para quem vai mexer no código: como rodar, o que cada comando faz, onde mora cada coisa e quais são os padrões da interface.

## O que o projeto usa

| Parte | Tecnologia |
| --- | --- |
| Interface | React 18, TypeScript, Vite 5, Tailwind CSS, shadcn/ui (Radix) |
| Rotas | React Router 6 |
| Gráficos, mapa e 3D | Recharts, Leaflet, Three.js com React Three Fiber |
| Relatórios em PDF | jsPDF e jspdf-autotable |
| Banco e login | Supabase: Postgres, regras de acesso (RLS), tempo real e login |
| Servidor | Edge Functions do Supabase (Deno): `ingest`, `notify`, `send-email`, `admin` |
| Aplicativo instalável | vite-plugin-pwa (Workbox) |
| Testes | Vitest, com jsdom e Testing Library |
| Publicação | Cloudflare Workers, servindo a pasta `dist` |

## Como rodar

Precisa do Node 20 ou mais novo.

```bash
npm install
npm run dev
```

O endereço local é `http://localhost:8080` (porta definida em `vite.config.ts`).

Sem banco configurado, a plataforma abre inteira com a fazenda de exemplo (Fazenda Santa Luzia, Silo A a F), guardada no navegador. Para usar com banco, login e tempo real, veja [Banco de dados](15-banco-de-dados.md) e o guia `docs/banco.md`.

Há três jeitos de rodar:

| Jeito | Comando | De onde vêm os dados |
| --- | --- | --- |
| Exemplo | `npm run dev`, sem variáveis `VITE_SUPABASE_*` | Do código (`src/data`) e do navegador. |
| Banco local | `npm run db:start` e depois `npm run dev` | Do Supabase local no Docker. O `db:start` escreve o `.env.local` sozinho. |
| Banco na nuvem | `npm run dev:nuvem` | Do projeto Supabase da nuvem, com as variáveis em `.env.nuvem.local`. |

## Todos os comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o site e a plataforma em modo de desenvolvimento, na porta 8080. |
| `npm run dev:nuvem` | O mesmo, no modo `nuvem` do Vite: lê as variáveis de `.env.nuvem.local`, para testar a nuvem sem mexer no banco local. |
| `npm run build` | Monta a versão de publicação na pasta `dist/`, com o service worker do aplicativo instalável. |
| `npm run build:dev` | Monta a pasta `dist/` no modo de desenvolvimento. |
| `npm run lint` | Roda o ESLint no projeto (a pasta `dist` fica de fora). |
| `npm run preview` | Serve a pasta `dist/` já montada, para conferir o resultado do build. |
| `npm test` | Roda todos os testes uma vez (`vitest run`). |
| `npm run test:watch` | Roda os testes e fica observando os arquivos (`vitest`). |
| `npm run db:start` | Monta as migrações, sobe o Supabase local no Docker e escreve o `.env.local` com o endereço e a chave pública. |
| `npm run db:reset` | Monta as migrações e recria o banco local do zero, com os dados de exemplo. Apaga o que havia no banco local. |
| `npm run db:env` | Lê a situação do Supabase local e atualiza `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env.local`. |
| `npm run db:functions` | Serve as Edge Functions no computador, com os segredos de `supabase/.env.local`. |
| `npm run db:stop` | Para o Supabase local. |
| `npm run db:status` | Mostra a situação do Supabase local. |
| `npm run db:migrations` | Copia os `supabase/0N_*.sql` para `supabase/migrations/` e monta o `supabase/seed.sql`. Não sobe nada. |
| `npm run db:seed-estado` | Gera o `supabase/05_estado_de_exemplo.sql` a partir dos dados de exemplo do código (`scripts/export-seed.ts`), com datas relativas a hoje. |
| `npm run db:colar` | Monta a pasta `supabase/colar/`: o SQL e as funções prontos para colar no painel do Supabase. |
| `npm run db:simular` | Chama a simulação dentro do banco local (`simulate_tick`) a cada 60 segundos, para a fazenda de exemplo receber leituras. Com `--once`, roda uma vez. |
| `npm run db:simular:central` | Roda uma central de mentira (`scripts/simulate-gateway.mjs`) que manda leituras para a função `ingest` do banco local, a cada 60 segundos. Precisa do `db:start` e do `db:functions` rodando. |

### Os scripts da pasta `scripts`

| Arquivo | Para que serve |
| --- | --- |
| `scripts/db.mjs` | O banco local num comando só: `migrations`, `start`, `reset`, `env`, `functions`, `simular`, `stop`, `status`. Usa o CLI do Supabase pelo `npx` ou, sem Docker nativo, por dentro do WSL. |
| `scripts/export-seed.ts` | Transforma os dados de exemplo do código em SQL para o banco (`farm_state`, links do motorista e alguns e-mails de exemplo). |
| `scripts/colar.mjs` | Gera o pacote de colar: um SQL único, os SQL separados e cada função num arquivo só. |
| `scripts/colar-pagina.mjs` | Gera a página `supabase/colar/ABRIR.html`, com botão de copiar em cada pedaço. Fica só no computador. |
| `scripts/simulate-gateway.mjs` | A central de mentira: entra como a conta de exemplo, descobre os silos e manda leituras como a central faria. |

## As pastas

```
src/
  App.tsx            as rotas
  main.tsx           o ponto de entrada
  pages/             uma tela por arquivo (admin/ tem as da central)
  components/        peças das telas, separadas por assunto
  lib/               regras, stores e ligação com o banco
  data/              a fazenda de exemplo e os tipos
  context/           quem está logado (AuthContext)
  hooks/             ganchos do kit shadcn
  test/              preparo dos testes
supabase/
  0N_*.sql           tabelas, regras de acesso, consultas e dados de exemplo
  functions/         as quatro funções do servidor
  migrations/        gerado pelo db:migrations
  colar/             gerado pelo db:colar
scripts/             os scripts dos comandos db:*
docs/                guia do banco, imagens, vídeo e esta wiki
plano/               planejamento do produto
public/              ícones, favicon e arquivos servidos como estão
```

### `src/components`

| Pasta | O que mora nela |
| --- | --- |
| `admin` | A casca da central de admin (`AdminShell`), as janelas (novo cliente, membro, senha, renomear fazenda, e-mail de teste, confirmar exclusão) e as peças que as telas da central dividem (`shared.tsx`). |
| `alerts` | `CareButton`: o botão do caminho de um aviso (**Vou cuidar**, **Resolvido**) e a janela de resolver. |
| `app` | A casca da plataforma (`AppShell`, `shellParts`) e as peças usadas em todas as telas: `PageHeader`, `MoreMenu`, `Chip`, `ViewSwitch`, `Stat`, `Empty`, `Field`, `Table`, `Pager`, `SearchBar`, `SearchCommand`, `AlertBell`, `SupportButton`, `UpdatePrompt`, `PageSkeleton`, `ErrorScreen`. |
| `auth` | As telas de entrar e criar conta: o cartão, o formulário, os avisos com foto e a recuperação de senha. |
| `calendar` | O calendário: grade do mês, semana, lista, painel do dia, janela de evento e janela de "feito". |
| `dashboard` | Vazia hoje. |
| `driver` | A área do motorista e o mapa da rota: linha do tempo das etapas, janela de entrega, envio da posição, mapa e painel **Cargas na estrada**. |
| `equipment` | Equipamentos: painel da central, tabela dos módulos, sensores com problema, calibração do CO₂, desenho da cadeia e ajuda. |
| `home` | O Início: lista do que fazer, frota de silos, linha de silo, ar de fora, estoque, agenda de hoje, primeiros passos e cartão de instalar. |
| `landing` | O site: abertura, história, como funciona, preços, peças em 3D (`scene/`), simulação (`sim/`), menu e rodapé. |
| `reports` | Relatórios: resumo do mês, mês por silo, registro semanal, gráfico de máximas, diário de atividades e o PDF. |
| `settings` | As abas de Configurações: fazenda e silos, avisos e contatos, e-mails, limites por grão, conexão da central, equipe e conta. |
| `shipping` | Expedição: cargas por dia e em tabela, contratos, motoristas, ticket da balança, troca de motorista e o molde de formulário `FormDialog`. |
| `silo` | A tela do silo: desenho do silo, mapa de pontos, painel do ponto, histórico, tendência, aeração, ar agora, diário, menu do silo, janela de estado e nível, `Panel` e as peças de `ui.tsx`. |
| `stock` | Estoque: números do topo, barras por grão, tabela por silo, movimentos e a janela de movimento. |
| `ui` | Os componentes base do shadcn/ui (botão, diálogo, menu, tabela, abas e outros). |

Soltos na raiz de `src/components`:

| Arquivo | Para que serve |
| --- | --- |
| `ProtectedRoute.tsx` | Só deixa passar quem entrou. Com `admin`, só o admin da plataforma. |
| `AuthRoute.tsx` | Guarda antiga para telas de login. Não é usada pelas rotas de hoje. |
| `NavLink.tsx` | Um `NavLink` com classes para ativo e pendente. Não é importado pelas telas de hoje. |

### `src/lib`

| Arquivo | O que mora nele |
| --- | --- |
| `store.ts` | O guarda-dados base: `createStore`, os dois modos (exemplo e ao vivo), os ganchos da sincronização e `resetDemo`. |
| `siloRules.ts` | As regras de aviso: nível de cada ponto, situação do silo, textos de "o que fazer". Veja [Regras de aviso](17-regras-de-aviso.md). |
| `siloStore.ts` | Estado, nível, aeração e etapa dos avisos de cada silo. Criar, editar e remover silo. `evaluateNow` e `useSiloItems`. |
| `alerts.ts` | A lista de avisos com etapa, juntando os de agora e os antigos. |
| `pastAlerts.ts` | Os avisos antigos já resolvidos. |
| `settingsStore.ts` | Fazenda, contatos, limites por grão, limites de CO₂, conexão, preferências de aviso e de e-mail. |
| `stockStore.ts` | Estoque: lotes e movimentos. Todo movimento mexe no nível do silo. |
| `logisticsStore.ts` | Expedição: motoristas, contratos e cargas. Carga entregue vira saída de estoque. |
| `driverStore.ts` | O que o motorista marca pelo link: etapas e posição do caminhão. |
| `calendarStore.ts` | A agenda: vistoria, expurgo, manutenção, aeração, amostragem. Inclui a trava de carência do expurgo. |
| `useAgenda.ts` | Junta os eventos da agenda com as cargas, por dia. |
| `journal.ts` | O diário: tudo o que aconteceu, com quem fez. Também calcula as corridas de aeração. |
| `equipmentStore.ts` | Calibração do sensor de CO₂ de cada módulo. |
| `emailStore.ts` | O registro dos e-mails de exemplo, só no navegador. |
| `emailNotify.ts` | E-mails automáticos no modo exemplo (aviso novo e resumo diário). |
| `notify.ts` | Aviso no próprio aparelho, pela notificação do navegador. |
| `weather.ts` | Previsão do tempo (Open-Meteo) e busca de cidade, com 1 hora de cache. |
| `search.ts` | O índice da busca geral: telas, silos, avisos, cargas, motoristas, contratos e eventos. |
| `firstSteps.ts` | Os primeiros passos de quem acabou de entrar, calculados do estado real. |
| `theme.ts` | Tema claro, escuro ou automático. |
| `pwa.ts` | Dá para instalar? Está sem internet? Está aberto como aplicativo? |
| `lazyRetry.ts` | Carregamento sob demanda das telas e pré-carga. |
| `dates.ts` | Datas por dia, no formato `AAAA-MM-DD`. |
| `csv.ts` | Baixar planilha CSV que o Excel em português abre direto. |
| `usePageTitle.ts` | O título da aba do navegador. |
| `utils.ts` | `cn`, para juntar classes do Tailwind. |
| `pwa-register.d.ts` | Tipos do registro do service worker. |

### `src/lib/backend`

| Arquivo | O que mora nele |
| --- | --- |
| `supabase.ts` | O cliente do banco. Só existe com as variáveis `VITE_SUPABASE_*`. Também traduz erros para palavras simples e testa a conexão. |
| `status.ts` | A situação da conexão: modo exemplo ou ao vivo, nome da fazenda, última sincronização, erro. |
| `sync.ts` | A sincronização dos stores com a tabela `farm_state` e o canal de tempo real. |
| `syncLogic.ts` | As decisões puras da sincronização: puxar ou gravar, versão, atraso. |
| `live.ts` | O contrato das leituras reais: quem busca entrega em `setLive`, quem lê usa `livePoint` e `liveAir`. |
| `readings.ts` | Busca as leituras no banco e monta a lista de silos a partir das tabelas. |
| `silos.ts` | Cadastro de silo no banco: tabelas `silos`, `cables` e `points`. |
| `team.ts` | A equipe da fazenda: dono, funcionário e técnico. |
| `driver.ts` | O lado do banco da área do motorista: link da carga, etapas e posição em tempo real. |
| `email.ts` | Mandar e-mail: pela função `send-email` ao vivo, ou registrado como simulado no exemplo. |
| `farmInfo.ts` | O que Configurações mostra do banco: silos com a chave da central e a situação da central. |
| `admin.ts` | A central de admin: as consultas `admin_*` e a função `admin`. |

### `src/data`

| Arquivo | O que mora nele |
| --- | --- |
| `siloData.ts` | Os tipos silo, cabo e ponto, os seis silos de exemplo e as leituras de exemplo. É aqui que a leitura real entra no lugar do exemplo. |
| `farm.ts` | A fazenda de exemplo: contatos, motoristas, contratos, cargas, estoque, agenda, diário e avisos antigos. |
| `grains.ts` | Os grãos: umidade segura, cor e ícone. |
| `equipment.ts` | A central e os módulos de exemplo. |

## As rotas

Todas estão em `src/App.tsx`.

| Endereço | Tela | Arquivo | Precisa de login? |
| --- | --- | --- | --- |
| `/` | O site | `src/pages/Index.tsx` | Não |
| `/legal` | Privacidade, termos e segurança | `src/pages/Legal.tsx` | Não |
| `/carga/:token` | Área do motorista | `src/pages/DriverPage.tsx` | Não. Vale o link da carga. |
| `/login` | Entrar | `src/pages/Login.tsx` | Não |
| `/register` | Criar conta | `src/pages/Register.tsx` | Não |
| `/dashboard` | Início | `src/pages/DashboardHome.tsx` | Sim |
| `/dashboard/silos/:siloId` | Silo | `src/pages/SiloPage.tsx` | Sim |
| `/dashboard/alerts` | Alertas | `src/pages/AlertsPage.tsx` | Sim |
| `/dashboard/stock` | Estoque | `src/pages/StockPage.tsx` | Sim |
| `/dashboard/shipping` | Expedição | `src/pages/ShippingPage.tsx` | Sim |
| `/dashboard/calendar` | Calendário | `src/pages/CalendarPage.tsx` | Sim |
| `/dashboard/reports` | Relatórios | `src/pages/ReportsPage.tsx` | Sim |
| `/dashboard/equipment` | Equipamentos | `src/pages/EquipmentPage.tsx` | Sim |
| `/dashboard/settings` | Configurações | `src/pages/SettingsPage.tsx` | Sim |
| `/dashboard/sensors` | Endereço antigo. Leva para Equipamentos. | redireciona | Sim |
| `/dashboard/grains` | Endereço antigo. Leva para Estoque. | redireciona | Sim |
| `/admin` | Central de admin: Visão geral | `src/pages/admin/AdminOverview.tsx` | Sim, e só admin |
| `/admin/fazendas` | Fazendas | `src/pages/admin/AdminFarms.tsx` | Sim, e só admin |
| `/admin/fazendas/:id` | Uma fazenda | `src/pages/admin/AdminFarm.tsx` | Sim, e só admin |
| `/admin/centrais` | Centrais | `src/pages/admin/AdminGateways.tsx` | Sim, e só admin |
| `/admin/avisos` | Avisos | `src/pages/admin/AdminAlerts.tsx` | Sim, e só admin |
| `/admin/emails` | E-mails | `src/pages/admin/AdminEmails.tsx` | Sim, e só admin |
| `/admin/usuarios` | Usuários | `src/pages/admin/AdminUsers.tsx` | Sim, e só admin |
| `/admin/sistema` | Sistema | `src/pages/admin/AdminSystem.tsx` | Sim, e só admin |
| qualquer outro | Página não encontrada | `src/pages/NotFound.tsx` | Não |

Como as guardas funcionam (`src/components/ProtectedRoute.tsx`):

- Quem não entrou vai para `/login`.
- Em `/admin`, quem não é admin da plataforma vai para `/dashboard`.
- Em `/dashboard`, o admin que não tem fazenda aberta vai para `/admin`, em vez de ver uma plataforma vazia.
- Enquanto o login ou a fazenda ainda estão sendo conferidos, aparece um círculo girando.

As telas de `/dashboard` ficam dentro da casca `AppShell` (menu, barra de cima, sino, busca). As de `/admin` ficam dentro da `AdminShell`. As de `/login` e `/register` dividem o `AuthLayout`. A área do motorista fica fora de qualquer casca.

Tudo fica dentro de um `ErrorBoundary`: uma tela que quebra vira a tela **Algo deu errado nesta tela**, e não uma página branca.

## Como o estado funciona

Não há Redux nem outra biblioteca de estado. O projeto tem um guarda-dados pequeno, `createStore`, em `src/lib/store.ts`. Cada store:

- guarda um valor na memória e no `localStorage` do navegador,
- avisa as telas quando muda (`use()` usa `useSyncExternalStore`),
- e, com o banco ligado, vira um documento JSON na tabela `farm_state`.

### Os stores

| Store | Arquivo | Chave | O que guarda | Vai para o banco? |
| --- | --- | --- | --- | --- |
| `settingsStore` | `src/lib/settingsStore.ts` | `settings` | Fazenda (nome, cidade, lugar), contatos, limites de temperatura por grão, limites de CO₂, conexão e preferências de aviso. | Sim |
| `emailSettingsStore` | `src/lib/settingsStore.ts` | `emailSettings` | O que a fazenda recebe por e-mail: avisos novos, resumo diário, hora do resumo e quem recebe. | Sim |
| `siloStore` | `src/lib/siloStore.ts` | `silos` | Por silo: estado, nível do grão, aeração ligada ou não e a etapa de cada aviso. | Sim |
| `specStore` | `src/lib/siloStore.ts` | `silo-specs` | Silos criados pelo produtor e medidas editadas dos silos de exemplo. | Sim |
| `stockStore` | `src/lib/stockStore.ts` | `stock` | Lotes e movimentos de estoque. | Sim |
| `logisticsStore` | `src/lib/logisticsStore.ts` | `logistics` | Motoristas, contratos e cargas. | Sim |
| `calendarStore` | `src/lib/calendarStore.ts` | `calendar` | Eventos da agenda. | Sim |
| `journalStore` | `src/lib/journal.ts` | `journal` | O diário, com no máximo 500 linhas. | Sim |
| `pastAlertStore` | `src/lib/pastAlerts.ts` | `past-alerts` | Avisos antigos resolvidos, com no máximo 200. | Sim |
| `equipmentStore` | `src/lib/equipmentStore.ts` | `equipment` | Calibração do CO₂ por módulo. | Sim |
| `teamStore` | `src/lib/backend/team.ts` | `team` | A equipe de exemplo. Ao vivo, a equipe vem da tabela `farm_members`. | Não, só neste navegador |
| `driverStore` | `src/lib/driverStore.ts` | `driver` | Etapas e posições do motorista. Ao vivo, vêm das tabelas `load_events` e `load_positions`. | Não, só neste navegador |
| `emailStore` | `src/lib/emailStore.ts` | `emails` | Registro dos e-mails de exemplo, com no máximo 200. Ao vivo, a lista vem de `email_log`. | Não, só neste navegador |

No navegador, cada store fica numa chave do `localStorage`:

| Modo | Nome da chave | Exemplo |
| --- | --- | --- |
| Exemplo | `agromonitor_demo_` mais a chave do store | `agromonitor_demo_silos` |
| Ao vivo | `agromonitor_live_` mais a chave do store | `agromonitor_live_silos` |

O valor guardado tem a versão dos dados (`DEMO_VERSION`, hoje 4) e o conteúdo. Mudar o formato de um dado de exemplo pede um número de versão novo: o que estava salvo com a versão antiga é descartado.

### Modo exemplo e modo ao vivo

| | Exemplo | Ao vivo |
| --- | --- | --- |
| Quando | Sem `VITE_SUPABASE_URL` e sem chave pública. | Com as duas variáveis definidas. |
| Como cada store começa | Com o `seed()` da Fazenda Santa Luzia. | Vazio (`emptyFor`). Nada de exemplo sai do navegador. |
| Onde os dados ficam | Só no navegador. | Na tabela `farm_state`, um documento por store, com cópia no navegador. |
| Leituras dos sensores | Geradas pelo código em `src/data/siloData.ts`. | Do banco. Ponto sem leitura fica sem leitura. |
| Lista de silos | Os seis de exemplo mais os criados na tela. | A do banco (tabelas `silos` e `cables`). |
| Login | De demonstração: qualquer e-mail e uma senha de 6 ou mais caracteres. | O login do Supabase. |
| **Restaurar dados de exemplo** | Volta cada store ao `seed()`. | Limpa os stores e relê do banco. |

Nos testes, o padrão é sempre o modo exemplo, mesmo com o `.env.local` apontando para o banco.

### A sincronização com o banco

Fica em `src/lib/backend/sync.ts` e `syncLogic.ts`.

1. Ao entrar, o código descobre a fazenda do usuário. Se ele não tem nenhuma, cria "Minha fazenda" com ele de dono. O admin da plataforma abre a fazenda que escolheu ver.
2. Puxa cada documento que existe em `farm_state` e troca o estado local por ele. O que não existe no servidor fica vazio.
3. Cada `set()` de um store vira uma gravação, 600 milissegundos depois da última mudança, com a versão do documento mais 1.
4. Se o servidor já passou da versão que o navegador conhecia (outra pessoa gravou), o navegador puxa em vez de sobrescrever.
5. Um canal de tempo real escuta `farm_state` (o que outra pessoa mudou) e `gateways` (a central falou). Quando a central fala, as leituras são relidas 1,5 segundo depois.

As leituras (`src/lib/backend/readings.ts`) são buscadas a cada 60 segundos. O histórico, de 30 dias em blocos de 6 horas, a cada 15 minutos.

### Outras coisas guardadas no navegador

| Chave | O que guarda |
| --- | --- |
| `agromonitor_mock_user` | Quem entrou, no login de demonstração. |
| `agromonitor_theme` | Tema: claro, escuro ou automático. |
| `agromonitor_sidebar` | Menu lateral aberto ou recolhido. |
| `agromonitor_notify` | Aviso neste aparelho ligado ou desligado. |
| `agromonitor_seen_alerts` | Avisos que já viraram notificação. |
| `agromonitor_emailed_alerts` | Avisos que já viraram e-mail de exemplo. |
| `agromonitor_daily_email` | O dia do último resumo diário de exemplo. |
| `agromonitor_first_steps_hidden` | Primeiros passos escondidos. |
| `agromonitor_admin_farm` | A fazenda que o admin escolheu ver. |
| `agromonitor_weather_` mais latitude e longitude | A previsão do tempo, por 1 hora. |
| `agromonitor_chunk_reload` (na sessão) | Marca que a página já recarregou uma vez por causa de versão nova. |

## Carregamento sob demanda das telas

O site abre leve porque a plataforma só é baixada quando alguém entra nela. Isso fica em `src/lib/lazyRetry.ts` e `src/App.tsx`.

| Peça | O que faz |
| --- | --- |
| `lazyRetry(importador, grupo)` | Um `lazy` do React que aguenta publicação nova. Se o pedaço da tela sumiu do servidor (o nome do arquivo mudou), recarrega a página uma vez. Se falhar de novo, aí sim mostra o erro. |
| Grupos | `app` (a casca e as nove telas da plataforma) e `admin` (a casca e as oito telas da central). A área do motorista não entra em grupo. |
| `preloadScreens(grupo)` | Baixa as telas do grupo com o navegador parado, uma de cada vez, para trocar de tela na hora. |
| Quem chama a pré-carga | `AuthLayout` (as telas de entrar já adiantam o grupo `app`), `AppShell` (grupo `app`) e `AdminShell` (grupo `admin`). |
| Economia de dados | Se o aparelho está com economia de dados ligada, a pré-carga não roda. |
| Enquanto baixa | Aparece o `PageSkeleton`: o desenho da tela com cabeçalho, cinco números e dois painéis. |

O site, as telas de entrar e criar conta, a página legal e a de não encontrada entram no pacote inicial, sem carregamento sob demanda.

## Os testes

Os testes ficam ao lado do código, com o nome `*.test.ts`. A configuração está em `vitest.config.ts`: ambiente jsdom, preparo em `src/test/setup.ts` e busca em `src/**/*.{test,spec}.{ts,tsx}`.

```bash
npm test             # roda tudo uma vez
npm run test:watch   # fica observando
npx vitest run src/lib/siloRules.test.ts   # um arquivo só
```

| Arquivo | O que cobre |
| --- | --- |
| `src/lib/siloRules.test.ts` | Regras de um ponto (acima do grão, limites, subida, foco, sensor mudo, leitura impossível), a situação esperada dos seis silos de exemplo, nunca aerar no expurgo, a frase do Início, umidade e CO₂. |
| `src/lib/alerts.test.ts` | Avisos a partir das regras: temperatura alta no Silo C, aviso próprio para o sensor mudo, foco no Silo D, nenhum aviso em silo vazio, ordem da lista e avisos antigos. |
| `src/lib/store.test.ts` | O vazio de um store ao vivo e a troca entre os dois modos. |
| `src/lib/stockStore.test.ts` | Estoque: soma de entradas, saídas e ajustes por silo, estimativa da quebra, agrupamento por grão e o efeito de um movimento no nível do silo e no diário. |
| `src/lib/logisticsStore.test.ts` | Expedição: andamento do contrato, sugestão de motorista, alerta de carga (capacidade, sem motorista, silo em expurgo) e a baixa do estoque na entrega. |
| `src/lib/driverStore.test.ts` | Etapas do motorista e a situação da carga, entrega com ticket, desfazer etapa, limite de 500 posições por carga, o código do link, distância e chegada prevista. |
| `src/lib/weather.test.ts` | Previsão do tempo: leitura da resposta, cache de 1 hora, falta de rede, a hora mais perto (até 90 minutos) e a busca de cidade. |
| `src/lib/emailTemplates.test.ts` | Os modelos de e-mail. |
| `src/lib/backend/sync.test.ts` | Decisão de puxar ou gravar, o atraso das gravações, a sincronização com o banco e o caso do admin. É o maior arquivo de testes. |
| `src/lib/backend/readings.test.ts` | Id do silo a partir do código do banco, endereço de cada ponto, montagem das leituras e a lista de silos vinda do banco. |
| `src/lib/backend/supabase.test.ts` | Endereço do projeto, erros em palavras simples, teste de conexão e endereço da central. |
| `src/lib/backend/admin.test.ts` | Central de admin: as consultas e a função do servidor. |
| `src/lib/backend/driver.test.ts` | Área do motorista no banco: resumo da carga, publicação do link, link vencido, marcar etapa e mandar posição. |
| `src/lib/backend/email.test.ts` | Envio de e-mail (`sendEmail`): registro no modo exemplo, e-mail inválido, chamada da função ao vivo e o caso simulado. |
| `src/lib/backend/silos.test.ts` | Código de um silo novo no banco. |
| `src/lib/backend/team.test.ts` | Regras da equipe: o último dono não sai nem perde o papel, e o convite exige e-mail válido e não repetido. |
| `src/components/landing/useSettle.test.ts` | O encaixe da rolagem do site. |
| `src/test/example.test.ts` | Um teste de exemplo, que só confere se o Vitest roda. |

O arquivo `src/test/setup.ts` liga o `jest-dom` e cria um `matchMedia` de mentira, que o jsdom não tem.

Não há testes de tela inteira (ponta a ponta) no repositório.

## O aplicativo instalável (PWA)

Está configurado em `vite.config.ts`, com o `vite-plugin-pwa`.

| Item | Como está |
| --- | --- |
| Nome | AgroMonitor |
| Abre em | `/dashboard`, em tela própria (sem a barra do navegador) |
| Cor do tema | Verde da plataforma (`#207a4a`) |
| Ícones | `public/icons/icon-192.png`, `icon-512.png` e `maskable-512.png` |
| Atalhos do ícone | **Alertas** e **Estoque** |
| Atualização | Modo "prompt": a versão nova é baixada e espera a pessoa aceitar. |
| No desenvolvimento | Desligado. O service worker só existe no build. |

O que fica guardado no aparelho:

- Tudo o que o build gera (JS, CSS, HTML, ícones, fontes), até 4 MB por arquivo.
- As chamadas ao banco nunca ficam em cache. Leitura velha parecendo nova é pior que erro.
- A navegação tenta a rede primeiro e espera até 4 segundos. Sem rede, usa o que tem salvo.
- As fontes do Google ficam em cache.
- `public/assets/hero.mp4` e `hero.jpg` não são mais usados pelo site novo. Ficam porque aparelhos com a versão antiga guardada ainda pedem esses arquivos.
- As fotos do site e do login ficam em cache por 30 dias. O vídeo da abertura é guardado pela própria página (`src/components/landing/media.ts`).
- O `public/_headers` diz ao Cloudflare para o navegador guardar o que está em `public/midia/` por 30 dias. Ao trocar uma foto ou um vídeo, mude o número no fim do nome do arquivo (e em `media.ts` e `index.html`).
- O código em `/assets/` abre com o que está no aparelho e é conferido por trás. Não use `immutable`: durante uma publicação, um arquivo que ainda não chegou responde com a página inicial.
- Na segunda visita ao site, o vídeo guardado toca na hora, e o silo 3D é montado logo.
- O silo e as peças do kit têm fotos prontas em `public/midia/` (`still.ts`), tiradas do próprio 3D. Mudou o desenho? Tire a foto de novo, no mesmo enquadramento do passo 1, e aumente o número do nome.

Peças no código:

| Arquivo | O que faz |
| --- | --- |
| `src/lib/pwa.ts` | Guarda o pedido de instalação do navegador (por isso é importado logo no `App.tsx`), diz se dá para instalar, se está aberto como aplicativo e se está sem internet. |
| `src/components/app/UpdatePrompt.tsx` | Mostra **Tem versão nova** com o botão **Atualizar**. Confere de hora em hora se saiu versão. Também avisa **Pronto para abrir sem internet**. |
| `src/components/home/InstallCard.tsx` e o menu da conta | Mostram **Instalar no celular** quando o navegador oferece a instalação. |
| `sw-notify.js` (gerado no build) | Ao tocar numa notificação, abre a tela do aviso ou traz a plataforma para a frente. |

## A publicação

| Passo | Como é |
| --- | --- |
| Build | `npm run build` gera a pasta `dist/`. |
| Onde roda | Cloudflare Workers. O `wrangler.jsonc` chama o projeto de `agromonitor` e serve a pasta `./dist`. |
| Rotas do React | O `wrangler.jsonc` usa `not_found_handling: single-page-application`. Qualquer endereço que não é arquivo devolve o `index.html`, e o React Router resolve. |
| Quando publica | A cada envio para o ramo `main`. O gatilho fica configurado no Cloudflare: não há arquivo de automação no repositório. |
| Variáveis | São lidas no build. Ficam cadastradas no Cloudflare, nas variáveis de build do projeto. Depois de mudar uma, é preciso publicar de novo. |

Variáveis `VITE_` que o código lê (só os nomes):

| Variável | Para que serve | Obrigatória? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Endereço do projeto Supabase. | Sim, para o modo ao vivo |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública nova do Supabase. Tem preferência. | Uma das duas chaves |
| `VITE_SUPABASE_ANON_KEY` | Chave pública antiga, que é a do banco local. | Uma das duas chaves |
| `VITE_INGEST_FUNCTION` | Nome da função que recebe as leituras, se for diferente do padrão. | Não |

Sem o endereço e sem uma das chaves, o build funciona e a plataforma roda no modo exemplo.

A chave pública pode ir para o navegador. Quem protege os dados são as regras do banco (RLS), em `supabase/01_schema.sql`. Chaves secretas (serviço, e-mail, WhatsApp) nunca entram em variável `VITE_`: ficam nos segredos das funções do Supabase.

No computador, as variáveis ficam em `.env.local` (banco local) e `.env.nuvem.local` (nuvem). Os dois estão no `.gitignore`. O modelo é o `.env.example`.

As funções do servidor e o SQL não são publicados pelo Cloudflare. Vão para o Supabase pelo CLI ou pelo pacote de colar. Veja [Servidor e central](16-servidor-e-central.md).

## Os padrões da interface

### Um botão principal, um secundário e o resto em "Mais ações"

Toda tela e todo cartão seguem a mesma conta:

1. **Um botão principal**, cheio, para a ação mais comum.
2. **No máximo um secundário**, com contorno.
3. **Todo o resto no menu de 3 pontinhos** (`MoreMenu`), cujo nome padrão é **Mais ações**.

No celular, o cabeçalho aperta os botões e o segundo perde o desenho, para os 3 pontinhos ficarem na mesma linha.

Os filtros de uma tela ficam todos numa barra só (`FilterBar`).

### Componentes compartilhados

| Componente | Onde fica | Para que serve |
| --- | --- | --- |
| `PageHeader` | `src/components/app/PageHeader.tsx` | O título de toda tela, com o traço verde, a descrição e os botões (`actions`). |
| `Panel` | `src/components/silo/Panel.tsx` | Todo bloco da plataforma: cabeçalho com ícone e título, um espaço à direita (`side`) e o conteúdo. |
| `MoreMenu` | `src/components/app/MoreMenu.tsx` | O menu de 3 pontinhos. Recebe itens com rótulo, ícone, ação, rota ou link, e separadores. Aceita item perigoso e item desligado. |
| `Chip` | `src/components/app/Chip.tsx` | Selo pequeno de estado, em sete tons: verde, âmbar, vermelho, azul, verde-azulado, cinza-azulado e cinza riscado. Sempre com ícone ou palavra junto. |
| `ViewSwitch` | `src/components/app/ViewSwitch.tsx` | Troca de visualização: ícone em cima, nome embaixo. Exemplo: **Mês**, **Semana** e **Lista** no Calendário. Também é usado no Silo, na Expedição e nos Relatórios. |
| `Stat` | `src/components/app/Stat.tsx` | Um número com nome em cima e explicação embaixo. Pode ter um filete de cor de situação. |
| `Empty` | `src/components/app/Empty.tsx` | Tela vazia que diz o que fazer, com ícone, título, texto e uma ação. |
| `Field` | `src/components/app/Field.tsx` | Campo de formulário: nome em cima, dica ou erro embaixo. |
| `DataTable`, `THead`, `Th`, `Tr`, `Td` | `src/components/app/Table.tsx` | Tabela compacta que rola de lado no celular. |
| `Pager` e `usePager` | `src/components/app/Pager.tsx` | Paginação das tabelas e listas. Se tudo cabe numa página (10 itens por padrão), não aparece. |
| `SearchBar` | `src/components/app/SearchBar.tsx` | A busca da barra de cima, com resultados e filtros por tipo. |
| `SearchCommand` | `src/components/app/SearchCommand.tsx` | A janela de busca do atalho Ctrl+K. |
| `AlertBell` | `src/components/app/AlertBell.tsx` | O sininho com o resumo dos avisos e o botão **Avisar neste aparelho**. |
| `SupportButton` | `src/components/app/SupportButton.tsx` | A gaveta de suporte, com a mensagem já começada. |
| `PageSkeleton` | `src/components/app/PageSkeleton.tsx` | O desenho de uma tela carregando. |
| `ErrorScreen` e `ErrorBoundary` | `src/components/app/ErrorScreen.tsx` | A tela de erro, com **Tentar de novo** e **Ir para o Início**. |
| `FormDialog` | `src/components/shipping/FormDialog.tsx` | O molde das janelas de formulário da Expedição e do Calendário: título, campos e dois botões. |
| `FilterBar`, `BarDivider`, `BarSpacer`, `Segmented` | `src/components/silo/ui.tsx` | A barra de filtros e a escolha única dentro dela. |
| `LevelBadge`, `SituationBadge`, `GrainChip`, `Spark`, `ChartTip` | `src/components/silo/ui.tsx` | Selo de nível, selo de situação do silo, selo do grão, mini-gráfico e a caixinha dos gráficos. |
| `SiloMenu` | `src/components/silo/SiloMenu.tsx` | O menu de 3 pontinhos do silo, igual em todas as telas. |
| `CareButton` | `src/components/alerts/CareButton.tsx` | O botão da etapa do aviso. |

### Cores de situação

Definidas em `src/components/silo/ui.tsx` (`LEVEL_COLOR`):

| Situação | Cor | Ícone |
| --- | --- | --- |
| Normal | verde `#0aac23` | círculo com visto |
| Atenção | âmbar `#fbb315` | triângulo |
| Crítico | vermelho `#dc3c3d` | octógono |

A cor nunca vai sozinha: sempre tem ícone ou palavra junto.

### Outros combinados

- Números com `toLocaleString("pt-BR")`: vírgula decimal e ponto de milhar.
- Datas por dia no formato `AAAA-MM-DD` (`src/lib/dates.ts`), no fuso do navegador.
- Mensagens rápidas com `toast` da biblioteca sonner.
- O caminho `@/` aponta para `src/`.
- Cada tela define o título da aba com `usePageTitle`.
- Tema claro e escuro: a classe `dark` entra no `<body>` junto com `app`.

[Voltar ao índice](Home.md)
