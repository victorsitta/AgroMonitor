# Banco de dados

O banco do AgroMonitor é um Postgres dentro do Supabase. Ele guarda as fazendas, a equipe, os silos com cabos e pontos, as leituras que a central manda, o que o produtor cadastra nas telas, a área do motorista, o registro dos e-mails e a central de admin. Esta página descreve cada tabela, cada função SQL, os relógios e os arquivos que criam tudo isso.

Para o passo a passo de ligar o banco (no computador ou na nuvem), veja [../banco.md](../banco.md). Para as funções de servidor e o caminho de uma leitura, veja [16-servidor-e-central.md](16-servidor-e-central.md).

## Resumo em uma tela

| Assunto | Onde fica |
| --- | --- |
| Fazenda e equipe | `farms`, `farm_members` |
| Cadastro do silo | `silos`, `cables`, `points` |
| Medidas | `readings` (grão), `air_readings` (ar do silo), `gateways` (a central) |
| O que o produtor cadastra nas telas | `farm_state` (um documento JSON por assunto) |
| Área do motorista | `load_links`, `load_events`, `load_positions` |
| E-mails e avisos já mandados | `email_log`, `alert_notices` |
| Central de admin | `admins` |
| Simulação | `sim_mutes` |
| Login | `auth.users` (do próprio Supabase) |

Todas as tabelas ficam no esquema `public` e têm RLS ligada (regra por linha). O navegador usa a chave pública e o login da pessoa. Só as funções de servidor usam a chave de serviço, que passa por cima das regras.

## Desenho das tabelas

```mermaid
erDiagram
    auth_users ||--o{ farm_members : "entra como"
    auth_users ||--o| admins : "pode ser"
    farms ||--o{ farm_members : "tem equipe"
    farms ||--o{ silos : "tem"
    farms ||--o{ gateways : "tem central"
    farms ||--o{ farm_state : "tem documentos"
    farms ||--o{ load_links : "publica links"
    farms ||--o{ load_events : "recebe etapas"
    farms ||--o{ load_positions : "recebe posicoes"
    farms ||--o{ email_log : "manda e-mails"
    farms ||--o{ alert_notices : "ja avisou"
    silos ||--o{ cables : "tem cabos"
    silos ||--o{ points : "tem pontos"
    cables ||--o{ points : "tem pontos"
    points ||--o{ readings : "mede"
    silos ||--o{ air_readings : "mede o ar"
    points ||--o| sim_mutes : "sensor mudo"

    farms {
        uuid id PK
        text name
        boolean demo
    }
    farm_members {
        uuid id PK
        uuid farm_id FK
        uuid user_id FK
        text role
        text invited_email
        text status
    }
    silos {
        uuid id PK
        uuid farm_id FK
        text code
        uuid device_key
    }
    cables {
        uuid id PK
        uuid silo_id FK
        int position
    }
    points {
        uuid id PK
        uuid silo_id FK
        uuid cable_id FK
        numeric height_m
        text code
    }
    readings {
        bigint id PK
        uuid point_id FK
        timestamptz at
        numeric temp
    }
    air_readings {
        bigint id PK
        uuid silo_id FK
        timestamptz at
    }
    gateways {
        uuid id PK
        uuid farm_id FK
        timestamptz last_seen_at
    }
    farm_state {
        uuid farm_id PK
        text key PK
        jsonb data
        int version
    }
    load_links {
        text token PK
        uuid farm_id FK
        text load_id
    }
    load_events {
        uuid id PK
        uuid farm_id FK
        text load_id
        text stage
    }
    load_positions {
        bigint id PK
        uuid farm_id FK
        text load_id
    }
    email_log {
        uuid id PK
        uuid farm_id FK
        text template
        text status
    }
    alert_notices {
        uuid farm_id PK
        text key PK
        text level
    }
    admins {
        uuid user_id PK
        text email
    }
    sim_mutes {
        uuid point_id PK
        timestamptz until
    }
```

Dois detalhes que o desenho não mostra:

- `load_events` e `load_positions` não têm ligação direta com `load_links`. As três se encontram por `farm_id` mais `load_id`. O `load_id` é o código da carga dentro do documento `logistics` de `farm_state` (por exemplo, `C-1046`).
- Apagar uma fazenda apaga tudo o que é dela (`on delete cascade` em todas as ligações).

## Como ler as regras de acesso

As regras usam três papéis de fazenda, guardados em `farm_members.role`:

| Papel | Valor no banco | O que pode |
| --- | --- | --- |
| Dono | `dono` | Lê e muda tudo. Convida, troca papel e remove pessoas. Apaga a fazenda. |
| Funcionário | `funcionario` | Lê e muda tudo, menos a equipe. |
| Técnico | `tecnico` | Só lê. A única coisa que ele grava é a tabela da central (`gateways`). |

Além deles existe o admin da plataforma (a equipe da AgroMonitor), que não é papel de fazenda. Quem está na tabela `admins` passa pela regra `admin_tudo`, criada em 15 tabelas pelo `07_admin.sql`. Essa regra roda ao lado das regras de membro e deixa o admin ler e mexer em qualquer fazenda, mesmo sem ser membro. O admin continua sem gravar leituras, porque o banco só dá `select` nessas tabelas a quem está logado.

Dois níveis valem juntos: a permissão da tabela (`grant`) e a regra por linha (política RLS). Se um dos dois não deixa, a ação não acontece.

## Tabelas

### `farms`: a fazenda

A unidade de tudo. Silos, equipe e documentos pertencem a uma fazenda.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador da fazenda. |
| `name` | text, obrigatório | Nome da fazenda. |
| `city` | text | Cidade. |
| `state` | text | Estado (UF). |
| `demo` | boolean, padrão `false` | Fazenda de demonstração. A simulação só roda nas fazendas com `demo = true`. |
| `created_at` | timestamptz | Quando foi criada. |

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `fazenda: membro lê` |
| Mudar | Dono e funcionário | `fazenda: edita` |
| Apagar | Dono | `fazenda: dono apaga` |
| Criar | Ninguém direto pela tabela. Só pelas funções `create_farm` e `admin_create_farm`. | sem política de `insert` |
| Tudo | Admin da plataforma | `admin_tudo` |

### `farm_members`: a equipe e os convites

Diz quem entra na fazenda e com que papel. Um convite é uma linha com `user_id` vazio e o e-mail convidado. Quando a pessoa cria a conta com esse e-mail, a função `claim_invites` preenche o `user_id` e muda o `status` para `ativo`.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador da linha. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `user_id` | uuid | A conta (`auth.users`). Vazio enquanto é só convite. |
| `role` | text, padrão `funcionario` | `dono`, `funcionario` ou `tecnico`. |
| `invited_email` | text | E-mail do convite. Para quem já entrou, guarda o e-mail da conta, que a lista da equipe mostra. |
| `status` | text, padrão `ativo` | `ativo` ou `convidado`. |
| `created_at` | timestamptz | Quando a linha foi criada. |

Regras da tabela: precisa ter `user_id` ou `invited_email` (um dos dois).

Índices:

- `farm_members_user`: único por fazenda e usuário. A mesma pessoa não entra duas vezes na mesma fazenda.
- `farm_members_email`: único por fazenda e e-mail em minúsculas. O mesmo e-mail não é convidado duas vezes.
- `farm_members_by_user`: por usuário, para achar rápido as fazendas de quem entrou.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `equipe: membro lê` |
| Convidar | Dono | `equipe: dono convida` |
| Trocar papel | Dono | `equipe: dono edita` |
| Remover | Dono | `equipe: dono remove` |
| Tudo | Admin da plataforma | `admin_tudo` |

### `silos`: o cadastro do silo

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador do silo no banco. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `code` | text, obrigatório | O identificador que a plataforma usa, como `silo-a`. Único dentro da fazenda. |
| `name` | text, obrigatório | Nome que aparece na tela, como `Silo A`. |
| `grain` | text, obrigatório | Grão armazenado. |
| `capacity_t` | numeric, maior que zero | Capacidade em toneladas. |
| `height_m` | numeric, maior que zero | Altura em metros. |
| `diameter_m` | numeric, maior que zero | Diâmetro em metros. |
| `device_key` | uuid, único, gerado sozinho | A chave que a central manda no cabeçalho `x-device-key`. É por ela que o servidor descobre de qual silo é a leitura. |
| `created_at` | timestamptz | Quando foi criado. |

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `silos: membro lê` |
| Criar, mudar, apagar | Dono e funcionário | `silos: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |

Como a chave do silo fica nesta tabela, quem lê o silo lê a chave. Ela aparece em Configurações, na aba da conexão da central (veja [11-configuracoes.md](11-configuracoes.md)).

### `cables`: os cabos de sensores

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador do cabo. |
| `silo_id` | uuid, obrigatório | O silo. |
| `label` | text, obrigatório | Nome do cabo, como `Centro` ou `Oeste`. |
| `position` | int, zero ou mais | Ordem do cabo no corte do silo. Zero é o primeiro. Única dentro do silo. |

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda do silo | `cabos: membro lê` |
| Criar, mudar, apagar | Dono e funcionário | `cabos: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |

### `points`: os pontos de medida

Cada ponto é um sensor numa altura do cabo.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador do ponto. |
| `silo_id` | uuid, obrigatório | O silo. |
| `cable_id` | uuid, obrigatório | O cabo. |
| `height_m` | numeric, zero ou mais | Altura do sensor em metros. Única dentro do cabo. |
| `code` | text, obrigatório | O código que a central envia, como `A-C1-P3` (silo A, cabo 1, ponto 3). Único dentro do silo. |

Índice: `points_by_cable` (cabo e altura), para montar o desenho do silo em ordem.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda do silo | `pontos: membro lê` |
| Criar, mudar, apagar | Dono e funcionário | `pontos: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |

### `readings`: as leituras do grão

A tabela que mais cresce. Cada linha é uma medida de um ponto num instante.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | bigint, chave, gerado sozinho | Número da leitura. |
| `point_id` | uuid, obrigatório | O ponto. |
| `at` | timestamptz, padrão agora | Hora da leitura. |
| `temp` | numeric, obrigatório | Temperatura em °C. |
| `co2` | numeric | CO₂ no grão, em ppm. Pode faltar. |
| `moisture` | numeric | Umidade do grão, em %. Pode faltar. |

Índice: `readings_by_point` (ponto, hora da mais nova para a mais antiga). É por ele que a última leitura de cada ponto sai rápido.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `leituras: membro lê` |
| Gravar | Só o servidor, com a chave de serviço (a função `ingest`) e a simulação | sem política. O banco só dá `select` a quem está logado. |
| Ler | Admin da plataforma | `admin_tudo` (sem gravar, pelo mesmo motivo) |

Não há trava contra leitura repetida: a mesma leitura mandada duas vezes vira duas linhas.

### `air_readings`: o ar do silo

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | bigint, chave, gerado sozinho | Número da medida. |
| `silo_id` | uuid, obrigatório | O silo. |
| `at` | timestamptz, padrão agora | Hora da medida. |
| `co2` | numeric | CO₂ do ar dentro do silo, em ppm. |
| `temp_in` | numeric | Temperatura do ar dentro, em °C. |
| `humidity_in` | numeric | Umidade do ar dentro, em %. |
| `temp_out` | numeric | Temperatura do ar de fora, em °C. |

Índice: `air_by_silo` (silo, hora da mais nova para a mais antiga).

Quem pode: membro ativo lê (`ar: membro lê`). Só o servidor grava. Admin lê (`admin_tudo`).

### `gateways`: a central da fazenda

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador da central. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `name` | text, padrão `Central` | Nome da central. |
| `last_seen_at` | timestamptz | Última vez que a central mandou dados. |
| `battery` | int, de 0 a 100 | Bateria de reserva, em %. |
| `signal` | int | Sinal, em dBm. |
| `firmware` | text | Versão do programa da central. |
| `created_at` | timestamptz | Quando foi cadastrada. |

Índice: `gateways_by_farm`.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `central: membro lê` |
| Criar, mudar, apagar | Qualquer membro ativo, inclusive o técnico | `central: membro edita` |
| Tudo | Admin da plataforma | `admin_tudo` |

A central de admin considera a central "em contato" quando ela falou nas últimas 2 horas (função `gateway_online`).

### `farm_state`: os documentos da fazenda

Explicada em detalhe na seção [O `farm_state`](#o-farm_state-um-documento-por-assunto).

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `farm_id` | uuid, parte da chave | A fazenda. |
| `key` | text, parte da chave | O assunto do documento, como `settings` ou `stock`. |
| `data` | jsonb, padrão `{}` | O documento inteiro. |
| `version` | int, padrão 1 | Sobe 1 a cada gravação. |
| `updated_at` | timestamptz | Hora da última gravação. |

A chave é o par fazenda mais `key`. Então cada fazenda tem no máximo um documento por assunto.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `estado: membro lê` |
| Criar o documento | Dono e funcionário | `estado: grava` |
| Atualizar | Dono e funcionário | `estado: atualiza` |
| Apagar | Dono | `estado: dono apaga` |
| Tudo | Admin da plataforma | `admin_tudo` |

O técnico lê os documentos, mas o banco recusa qualquer gravação dele.

### `load_links`: o link de cada carga

Cada carga ganha um link público, no formato `/carga/:token`. O motorista não tem conta. O token vale como a senha da carga (veja [07-area-do-motorista.md](07-area-do-motorista.md)).

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `token` | text, chave | Código do link. De 8 a 16 letras maiúsculas e números. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `load_id` | text, obrigatório | Código da carga, como `C-1046`. Único dentro da fazenda. |
| `summary` | jsonb | O que o motorista vê: fazenda, silo, grão, destino, toneladas, dia, período, veículo, situação e observação. A plataforma regrava sempre que a carga muda. |
| `created_at` | timestamptz | Quando o link foi criado. |
| `expires_at` | timestamptz, padrão 14 dias | Até quando o link vale. A plataforma grava 7 dias depois do dia da carga. A entrega encurta para 2 dias. |

Índice: `load_links_by_farm` (fazenda e carga).

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `link: membro lê` |
| Criar, mudar, apagar | Dono e funcionário | `link: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |
| Ler pelo token | Motorista, sem conta | Só pela função `driver_load` |

### `load_events`: as etapas da viagem

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador da etapa. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `load_id` | text, obrigatório | Código da carga. |
| `stage` | text, obrigatório | `a_caminho`, `carregando`, `saiu`, `na_estrada`, `chegando` ou `entregue`. |
| `at` | timestamptz, padrão agora | Hora em que a etapa foi marcada. |
| `lat`, `lon` | double precision | Onde o caminhão estava, se o celular informou. |
| `note` | text | Observação do motorista. |
| `ticket_no` | text | Número do ticket da balança (na entrega). |
| `net_t` | numeric, maior que zero | Peso líquido em toneladas (na entrega). |
| `created_at` | timestamptz | Quando a linha foi criada. |

Índice: `load_events_by_load` (fazenda, carga, hora).

A tabela usa `replica identity full`. É o que permite ao tempo real informar qual etapa foi apagada, para a Expedição tirar a etapa certa da tela.

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `etapas: membro lê` |
| Gravar e apagar (desfazer) | Dono e funcionário | `etapas: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |
| Marcar e desfazer etapa | Motorista, sem conta | Só pelas funções `driver_event` e `driver_undo` |

### `load_positions`: a posição do caminhão

Gravada enquanto a página do motorista está aberta.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | bigserial, chave | Número da posição. |
| `farm_id` | uuid, obrigatório | A fazenda. |
| `load_id` | text, obrigatório | Código da carga. |
| `at` | timestamptz, padrão agora | Hora da posição. |
| `lat`, `lon` | double precision, obrigatórios | Latitude e longitude. |
| `speed` | double precision | Velocidade informada pelo celular. |
| `accuracy` | double precision | Precisão informada pelo celular. |

Índice: `load_positions_by_load` (fazenda, carga, hora).

Quem pode:

| Ação | Quem | Política |
| --- | --- | --- |
| Ler | Membro ativo da fazenda | `posições: membro lê` |
| Apagar (limpar o trajeto) | Dono e funcionário | `posições: edita` |
| Tudo | Admin da plataforma | `admin_tudo` |
| Gravar | Motorista, sem conta | Só pela função `driver_position` |

### `email_log`: os e-mails mandados

Cada e-mail que a plataforma manda, ou simula, vira uma linha aqui. A aba de e-mails de Configurações e a central de admin leem desta tabela.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `id` | uuid, chave | Identificador do envio. |
| `farm_id` | uuid | A fazenda. Fica vazio no e-mail de teste da central de admin, que não é de fazenda nenhuma. |
| `to_email` | text | Quem recebeu. |
| `template` | text | O modelo usado, como `aviso-alerta` ou `resumo-diario`. |
| `subject` | text | O assunto do e-mail. |
| `status` | text | `enviado`, `simulado` ou `erro`. |
| `provider_id` | text | Identificador devolvido pelo provedor (Resend), para rastrear. Os e-mails de exemplo do seed levam o valor `exemplo`. |
| `error` | text | A mensagem de erro, quando falhou. |
| `created_at` | timestamptz | Quando foi mandado. |

Índice: `email_log_by_farm` (fazenda, do mais novo para o mais antigo).

Quem pode: membro ativo lê (`e-mails: membro lê`). Só o servidor grava. Admin lê (`admin_tudo`).

### `alert_notices`: avisos já avisados

Guarda quais avisos o relógio já mandou. Serve para a função `notify` não repetir o mesmo aviso a cada hora.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `farm_id` | uuid, parte da chave | A fazenda. |
| `key` | text, parte da chave | A chave do aviso, como `silo-d/geral`. |
| `level` | text | `atencao` ou `critico`. O nível em que foi avisado. |
| `notified_at` | timestamptz | Quando foi avisado. |

Quem pode: só o servidor lê e grava. Não existe política para membro, então ninguém da fazenda enxerga esta tabela. O admin lê e apaga (`admin_tudo`, com `select` e `delete`).

### `admins`: quem é admin da plataforma

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `user_id` | uuid, chave | A conta. |
| `email` | text, obrigatório | O e-mail da conta. |
| `created_at` | timestamptz | Quando ganhou o acesso. |

Quem pode: só o admin lê (`admin_tudo`). A lista muda pelas funções `admin_add`, `admin_remove` e `admin_bootstrap`.

### `sim_mutes`: sensores mudos da simulação

Diz até quando cada ponto da fazenda de exemplo fica sem mandar leitura. Serve para a tela mostrar o aviso de sensor parado.

| Coluna | Tipo | O que guarda |
| --- | --- | --- |
| `point_id` | uuid, chave | O ponto. |
| `until` | timestamptz, obrigatório | Até quando ele fica mudo. |

Quem pode: só o servidor. A tabela tem RLS ligada, sem política, e as permissões de quem está logado foram retiradas.

## O `farm_state`: um documento por assunto

### A ideia

Em vez de uma tabela para cada tela (contatos, estoque, cargas, agenda), a plataforma guarda um documento JSON por assunto e por fazenda. Cada documento é o mesmo objeto que o navegador já mantém na memória (um "store", em `src/lib/*Store.ts`). Salvar é regravar o documento inteiro.

Vantagens desse desenho: mudar o formato de uma tela não pede mudança no banco, e as regras de acesso ficam em um lugar só. O custo: duas pessoas mexendo no mesmo documento ao mesmo tempo disputam a gravação. A versão resolve isso.

### As chaves que existem

São dez documentos sincronizados. A lista sai de `allStores()` em `src/lib/store.ts`, e é a mesma que o `scripts/export-seed.ts` grava no seed.

| `key` | Store no código | O que o documento guarda |
| --- | --- | --- |
| `settings` | `settingsStore` (`src/lib/settingsStore.ts`) | `farm` (nome, cidade, estado, coordenadas e lugar para a previsão do tempo), `contacts` (nome, função, telefone, canais e horário de cada contato), `limits` (limite de atenção e de crítico por grão), `gasLimits` (limites de CO₂), `connection` (rede, intervalo em minutos, dias guardados) e `notify` (resumo diário, hora, atenção à noite, som). |
| `emailSettings` | `emailSettingsStore` (`src/lib/settingsStore.ts`) | `alerts` (mandar e-mail a cada aviso novo), `dailySummary` (mandar resumo diário), `dailyHour` (hora do resumo, em Brasília) e `to` (lista de quem recebe). |
| `silos` | `siloStore` (`src/lib/siloStore.ts`) | Um item por silo, pela chave do silo (`silo-a`): `state` (situação de uso), `level` (altura do grão em metros), `aerating` (aeração ligada ou não) e `care` (o que foi feito com cada aviso: `visto`, `cuidando` ou `resolvido`, com hora e nota). |
| `silo-specs` | `specStore` (`src/lib/siloStore.ts`) | No modo exemplo, os silos criados e as medidas editadas no navegador. O seed grava este documento vazio (`{}`). Com o banco ligado, o cadastro do silo mora nas tabelas `silos`, `cables` e `points`. |
| `stock` | `stockStore` (`src/lib/stockStore.ts`) | `lots` (lote de cada silo: nome, safra, origem, dia de entrada, umidade e impureza na entrada) e `movements` (entradas, saídas e ajustes, com toneladas, placa, ticket e carga ligada). |
| `logistics` | `logisticsStore` (`src/lib/logisticsStore.ts`) | `drivers` (motoristas e veículos), `contracts` (compradores, grão, total e prazo) e `loads` (cargas: dia, período, silo, contrato, motorista, toneladas, situação, ticket e o `token` do link). |
| `calendar` | `calendarStore` (`src/lib/calendarStore.ts`) | Lista de eventos da agenda: dia, hora, tipo (`vistoria`, `expurgo`, `manutencao`, `aeracao`, `amostragem`, `outro`), silo, título, nota, feito e fim da carência do expurgo. |
| `journal` | `journalStore` (`src/lib/journal.ts`) | O diário: lista de registros com hora, silo, tipo, texto e quem fez. |
| `past-alerts` | `pastAlertStore` (`src/lib/pastAlerts.ts`) | Os avisos que já fecharam: chave, silo, ponto, nível, título, detalhe, quando abriu, quando resolveu e a nota. |
| `equipment` | `equipmentStore` (`src/lib/equipmentStore.ts`) | `co2`: a calibração do sensor de CO₂ de cada módulo (leitura ao ar livre, correção, quando e por quem). |

Três stores ficam só no navegador e nunca viram documento no banco: `driver` (etapas e posições de exemplo), `emails` (e-mails de exemplo) e `team` (equipe de exemplo). Com o banco ligado, esses dados vêm das tabelas `load_events`, `load_positions`, `email_log` e `farm_members`.

Os limites de temperatura e de CO₂ que vêm por padrão em `settings` (25 °C para atenção, 35 °C para crítico, 1.500 e 3.000 ppm) são uma proposta que ainda será validada por agrônomo.

### Como funciona a versão

A coluna `version` é um número que só sobe. Quem cuida dela é o navegador (`src/lib/backend/sync.ts` e `syncLogic.ts`). O banco não tem gatilho para isso.

1. Ao abrir, o navegador lê todos os documentos da fazenda e guarda a versão de cada um.
2. Quando o produtor muda algo, o navegador espera 600 ms sem novas mudanças e grava. A gravação é um `update` com duas condições: a `key` certa e a `version` igual à que ele conhece. O valor novo é a versão conhecida mais 1.
3. Se o `update` não mudou nenhuma linha, outra pessoa gravou antes. O navegador lê a versão do servidor. Se ela é maior, ele puxa o documento do servidor em vez de gravar por cima.
4. Se o documento ainda não existe, a primeira mudança cria a linha com `version = 1`. Se duas pessoas criam ao mesmo tempo, a segunda recebe erro de chave repetida e puxa o que a primeira gravou.
5. O que outra pessoa grava chega pelo tempo real. O navegador só aceita se a versão que chegou for maior que a que ele conhece.

O seed segue a mesma regra: ao rodar de novo, substitui o documento e soma 1 na versão. Por isso a plataforma aberta recebe o exemplo novo na hora.

Com o banco ligado, o navegador nunca sobe dados de exemplo. Documento que não existe no banco fica vazio na tela, e a primeira mudança do produtor é que cria o documento.

## Funções SQL

### Como ler a coluna "Quem pode chamar"

| Termo | O que quer dizer |
| --- | --- |
| Logado | Qualquer pessoa com sessão aberta (papel `authenticated` do Supabase). |
| Sem login | Visitante sem conta (papel `anon`). É o caso do motorista. |
| Admin | Logado e presente na tabela `admins`. A função confere por dentro. |
| Servidor | A chave de serviço (`service_role`), o SQL Editor e os relógios do `pg_cron`. |
| Interna | Só outras funções chamam. |

No Supabase, toda função nova nasce liberada para `anon` e `authenticated`. Por isso os arquivos 05, 06, 07 e 09 retiram a permissão com `revoke`, função por função, onde isso importa.

### O que é `security definer` e por que aparece tanto

Uma função comum roda com as permissões de quem chamou, e as regras RLS valem para ela. Uma função `security definer` roda com as permissões do dono do banco e passa por cima das regras. Ela é usada aqui por quatro motivos:

| Motivo | Funções |
| --- | --- |
| Evitar regra em círculo. As regras de quase todas as tabelas perguntam "esta pessoa é membro?". Essa pergunta lê `farm_members`, que também tem regra. Sem `security definer`, a regra chamaria a si mesma. | `my_farm_ids`, `my_role`, `can_edit`, `is_admin` |
| Fazer algo que a pessoa não poderia fazer direto na tabela, com a conferência dentro da função. | `create_farm`, `claim_invites`, todas as `admin_*` |
| Atender quem não tem conta. O motorista só passa pelas funções, e o token é a senha. | `driver_load`, `driver_event`, `driver_undo`, `driver_position` |
| Desempenho. Explicado abaixo. | `can_read_farm`, `last_readings`, `last_air`, `readings_history`, `air_history`, `gas_history` |

O motivo de desempenho está no cabeçalho do `09_historico.sql`. A regra RLS das leituras era conferida linha por linha. Com 30 dias de dados, isso passava de 1 segundo. Nas funções do arquivo 09, a permissão é conferida uma vez só, em `can_read_farm()`, antes de ler. Quem não é da fazenda, nem admin, recebe zero linhas. As tabelas continuam com as regras delas para quem lê direto.

Todas as funções `security definer` fixam `search_path = public`, para não serem enganadas por objetos de outro esquema.

### `01_schema.sql`

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `my_farm_ids()` | Logado | Devolve as fazendas em que a pessoa é membro ativo. As regras de leitura usam esta função. `security definer`. |
| `my_role(p_farm)` | Logado | Devolve o papel da pessoa na fazenda (`dono`, `funcionario`, `tecnico`), ou nada se não é membro ativo. `security definer`. |
| `can_edit(p_farm)` | Logado | Verdadeiro para dono e funcionário. Falso para técnico e para quem não é membro. `security definer`. |
| `create_farm(p_name)` | Logado | Cria a fazenda e põe quem chamou como dono, com o e-mail da conta. Nome vazio vira `Minha fazenda`. Sem login, falha com "precisa estar logado". Devolve o id. `security definer`. |
| `claim_invites()` | Logado | Liga à conta todos os convites feitos para o e-mail de quem entrou e muda o `status` para `ativo`. Devolve quantos convites ligou. `security definer`. |
| `last_readings(p_farm)` | Logado | Primeira versão da consulta da última leitura. É trocada pela versão do arquivo 09. |
| `readings_history(p_farm, p_days, p_step_hours)` | Logado | Primeira versão do histórico de temperatura. É trocada pela versão do arquivo 09. |
| `last_air(p_farm)` | Logado | Primeira versão do último ar. É trocada pela versão do arquivo 09. |

### `03_motorista.sql`

Todas são `security definer` e liberadas para quem não tem login. O token do link é conferido em cada chamada. Token que não existe ou que venceu não passa.

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `driver_load(p_token)` | Sem login e logado | Devolve tudo o que a página do motorista precisa: token, código da carga, resumo, validade, etapas em ordem e a última posição. Devolve vazio (`null`) se o link não existe ou venceu. |
| `driver_event(p_token, p_stage, p_lat, p_lon, p_note, p_ticket_no, p_net_t)` | Sem login e logado | Grava uma etapa. Recusa etapa desconhecida ("etapa desconhecida") e segunda entrega ("entrega já confirmada"). Na entrega, encurta a validade do link para 2 dias. Devolve a carga atualizada. |
| `driver_undo(p_token)` | Sem login e logado | Apaga a última etapa. A entrega confirmada não se desfaz por aqui. Devolve a carga atualizada. |
| `driver_position(p_token, p_lat, p_lon, p_speed, p_accuracy)` | Sem login e logado | Grava a posição do caminhão. Recusa posição fora do mapa ("posição inválida"). Ignora posição que chega menos de 15 segundos depois da anterior. |

### `04_emails.sql`

Este arquivo não cria função. Ele cria as tabelas `email_log` e `alert_notices` e agenda o relógio dos avisos (veja [Relógios](#relógios-pg_cron)).

### `05_estado_de_exemplo.sql`

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `seed_relative(j, base)` | Servidor | Percorre um JSON e troca marcadores de data por datas de verdade, contadas a partir de agora. `__DIA+3__` vira o dia daqui a 3 dias. `__MS-93600000__` vira um instante em milissegundos. `__HD-3+72000__` vira "3 dias atrás, às 20h". |
| `seed_demo_state_farm(p_farm)` | Servidor | Põe o exemplo inteiro numa fazenda pelo id: marca `demo = true`, grava os dez documentos de `farm_state`, os links, etapas e posições do motorista, os e-mails de exemplo e o aviso já avisado do Silo D. No fim chama `seed_demo_history`, se ela existir. `security definer`. |
| `seed_demo_state(p_farm_name)` | Servidor | Acha a fazenda pelo nome (padrão `Fazenda Santa Luzia`) e chama a função de cima. Se não achar, falha pedindo para rodar o arquivo 02 antes. `security definer`. |

### `06_simulacao.sql`

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `simulate_tick()` | Servidor | Uma rodada da central de mentira: uma leitura nova por ponto de cada fazenda de exemplo, o ar de cada silo, a central "falando" e a limpeza das leituras antigas. Devolve um resumo em JSON. `security definer`. Detalhes em [A central de mentira](#a-central-de-mentira). |
| `seed_demo_history(p_farm)` | Servidor | Refaz 30 dias de leituras de hora em hora de uma fazenda de exemplo, com os focos de calor que os avisos antigos contam. Recusa fazenda que não é de exemplo. Devolve quantas leituras gravou. `security definer`. |

### `07_admin.sql`

Todas as `admin_*` são `security definer` e conferem por dentro se quem chamou é admin. As que devolvem lista devolvem zero linhas para quem não é admin. As outras falham com "Só a central de admin da AgroMonitor pode fazer isso.".

De acesso e apoio:

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `is_admin()` | Sem login e logado | Verdadeiro se quem chamou está na tabela `admins`. As regras `admin_tudo` usam esta função. |
| `admin_check()` | Interna | Falha se quem chamou não é admin. As outras funções chamam esta no começo. |
| `gateway_online(p_last)` | Logado | Verdadeiro se a hora informada é das últimas 2 horas. Função comum, sem `security definer`. |

De consulta (só leem):

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `admin_overview()` | Admin | Os números da visão geral: fazendas, fazendas de exemplo, usuários, admins, centrais em contato e sem contato, avisos abertos, e-mails em 24 h, e-mails com erro em 7 dias, leituras em 24 h, cargas com link aberto e se os relógios estão ativos. |
| `admin_farms()` | Admin | Uma linha por fazenda: dono, quantos membros e silos, central e último contato, avisos, e-mails em 7 dias, leituras em 24 h, última leitura, cargas abertas e última mudança nos documentos. |
| `admin_farm(p_farm)` | Admin | O detalhe de uma fazenda: dados, equipe, silos (com chave, cabos, pontos, última leitura e maior temperatura das últimas 3 horas), centrais, avisos, os 50 e-mails mais novos, links abertos e a lista de documentos com versão e tamanho. Falha com "Fazenda não encontrada.". |
| `admin_gateways()` | Admin | Todas as centrais, com fazenda, último contato, bateria, sinal, firmware e leituras em 24 h. |
| `admin_emails(p_limit)` | Admin | Os e-mails mais novos de todas as fazendas. Padrão 100, máximo 1.000. |
| `admin_alerts()` | Admin | Os avisos já avisados de todas as fazendas (`alert_notices`). |
| `admin_users()` | Admin | Todas as contas: e-mail, nome, criação, último acesso, se confirmou o e-mail, se é admin e de quais fazendas é membro. |
| `admin_admins()` | Admin | A lista de admins. |
| `admin_cron()` | Admin | Os relógios do `pg_cron`: nome, agenda, se está ativo, comando e o resultado da última rodada. Sem `pg_cron`, devolve vazio. |

De ação (mudam dados):

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `admin_add(p_email)` | Admin | Dá acesso de admin a uma conta que já existe. Falha se não existe conta com esse e-mail. |
| `admin_remove(p_user)` | Admin | Tira o acesso de admin. Recusa tirar o próprio acesso e recusa deixar a plataforma sem nenhum admin. |
| `admin_set_member(p_farm, p_email, p_role, p_status)` | Admin | Põe uma pessoa na equipe de uma fazenda ou troca o papel dela. Se a conta ainda não existe, cria um convite. Recusa papel fora de `dono`, `funcionario` e `tecnico`. |
| `admin_remove_member(p_farm, p_user)` | Admin | Tira a pessoa da equipe. Aceita o id do usuário ou o id da linha (para convite sem conta). |
| `admin_create_farm(p_name, p_owner_email, p_demo)` | Admin | Cria uma fazenda. Se vier e-mail de dono, já põe na equipe. Recusa nome vazio. Devolve o id. |
| `admin_rename_farm(p_farm, p_name)` | Admin | Troca o nome da fazenda. Recusa nome vazio. |
| `admin_set_demo(p_farm, p_demo)` | Admin | Liga ou desliga a marca de fazenda de exemplo. É o que liga e desliga a simulação nela. |
| `admin_delete_farm(p_farm)` | Admin | Apaga a fazenda e tudo o que é dela. |
| `admin_seed_demo(p_farm)` | Admin | Põe a Fazenda Santa Luzia de exemplo dentro dessa fazenda. Só entra em fazenda vazia ou de exemplo, para nunca cair por cima do trabalho de um cliente. Se a fazenda não tem silos, copia os da fazenda de exemplo mais antiga. Depois troca o nome do exemplo pelo nome da fazenda. Precisa do arquivo 05 já rodado. |
| `admin_copy_demo_silos(p_farm)` | Interna | Copia silos, cabos, pontos e central da fazenda de exemplo mais antiga, sem as leituras. |
| `admin_simulate_tick()` | Admin | Roda uma rodada da simulação na hora. Precisa do arquivo 06 já rodado. |
| `admin_bootstrap(p_email, p_password)` | Servidor (só pelo SQL Editor) | Cria a conta já confirmada e faz dela admin. Se a conta já existe, troca a senha. Pede e-mail válido e senha de 8 caracteres ou mais. É assim que nasce o primeiro admin. |

### `09_historico.sql`

Todas são `security definer` pelo motivo de desempenho explicado acima. Quem não tem login não chama nenhuma.

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `can_read_farm(p_farm)` | Logado e servidor | Verdadeiro para a chave de serviço, para membro ativo da fazenda e para admin. |
| `last_readings(p_farm)` | Logado e servidor | A última leitura de cada ponto da fazenda, já com o código do silo, a posição do cabo, a altura e o código do ponto. Vai direto pelo índice, um ponto por vez. |
| `last_air(p_farm)` | Logado e servidor | A última medida de ar de cada silo. |
| `readings_history(p_farm, p_days, p_step_hours)` | Logado e servidor | A temperatura de cada ponto no passado, em blocos de horas (média do bloco). Padrão: 30 dias em blocos de 6 horas. Devolve uma linha por ponto, com a lista `[[instante_ms, temperatura], …]`. |
| `gas_history(p_farm, p_days, p_step_hours)` | Logado e servidor | Umidade e CO₂ do grão por ponto, nos mesmos blocos. Lista `[[instante_ms, umidade, co2], …]`. |
| `air_history(p_farm, p_days)` | Logado e servidor | O ar de cada silo no passado. De hora em hora nos últimos 3 dias e de 6 em 6 horas antes disso. Uma linha por silo, com a lista `[[instante_ms, co2, temp_dentro, umidade_dentro, temp_fora], …]`. |

O histórico devolve uma linha por ponto, com a lista dentro, para não bater no limite de linhas da API (1.000 linhas no banco local, em `supabase/config.toml`).

## Relógios (`pg_cron`)

| Nome | De quanto em quanto tempo | O que chama | Criado em |
| --- | --- | --- | --- |
| `agromonitor-simulacao` | A cada 5 minutos (`*/5 * * * *`) | `select public.simulate_tick()` | `06_simulacao.sql` |
| `agromonitor-avisos-hora` | De hora em hora, no minuto 5 (`5 * * * *`) | Um `POST` na função de servidor `notify`, com o corpo `{"job":"hora"}` e a chave de serviço, por `net.http_post` (extensão `pg_net`) | `04_emails.sql` |

O relógio dos avisos roda no minuto 5 para as leituras da hora cheia já terem chegado.

O que cada relógio precisa:

| Relógio | Precisa de | Sem isso |
| --- | --- | --- |
| Simulação | Extensão `pg_cron` | A função existe, mas não fica agendada. O arquivo avisa. |
| Avisos | Extensões `pg_cron` e `pg_net`, e dois segredos no Vault do Supabase: `project_url` e `service_role_key` | O relógio não é agendado. O arquivo avisa o que falta. Os e-mails mandados pela plataforma continuam funcionando. |

Os dois arquivos apagam o agendamento antigo antes de criar o novo. Rodar de novo não duplica.

Existe um terceiro relógio escrito no `06_simulacao.sql`, mas ele vem desligado (comentado): `agromonitor-demo-estado`, todo dia às 6h, para refazer o exemplo e manter cargas, agenda e diário em volta de hoje. Ligar esse relógio apaga o que foi mudado na fazenda de exemplo.

Comandos úteis no SQL Editor:

```sql
select * from cron.job
select public.simulate_tick()
select cron.unschedule('agromonitor-simulacao')
```

A tela Sistema da central de admin mostra os mesmos relógios pela função `admin_cron` (veja [13-central-de-admin.md](13-central-de-admin.md)).

## Tempo real (Realtime)

O Supabase avisa o navegador quando uma linha muda nas tabelas que estão na publicação `supabase_realtime`.

| Tabela | Publicada por | Quem escuta no navegador |
| --- | --- | --- |
| `farm_state` | `01_schema.sql` | `src/lib/backend/sync.ts`. Recebe o documento que outra pessoa gravou. |
| `gateways` | `01_schema.sql` | `src/lib/backend/sync.ts`. Quando a central fala, relê as leituras. |
| `farm_members` | `01_schema.sql` | Publicada. Não achei tela que escute. |
| `silos` | `01_schema.sql` | Publicada. Não achei tela que escute. |
| `load_events` | `03_motorista.sql` | `src/lib/backend/driver.ts`. A Expedição vê as etapas do motorista. |
| `load_positions` | `03_motorista.sql` | `src/lib/backend/driver.ts`. O mapa anda sozinho. |

`readings` e `air_readings` não são publicadas. Seriam linhas demais. O navegador fica sabendo de leitura nova porque a central atualiza `gateways.last_seen_at` a cada envio.

Nas inclusões e nas mudanças, o tempo real segue as regras RLS: cada pessoa só recebe a linha que ela pode ler.

## Os arquivos SQL

### O que é cada um

| Arquivo | O que cria | Pode rodar de novo? |
| --- | --- | --- |
| `01_schema.sql` | A extensão `pgcrypto`, as nove tabelas principais, as funções de acesso, as consultas, as permissões, as regras RLS e a publicação do tempo real. | No computador, sim: apaga e recria tudo. Na nuvem, só uma vez (veja o pacote para colar). |
| `02_dados_de_exemplo.sql` | A conta de exemplo, a Fazenda Santa Luzia, dois convites, a central, os 6 silos, cabos, pontos, 3 dias de leituras e 24 horas de ar. | Sim. Se a fazenda já existe para a conta, não faz nada. |
| `03_motorista.sql` | `load_links`, `load_events`, `load_positions`, as quatro funções do motorista, as regras e o tempo real da rota. | No computador, sim. |
| `04_emails.sql` | `email_log`, `alert_notices` e o relógio dos avisos. | No computador, sim. |
| `05_estado_de_exemplo.sql` | As funções do seed e o estado inteiro da fazenda de exemplo. **Arquivo gerado.** | Sim, quantas vezes quiser. Recoloca as datas em volta de hoje. |
| `06_simulacao.sql` | `sim_mutes`, `simulate_tick`, `seed_demo_history` e o relógio da simulação. No fim, preenche os 30 dias de história se faltarem e roda uma rodada. | Sim. |
| `07_admin.sql` | `admins`, `is_admin`, a regra `admin_tudo` nas tabelas e todas as funções `admin_*`. Não cria nenhuma conta. | Sim. |
| `08_admin_local_de_exemplo.sql` | Uma conta de admin de exemplo, pela função `admin_bootstrap`. **Só para o banco local.** A conta de exemplo local tem senha definida no arquivo. Este arquivo não entra no pacote para colar. | Sim. |
| `09_historico.sql` | `can_read_farm` e as consultas rápidas (`last_readings`, `last_air`, `readings_history`, `air_history`, `gas_history`). Só funções, nenhuma tabela. | Sim. |

### A ordem de rodar

A ordem de rodar não é a ordem dos números.

| Onde | Ordem | Quem decide |
| --- | --- | --- |
| Na nuvem (pacote para colar) | 01, 03, 04, 07, 02, 05, 06, 09 | A lista `SQL_ORDER` em `scripts/colar.mjs` |
| No computador (banco local) | Primeiro as migrações em ordem de número: 01, 03, 04, 06, 07, 09. Depois o seed: 02, 05, 08. | `scripts/db.mjs` (`npm run db:start` e `npm run db:reset`) |

Por que funciona nas duas ordens:

- O `09` usa `is_admin()`, que nasce no `07`. Por isso ele vem depois do admin.
- O `05` chama `seed_demo_history` só se ela existir. No computador ela já existe (o `06` rodou antes) e os 30 dias de leituras nascem no seed. Na nuvem ela ainda não existe, e é o final do `06` que preenche os 30 dias, ao ver uma fazenda de exemplo com pouca história.
- No computador o `06` roda antes de existir fazenda. A primeira rodada da simulação não acha nada e não faz nada.

### Quais são gerados

| Arquivo ou pasta | Gerado por | A partir de |
| --- | --- | --- |
| `supabase/05_estado_de_exemplo.sql` | `npm run db:seed-estado` (`scripts/export-seed.ts`) | Os dados de exemplo do código: `src/data/farm.ts` e os stores de `src/lib`. |
| `supabase/migrations/` | `npm run db:migrations` (`scripts/db.mjs`) | Cópia dos `supabase/0N_*.sql` que não são de exemplo. |
| `supabase/seed.sql` | `npm run db:migrations` | Junção dos arquivos de exemplo: 02, 05 e 08. |
| `supabase/colar/` | `npm run db:colar` (`scripts/colar.mjs`) | Os `supabase/0N_*.sql` e as funções de `supabase/functions/`. |

Regra de trabalho: edite sempre os `supabase/0N_*.sql` (menos o 05) e gere o resto. Para mudar o 05, mude o dado de exemplo no código e rode `npm run db:seed-estado`.

O `export-seed.ts` usa o mesmo conteúdo que o modo exemplo mostra no navegador. Ele troca cada data por um marcador relativo a hoje, e a função `seed_relative` desfaz a troca na hora de rodar. Por isso o arquivo não envelhece.

### O pacote `supabase/colar/`

Serve para instalar tudo pelo painel do Supabase, colando, sem linha de comando. `npm run db:colar` apaga e recria o conteúdo gerado.

| Caminho | O que é |
| --- | --- |
| `01_tudo.sql` | Os oito arquivos SQL na ordem certa, com separadores. Cola uma vez só. |
| `separados/1_schema.sql` a `separados/8_historico.sql` | Os mesmos oito, um por arquivo, numerados na ordem de rodar. |
| `separados/extra_relogio_dos_avisos.sql` | Só o trecho do relógio dos avisos, tirado do `04_emails.sql`. Roda depois de guardar os dois segredos no Vault. Pode rodar quantas vezes quiser. |
| `separados/extra_dados_simulados.sql` | Para quem já instalou e quer só atualizar os dados simulados. Junta o `09`, o `05` e o `06`: traz as consultas do histórico e refaz a Fazenda Santa Luzia (documentos, cargas, agenda, avisos, e-mails e 30 dias de leituras) em volta de hoje. Não cria nem apaga tabela e não toca nas fazendas dos clientes. O que foi mudado à mão na fazenda de exemplo volta ao começo. |
| `functions/ingest.ts`, `send-email.ts`, `notify.ts`, `admin.ts` | Cada função de servidor num arquivo só, com o conteúdo de `_shared/` colado dentro. O topo de cada arquivo diz o nome, se "Verify JWT" fica desligado e quais segredos usa. |
| `ABRIR.html` | O mesmo passo a passo numa página, com botão de copiar em cada pedaço. Fica só no computador (está no `.gitignore`). |
| `LEIA-ME.md` | O passo a passo. É escrito à mão e o script não mexe nele. |

O que o script muda nos SQL para eles serem seguros na nuvem:

- Tira todo `drop table`. No computador os arquivos apagam e recriam as tabelas. Na nuvem isso levaria embora os dados dos clientes.
- Põe uma trava no começo dos arquivos que criam tabelas (`01`, `03` e `04`). Se a tabela já existe, o SQL para com a mensagem "Este projeto já tem as tabelas do AgroMonitor" e não muda nada.
- Troca a senha da conta de exemplo por uma senha sorteada, que ninguém conhece. O script falha se a senha de exemplo sobrar em algum arquivo.
- Deixa de fora o `08_admin_local_de_exemplo.sql`. Na nuvem, o admin nasce com `admin_bootstrap`, pelo SQL Editor.

## A fazenda de exemplo

### O que o seed cria

O `02_dados_de_exemplo.sql` cria a parte que mora em tabelas:

- Uma conta de exemplo (`demo@exemplo.com`), já confirmada. Se a conta já existe, ela é só reaproveitada.
- A **Fazenda Santa Luzia**, em Ribeirão Preto, SP, marcada com `demo = true`, com a conta de exemplo como dono.
- Dois convites de exemplo: um funcionário e um técnico.
- Uma central chamada `Central`.
- Seis silos, com um ponto a cada 2 metros a partir de 1 metro de altura:

| `code` | Nome | Grão | Capacidade | Altura | Diâmetro | Cabos | Pontos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `silo-a` | Silo A | Feijão | 500 t | 12 m | 8 m | 3 | 18 |
| `silo-b` | Silo B | Trigo | 1.000 t | 16 m | 10 m | 5 | 40 |
| `silo-c` | Silo C | Milho | 800 t | 14 m | 10 m | 5 | 35 |
| `silo-d` | Silo D | Café | 300 t | 10 m | 7 m | 3 | 15 |
| `silo-e` | Silo E | Soja | 1.200 t | 18 m | 12 m | 5 | 45 |
| `silo-f` | Silo F | Arroz | 400 t | 12 m | 8 m | 3 | 18 |

- Os cabos se chamam Oeste, Centro e Leste (silo de 3 cabos) ou Oeste, Norte, Centro, Sul e Leste (silo de 5 cabos).
- O código de cada ponto junta a letra do silo, o cabo e o ponto: `A-C1-P1`, `A-C1-P2` e assim por diante.
- A chave de cada silo (`device_key`) é fixa no exemplo, para o simulador e para os testes: `a0000000-0000-4000-8000-00000000000a` no Silo A, até o final `…00f` no Silo F.
- Três dias de leituras de hora em hora por ponto e 24 horas de ar por silo.

O `05_estado_de_exemplo.sql` cria o resto:

- Os dez documentos de `farm_state`: configurações, contatos e limites, e-mails, silos, estoque, motoristas, contratos e cargas, agenda, diário, avisos antigos e calibração dos sensores.
- Um link de motorista para cada carga aberta, com etapas e posições do caminhão.
- E-mails de exemplo em `email_log`, todos com status `simulado` e marcados com `provider_id = 'exemplo'`, para o arquivo poder rodar de novo sem duplicar.
- O aviso do Silo D em `alert_notices`, como já avisado. Assim o relógio não manda de novo no mesmo nível.
- Trinta dias de leituras, pela função `seed_demo_history`.

Os links do motorista são únicos no banco inteiro. Se outra fazenda já usa os tokens do exemplo, a fazenda nova ganha os mesmos tokens com um final próprio.

### A história de 30 dias

`seed_demo_history` apaga as leituras dos seis silos do exemplo e grava 720 leituras por ponto (uma por hora, 30 dias), mais o ar de cada silo. A temperatura de base fica perto do pico de cada silo, um pouco mais quente no fundo e no centro, com uma onda lenta e um pouco de ruído.

Por cima da base entram sete focos de calor. Cada foco sobe devagar até a hora em que o aviso abriu e desce até a hora em que foi resolvido. Os pontos vizinhos sentem um quarto do efeito. Os focos combinam com os avisos antigos do exemplo:

| Silo | Cabo e altura | Temperatura no auge | Situação |
| --- | --- | --- | --- |
| Silo D | Centro, 3 m | 32,1 °C | Aberto agora |
| Silo C | Centro, 7 m | 25,8 °C | Aberto agora |
| Silo A | Centro, 7 m | 26,4 °C | Já resolvido |
| Silo F | Oeste, 9 m | 27,1 °C | Já resolvido |
| Silo E | Centro, 3 m | 31,4 °C | Já resolvido |
| Silo A | Leste, 3 m | 25,8 °C | Já resolvido |
| Silo D | Oeste, 1 m | 26,2 °C | Já resolvido |

Para a tela mostrar um sensor parado, a função também apaga as últimas 26 horas do sensor do Silo C (cabo Oeste, 3 m) e deixa esse ponto mudo por 5 dias.

### A central de mentira

`simulate_tick()` faz o papel da central dentro do próprio banco. Roda a cada 5 minutos e só mexe em fazendas com `demo = true`. Em cada rodada:

| O que | Como |
| --- | --- |
| Temperatura de cada ponto | Parte da última leitura e anda 15% do caminho até o alvo, com um pouco de ruído. O alvo fica perto do pico do silo, mais quente no fundo e no centro. Nunca sai de 5 a 45 °C. |
| Foco do Silo D | O ponto do cabo do centro, a 3 m, tem alvo de 32,1 °C. Os vizinhos acompanham um pouco. |
| Silo C | O ponto do cabo do centro, a 7 m, tem alvo de 25,8 °C. |
| Umidade do grão | Perto de 13%, entre 11 e 15%, um pouco mais onde esquenta. |
| CO₂ do grão | Perto de 460 ppm em silo calmo. No foco sobe até cerca de 2.000 ppm. |
| Ar do silo | A temperatura de dentro segue a média do grão. A de fora segue a hora do dia em Brasília. O CO₂ do ar do Silo D sobe junto com o foco. |
| A central | `last_seen_at` vira agora. Bateria e sinal variam um pouco. Se a fazenda não tem central, cria uma. |
| Sensor mudo | De vez em quando um ponto fica de 2 a 4 horas sem mandar (tabela `sim_mutes`). |
| Limpeza | Uma vez por hora, do que tem entre 2 e 4 dias, fica só a leitura da hora cheia. Leituras, ar e posições de caminhão com mais de 30 dias são apagados. A tabela não cresce para sempre. |

A função devolve um resumo como este:

```json
{ "fazendas": 1, "leituras": 171, "ar": 6, "sensores_mudos": 0, "em": "2026-12-29T12:00:00+00:00" }
```

Jeitos de rodar a simulação:

| Jeito | Como |
| --- | --- |
| Sozinha | O relógio `agromonitor-simulacao`, a cada 5 minutos. |
| Na hora, pelo SQL Editor | `select public.simulate_tick()` |
| Na hora, pela central de admin | A função `admin_simulate_tick` (veja [13-central-de-admin.md](13-central-de-admin.md)). |
| Mais seguido, no computador | `npm run db:simular`: chama a função a cada 60 segundos. Com `--once`, uma vez só. |
| Pelo caminho da central de verdade | `npm run db:simular:central` (`scripts/simulate-gateway.mjs`): uma central falsa que faz `POST` na função `ingest`, com a chave de cada silo. Precisa de `npm run db:functions` rodando. |

Quando a central de verdade for instalada numa fazenda, desligue a simulação nela com `update public.farms set demo = false where id = '<id da fazenda>'`, ou pela função `admin_set_demo`.

Os números da simulação são inventados para demonstrar a plataforma. Eles não dizem nada sobre um silo de verdade. Os limites usados para marcar atenção e crítico são uma proposta que ainda será validada por agrônomo (veja [17-regras-de-aviso.md](17-regras-de-aviso.md)).

## Extensões e segredos do banco

| Item | Para que serve |
| --- | --- |
| Extensão `pgcrypto` | Gera o hash da senha das contas criadas por SQL (conta de exemplo e `admin_bootstrap`). |
| Extensão `pg_cron` | Os relógios. |
| Extensão `pg_net` | O relógio dos avisos chama a função `notify` pela internet. |
| Segredo `project_url` no Vault | O endereço do projeto, para montar a chamada da função `notify`. |
| Segredo `service_role_key` no Vault | A chave de serviço, que autoriza a chamada da função `notify`. |

Os valores desses segredos nunca vão para o repositório.

## Por dentro

| Caminho | O que tem |
| --- | --- |
| `supabase/01_schema.sql` a `supabase/09_historico.sql` | Os arquivos que a gente edita (menos o 05, que é gerado). |
| `supabase/config.toml` | O projeto local: portas, login, tempo real, limite de 1.000 linhas por consulta. |
| `scripts/db.mjs` | Banco local: migrações, seed, `.env.local`, funções e simulação. |
| `scripts/export-seed.ts` | Gera o `05_estado_de_exemplo.sql`. |
| `scripts/colar.mjs` e `scripts/colar-pagina.mjs` | Geram o pacote `supabase/colar/`. |
| `scripts/simulate-gateway.mjs` | A central falsa que usa a função `ingest`. |
| `src/lib/store.ts` | A base dos stores que viram documentos de `farm_state`. |
| `src/lib/backend/` | O lado do navegador: cliente, sincronização, leituras, motorista, equipe, e-mail e admin. |

Os comandos `npm run db:*` estão listados em [18-codigo-e-comandos.md](18-codigo-e-comandos.md). Os termos estão em [19-glossario.md](19-glossario.md).

[Voltar ao índice](Home.md)
