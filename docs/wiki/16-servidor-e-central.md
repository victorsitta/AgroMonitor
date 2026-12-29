# Servidor e central

Esta página explica o que roda fora do navegador: as quatro funções de servidor (Edge Functions do Supabase) e a conversa da central com elas. Depois explica como o navegador conversa com o banco. No fim há um desenho do caminho de uma leitura, do sensor até o aviso.

As tabelas e as funções SQL citadas aqui estão em [15-banco-de-dados.md](15-banco-de-dados.md). O passo a passo de publicar está em [../banco.md](../banco.md) e em `supabase/colar/LEIA-ME.md`.

## As funções em uma tela

As funções ficam em `supabase/functions/`. Cada uma é um arquivo `index.ts` que roda em Deno.

| Função | Para que serve | Quem chama | Como confere quem chamou |
| --- | --- | --- | --- |
| `ingest` | Recebe as leituras da central e grava no banco. | A central de cada silo. | Pela chave do silo, no cabeçalho `x-device-key`. |
| `notify` | O relógio dos avisos: procura avisos novos e manda. Na hora marcada, manda o resumo diário. | O `pg_cron`, de hora em hora. | Pela chave de serviço ou pelo cabeçalho `x-cron-secret`. |
| `send-email` | Manda um e-mail em nome da fazenda. | O navegador, quando alguém da fazenda dispara um e-mail. | Pelo login da pessoa, que precisa ser membro ativo da fazenda. |
| `admin` | As ações da central de admin que precisam da chave de serviço. | O navegador, na central de admin. | Pelo login da pessoa, que precisa estar na tabela `admins`. |

A pasta `_shared/` não é uma função. Ela guarda o código que `send-email`, `notify` e `admin` usam em comum:

| Arquivo | O que tem |
| --- | --- |
| `_shared/emailTemplates.ts` | Os seis modelos de e-mail, os tipos dos dados de cada um e os dados de exemplo para a prévia. O navegador importa este mesmo arquivo para montar a prévia na tela. |
| `_shared/mailer.ts` | O envio em si: monta o e-mail, manda pelo Resend ou marca como simulado, e grava em `email_log`. Também traz os cabeçalhos de CORS e a conferência de e-mail válido. |

### "Verify JWT" desligado nas quatro

O painel do Supabase tem uma opção por função chamada "Verify JWT". Ligada, o próprio Supabase recusa toda chamada sem um login válido, antes de a função rodar. Neste projeto as quatro funções ficam com ela **desligada**. Nenhuma fica aberta: cada uma confere por dentro quem chamou.

| Função | Por que fica desligado |
| --- | --- |
| `ingest` | A central não tem login. Ela manda a chave do silo. |
| `send-email` | A função confere o login por dentro. A conferência do painel pode recusar os logins no formato novo de assinatura (ES256). |
| `notify` | Quem chama é o relógio, com a chave de serviço ou com `x-cron-secret`. |
| `admin` | A função confere por dentro o login e se a pessoa é admin. Mesmo motivo do formato novo. |

Essa lista é a de `scripts/colar.mjs`, que escreve o aviso no topo de cada arquivo de `supabase/colar/functions/`. No computador, `npm run db:functions` também sobe todas com `--no-verify-jwt`.

### Segredos e variáveis

Só os nomes. Os valores nunca vão para o repositório.

| Nome | Quem usa | Para quê | Obrigatório? |
| --- | --- | --- | --- |
| `SUPABASE_URL` | As quatro | Endereço do projeto. O Supabase põe sozinho. | Automático |
| `SUPABASE_ANON_KEY` | `send-email`, `admin` | Conferir o login de quem chamou. O Supabase põe sozinho. | Automático |
| `SUPABASE_SERVICE_ROLE_KEY` | As quatro | Gravar no banco por cima das regras. O Supabase põe sozinho. | Automático |
| `APP_URL` | `send-email`, `notify`, `admin` | Endereço do site, para os links dos e-mails e dos convites. Há um padrão no código. | Sim, na nuvem |
| `RESEND_API_KEY` | `send-email`, `notify`, `admin` | Mandar e-mail de verdade pelo Resend. | Não. Sem ela o e-mail fica como simulado. |
| `EMAIL_FROM` | `send-email`, `notify`, `admin` | Remetente dos e-mails. Há um padrão no código. | Só com Resend |
| `CRON_SECRET` | `notify` | Chamar o relógio por fora do banco, com o cabeçalho `x-cron-secret`. | Não |
| `INGEST_SECRET` | `ingest` | Proteção extra: a central também manda `x-ingest-secret`. | Não |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | `notify` | Mandar aviso por WhatsApp (API da Meta). | Não |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | `notify` | Mandar SMS e fazer ligação (Twilio). | Não |

No computador, os segredos ficam em `supabase/.env.local`, copiado de `supabase/.env.example` na primeira vez. Esse arquivo não vai para o git. Na nuvem, ficam nos segredos das Edge Functions do projeto.

## `ingest`: a porta de entrada das leituras

Arquivo: `supabase/functions/ingest/index.ts`.

### Para que serve e quem chama

A central de cada silo chama esta função para entregar as leituras. A função confere a chave, traduz o código de cada ponto, grava as leituras do grão e do ar e anota que a central falou. Só ela (e a simulação) grava em `readings` e `air_readings`.

### Endereço

| Onde | Endereço |
| --- | --- |
| No computador | `http://127.0.0.1:54321/functions/v1/ingest` |
| Na nuvem | `<endereço do projeto>/functions/v1/<nome da função>` |

No projeto da nuvem, esta função foi criada pelo painel com o nome sorteado `smooth-task`, e o endereço de uma função não muda depois. O navegador sabe disso: `ingestUrl()` em `src/lib/backend/supabase.ts` usa `ingest` no banco local e `smooth-task` na nuvem. A variável `VITE_INGEST_FUNCTION` troca o nome, se um dia a função for recriada. O endereço certo aparece em Configurações, na aba da conexão da central (veja [11-configuracoes.md](11-configuracoes.md)).

### Como se autentica

| Cabeçalho | O que é | Obrigatório? |
| --- | --- | --- |
| `x-device-key` | A chave do silo (`silos.device_key`), em formato UUID. Cada silo tem a sua. | Sim |
| `x-ingest-secret` | Um segredo igual para todas as centrais. | Só se o segredo `INGEST_SECRET` estiver definido no servidor |
| `Content-Type` | `application/json` | Sim |

A chave do silo aparece em Configurações, na aba da conexão da central. Quem tem a chave grava leituras naquele silo. Trate a chave como uma senha.

### O que a central envia

Método `POST`. O corpo completo:

```json
{
  "at": "2026-12-29T12:00:00Z",
  "battery": 88,
  "signal": -72,
  "firmware": "1.4.2",
  "readings": [
    { "code": "A-C1-P1", "temp": 23.9, "co2": 470, "moisture": 13.0 },
    { "code": "A-C1-P2", "temp": 24.1, "co2": 476, "moisture": 13.1 },
    { "code": "A-C1-P3", "temp": 24.5, "co2": 480, "moisture": 13.1 }
  ],
  "air": { "co2": 470, "temp_in": 25.1, "humidity_in": 60, "temp_out": 23.4 }
}
```

| Campo | O que é | Regras |
| --- | --- | --- |
| `at` | Hora da leitura. | Opcional. Data no formato ISO. Sem ela, vale a hora em que o servidor recebeu. A mesma hora vale para todas as leituras do envio. |
| `battery` | Bateria de reserva da central, em %. | Opcional. Número inteiro de 0 a 100. |
| `signal` | Sinal da central, em dBm. | Opcional. Número de −150 a 0. É arredondado ao gravar. |
| `firmware` | Versão do programa da central. | Opcional. Texto. Guarda até 40 caracteres. |
| `readings` | Lista de leituras do grão. | Obrigatório. No máximo 500 leituras por envio. Pode vir vazia se o envio trouxer `air`. |
| `readings[].code` | Código do ponto, como `A-C1-P3`. | Obrigatório. Texto não vazio. |
| `readings[].temp` | Temperatura em °C. | Obrigatório. Número de −60 a 120. |
| `readings[].co2` | CO₂ no grão, em ppm. | Opcional. Número. |
| `readings[].moisture` | Umidade do grão, em %. | Opcional. Número. |
| `air` | O ar do silo. | Opcional. Se vier, precisa ter pelo menos um dos quatro campos. |
| `air.co2` | CO₂ do ar dentro do silo, em ppm. | Opcional. Número. |
| `air.temp_in` | Temperatura do ar dentro, em °C. | Opcional. Número. |
| `air.humidity_in` | Umidade do ar dentro, em %. | Opcional. Número. |
| `air.temp_out` | Temperatura do ar de fora, em °C. | Opcional. Número. |

### O formato antigo

Ainda é aceito um envio com um valor só:

```json
{ "sensor_code": "A-C1-P3", "value": 24.5 }
```

Ele vira uma leitura de temperatura do ponto `A-C1-P3`. O campo `battery` também é aceito nesse formato. A função trata o envio como antigo quando vem `sensor_code` e não vem `readings`.

### Como o código do ponto é achado

1. A função procura na tabela `silos` o silo que tem aquela `device_key`. Com isso ela sabe o silo e a fazenda.
2. Ela lê todos os pontos desse silo na tabela `points` e monta uma lista por código.
3. Para cada leitura, procura o código nessa lista. A comparação ignora maiúsculas e minúsculas e espaços nas pontas.
4. Código achado vira uma linha em `readings`. Código não achado vai para a lista `ignoradas` da resposta e não é gravado.

Como a busca é só dentro do silo da chave, uma central não consegue gravar em ponto de outro silo. O código de cada ponto é único dentro do silo. Na fazenda de exemplo, o código junta a letra do silo, o cabo e o ponto: `A-C1-P3` é o Silo A, cabo 1, ponto 3.

### O que a função grava

| Onde | O quê |
| --- | --- |
| `readings` | Uma linha por leitura com código conhecido. |
| `air_readings` | Uma linha com o ar do silo, se o envio trouxe `air`. |
| `gateways` | Atualiza a primeira central da fazenda: `last_seen_at` com a hora do envio e, se vieram, bateria, sinal e firmware. Se a fazenda ainda não tem central, cria uma. |

A mudança em `gateways` é o que avisa o navegador, pelo tempo real, de que chegou leitura nova.

Não há trava contra envio repetido. O mesmo envio mandado duas vezes grava duas vezes.

### A resposta

Quando dá certo, a resposta tem o código 201:

```json
{
  "ok": true,
  "gravadas": 3,
  "ar": true,
  "ignoradas": [],
  "at": "2026-12-29T12:00:00.000Z"
}
```

| Campo | O que diz |
| --- | --- |
| `gravadas` | Quantas leituras do grão foram gravadas. |
| `ar` | Se o ar do silo foi gravado. |
| `ignoradas` | Os códigos que o servidor não conhece neste silo. Se esta lista não vem vazia, há ponto mal cadastrado ou código escrito errado na central. |
| `at` | A hora que ficou valendo para o envio. |

Um `GET` no mesmo endereço não grava nada. Ele devolve um lembrete de como usar:

```json
{ "ok": true, "servico": "agromonitor-ingest", "uso": "POST com header x-device-key e corpo { readings: [{ code, temp }], air?, battery?, signal? }" }
```

### Erros

Todo erro volta como JSON com o campo `error`. Os erros de banco trazem também `detalhe`.

| Código | Mensagem | Quando |
| --- | --- | --- |
| 405 | `use POST` | Método diferente de `POST`, `GET` e `OPTIONS`. |
| 401 | `segredo da central inválido (header x-ingest-secret)` | `INGEST_SECRET` está definido e o cabeçalho não bate. |
| 401 | `chave da central inválida (header x-device-key)` | A chave não veio ou não tem formato de UUID. |
| 401 | `chave da central inválida` | Nenhum silo tem essa chave. |
| 400 | `envie um JSON com as leituras` | O corpo não é um JSON. |
| 400 | `envie sensor_code e value` | Formato antigo sem o número em `value`. |
| 400 | `envie readings: [{ code, temp }]` | Faltou a lista `readings`. |
| 400 | `no máximo 500 leituras por envio` | Lista grande demais. |
| 400 | `cada leitura precisa de code e temp` | Item da lista que não é um objeto. |
| 400 | `leitura sem code` | Leitura sem código. |
| 400 | `leitura <código>: temp precisa ser um número` | Temperatura ausente ou que não é número. |
| 400 | `leitura <código>: temp fora da faixa (−60 a 120 °C)` | Temperatura impossível. |
| 400 | `leitura <código>: co2 e moisture precisam ser números` | CO₂ ou umidade que não é número. |
| 400 | `at precisa ser uma data ISO (2026-12-29T12:00:00Z)` | Hora em formato errado. |
| 400 | `battery precisa ser um inteiro de 0 a 100` | Bateria fora da faixa. |
| 400 | `signal precisa ser o sinal em dBm (−150 a 0)` | Sinal fora da faixa. |
| 400 | `firmware precisa ser texto` | Firmware que não é texto. |
| 400 | `air precisa ser um objeto { co2, temp_in, humidity_in, temp_out }` | `air` que não é objeto. |
| 400 | `air: todos os campos precisam ser números` | Algum campo do ar que não é número. |
| 400 | `air veio vazio` | `air` sem nenhum dos quatro campos. |
| 404 | `nenhum ponto conhecido neste envio` | Nenhum código foi reconhecido e não veio `air`. A resposta traz a lista `ignoradas`. |
| 500 | `falha ao procurar o silo da chave`, `falha ao ler os pontos do silo`, `falha ao gravar as leituras`, `falha ao gravar o ar do silo` | O banco respondeu com erro. |

Um erro 400 recusa o envio inteiro: nenhuma leitura é gravada. Já um código desconhecido no meio de códigos bons não é erro: os bons são gravados e o desconhecido volta em `ignoradas`.

### Testar sem central

`npm run db:simular:central` roda `scripts/simulate-gateway.mjs`. Ele entra como a conta de exemplo, lê os silos com as chaves e os códigos dos pontos e faz como a central faria: um `POST` por silo, a cada 60 segundos. Precisa de `npm run db:start` e `npm run db:functions` rodando. Com `--once`, manda uma vez e sai.

## `notify`: o relógio dos avisos

Arquivo: `supabase/functions/notify/index.ts`.

### Para que serve e quando roda

De hora em hora, esta função olha todas as fazendas. Para cada silo, ela decide o nível pela última leitura. Se há aviso novo, manda. Na hora que a fazenda escolheu, manda o resumo do dia.

Quem chama é o relógio `agromonitor-avisos-hora` do `pg_cron`, no minuto 5 de cada hora, com o corpo `{"job":"hora"}`. O minuto 5 dá tempo para as leituras da hora cheia chegarem. O relógio só existe se as extensões `pg_cron` e `pg_net` estiverem ligadas e os dois segredos estiverem no Vault (veja [15-banco-de-dados.md](15-banco-de-dados.md)). No banco local ele não é agendado.

O navegador não chama esta função. Com o banco ligado, os avisos por e-mail e o resumo diário saem só daqui. No modo exemplo, quem faz esse papel é o próprio navegador (`src/lib/emailNotify.ts`), enquanto a plataforma está aberta.

### Como se autentica

A chamada precisa de uma destas duas coisas:

| Cabeçalho | Valor |
| --- | --- |
| `Authorization` | `Bearer` mais a chave de serviço do projeto. É o que o relógio do banco usa. |
| `x-cron-secret` | O valor do segredo `CRON_SECRET`. Serve para chamar por fora do banco. Só vale se o segredo estiver definido. |

Sem nenhuma das duas, a função responde 401.

### Entrada e saída

O relógio:

```json
{ "job": "hora" }
```

O valor `"resumo-diario"` em `job` faz o mesmo caminho. O campo opcional `hour` (de 0 a 23) força a hora usada para decidir o resumo. Sem ele, vale a hora de agora em Brasília.

A resposta:

```json
{
  "ok": true,
  "hour": 7,
  "provider": "simulado",
  "farms": [
    { "farm": "Fazenda Santa Luzia", "alerts": 1, "summary": true, "recipients": 1, "phone": 0 }
  ]
}
```

| Campo | O que diz |
| --- | --- |
| `hour` | A hora usada (Brasília). |
| `provider` | `resend` se há chave do Resend, `simulado` se não há. |
| `farms[].alerts` | Quantos avisos viraram e-mail nesta rodada. |
| `farms[].summary` | Se o resumo diário saiu nesta rodada. |
| `farms[].recipients` | Quantos endereços recebem e-mail nesta fazenda. |
| `farms[].phone` | Quantos envios por telefone deram certo. |

Se uma fazenda falha, as outras seguem. A que falhou volta com tudo zerado e o erro vai para o log da função.

### Como decide o nível de cada silo

A função lê os silos, a última leitura de cada ponto (`last_readings`) e três documentos de `farm_state`: `settings`, `emailSettings` e `silos`.

Só valem as leituras das últimas 3 horas. Dentro delas, conta o ponto mais quente do silo.

| Condição | Nível |
| --- | --- |
| Ponto mais quente igual ou acima do limite crítico do grão | `critico` |
| Ponto mais quente igual ou acima do limite de atenção do grão | `atencao` |
| Silo com grão, que já mandou leitura algum dia, mas sem nenhuma leitura nas últimas 3 horas | `atencao`, com o título "Sensores pararam de enviar" |
| Nenhum dos casos acima | `normal` |

Os limites vêm de `settings.limits`, por grão. Se a fazenda não definiu, valem 25 °C para atenção e 35 °C para crítico. **Esses limites e essas regras são uma proposta que ainda será validada por agrônomo.**

Esta é uma versão simples das regras da plataforma. Ela olha só o ponto mais quente contra o limite. As regras completas, com subida em 7 dias e foco contra os vizinhos, rodam no navegador e estão em [17-regras-de-aviso.md](17-regras-de-aviso.md). Por isso o que o relógio avisa pode ser menos do que a tela de alertas mostra.

Um silo calmo, com tudo normal, só quer dizer que nenhuma regra disparou. Não quer dizer que o silo está seguro.

Um aviso conta como aberto quando as três coisas valem:

- o silo não está marcado como vazio,
- o nível não é `normal`,
- o aviso não foi marcado como resolvido na plataforma.

A chave do aviso do relógio é uma por silo: o código do silo mais `/geral` (por exemplo, `silo-d/geral`). A conferência de "resolvido" olha essa chave dentro de `care`, no documento `silos`.

### O texto do aviso

| Caso | Título | O que fazer (na ordem) |
| --- | --- | --- |
| Atenção | Grão esquentando | Acompanhe este ponto nas próximas 24 h. Ligue a aeração se o ar de fora estiver mais frio que o grão. |
| Crítico | Temperatura alta | Avise o responsável técnico agora. Ligue a aeração se o ar de fora estiver mais frio que o grão. Não entre no silo. |
| Silo em expurgo, em qualquer nível | O título do nível | Avise o responsável pelo expurgo agora. Não ligue a aeração até ele liberar. Não entre no silo. |
| Sensores mudos | Sensores pararam de enviar | Veja se a central está ligada. Enquanto isso, este silo não gera alerta de temperatura. |

O detalhe diz a temperatura do ponto mais quente, o limite passado e o grão.

### Para quem manda e por qual canal

**E-mail.** Sai se a fazenda deixou ligado o aviso por e-mail (`emailSettings.alerts`) e há pelo menos um endereço. Quem recebe:

1. A lista de endereços de `emailSettings.to`, se tiver algum.
2. Se a lista está vazia, os e-mails da equipe ativa da fazenda (`farm_members`).

O e-mail usa o modelo `aviso-alerta` e passa pelo mesmo envio de `send-email`: sai pelo Resend ou fica como simulado, e sempre é gravado em `email_log`.

**Telefone.** Sai para os contatos de `settings.contacts`, pelos canais marcados em cada contato. Só funciona se os segredos do provedor existirem. Sem eles, o aviso vai só por e-mail.

| Canal | Provedor | Segredos | Quando sai |
| --- | --- | --- | --- |
| WhatsApp | API da Meta | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Atenção e crítico. |
| SMS | Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Atenção e crítico. |
| Ligação | Twilio | Os mesmos do SMS | Só crítico. A ligação lê o texto do aviso em português. |

O telefone é convertido para o formato internacional, com `+55` na frente quando falta.

### Horários

| Regra | Como é |
| --- | --- |
| Fuso | Brasília, fixo em 3 horas atrás do horário universal, sem horário de verão. |
| Dia | Das 6h às 20h. |
| Aviso crítico | Vai para todos os contatos, a qualquer hora. |
| Aviso de atenção de dia | Vai para todos os contatos. |
| Aviso de atenção de noite | Vai só para os contatos marcados para receber a qualquer hora (`hours` igual a `sempre`). |
| E-mail | Sai na hora em que o aviso é visto, de dia ou de noite. |

### A regra de não repetir (`alert_notices`)

Sem esta regra, um silo quente geraria um e-mail por hora. A tabela `alert_notices` guarda, por fazenda, a chave de cada aviso já mandado e o nível em que foi mandado.

1. A função lê os avisos já avisados da fazenda.
2. Para cada aviso aberto agora: se já foi avisado **no mesmo nível**, pula. Se é novo, ou se o nível mudou (de atenção para crítico, ou o contrário), manda e grava a chave com o nível novo.
3. Todo aviso que estava na tabela e não está mais aberto é apagado dela. Assim, se o problema voltar, o aviso sai de novo.

A chave é anotada mesmo quando a fazenda desligou o e-mail ou não tem ninguém para receber.

O seed da fazenda de exemplo já deixa o aviso do Silo D anotado como avisado, em atenção. Por isso o relógio não manda esse aviso de novo enquanto o nível não mudar.

### O resumo diário

Sai quando as quatro coisas valem:

- a fazenda deixou o resumo ligado (`emailSettings.dailySummary`),
- a hora da rodada é a hora escolhida (`emailSettings.dailyHour`, padrão 7h),
- há pelo menos um endereço para receber,
- ainda não existe nenhum `resumo-diario` desta fazenda em `email_log` desde a meia-noite de hoje, em Brasília.

A plataforma oferece as horas 6, 7, 8, 18, 19 e 20. Como o relógio roda no minuto 5, o resumo das 7h sai às 7h05.

O resumo usa o modelo `resumo-diario` e leva:

| Parte | De onde vem |
| --- | --- |
| Silos | Todos os silos da fazenda. Para cada um: o grão, o ponto mais quente, a situação (normal, atenção, crítico, vazio ou sem medição) e se tem aviso aberto. |
| Cargas de hoje | As cargas do dia que não foram canceladas, do documento `logistics`: motorista, comprador, toneladas (o líquido do ticket, ou o planejado) e situação. |
| O que fazer hoje | O primeiro passo de cada aviso aberto. Se há carga de hoje ainda não entregue, entra uma linha pedindo para conferir na balança. |

### O formato antigo: um aviso avulso

A função ainda aceita um aviso só, para uma fazenda:

```json
{
  "farm_id": "<id da fazenda>",
  "alert": {
    "title": "Grão esquentando",
    "level": "atencao",
    "silo": "Silo D",
    "silo_id": "silo-d",
    "detail": "28,6 °C no ponto mais quente.",
    "steps": ["Acompanhe este ponto nas próximas 24 h"]
  }
}
```

`level` aceita `normal`, `atencao` ou `critico`. O aviso vai para os telefones dos contatos e, se o nível não é `normal`, por e-mail. Este formato não olha nem grava `alert_notices`. A resposta:

```json
{ "sent": true, "results": [], "emailed": 1 }
```

Quando nada saiu, `sent` vem falso e o campo `reason` explica: "nenhum canal disponível: cadastre contatos ou os segredos dos provedores".

### Erros

| Código | Mensagem | Quando |
| --- | --- | --- |
| 405 | `use POST` | Método diferente de `POST`. |
| 401 | `só o servidor chama esta função (chave de serviço ou x-cron-secret)` | Faltou a chave de serviço ou o segredo. |
| 400 | `envie { job: "hora" } ou farm_id e alert { title, level, silo, steps }` | O corpo não é nenhum dos dois formatos. |
| 404 | `fazenda não encontrada` | Formato antigo com um `farm_id` que não existe. |
| 500 | `não deu para ler as fazendas` | O banco respondeu com erro. |

## `send-email`: os e-mails da plataforma

Arquivo: `supabase/functions/send-email/index.ts`.

### Para que serve e quem chama

Manda um e-mail em nome da fazenda. Quem chama é o navegador, pela função `sendEmail()` de `src/lib/backend/email.ts`. No código da plataforma, isso acontece em dois lugares: no convite de uma pessoa para a equipe (modelo `convite-equipe`) e no e-mail de teste da aba de e-mails de Configurações (modelo `teste`).

### Como se autentica

A chamada leva o login da pessoa no cabeçalho `Authorization`. O cliente do Supabase no navegador põe isso sozinho. A função confere duas coisas:

1. O login é válido. Senão responde 401.
2. A pessoa é membro ativo da fazenda informada. Senão responde 403.

Um admin que está olhando uma fazenda "como cliente", sem ser membro dela, também recebe 403 aqui.

### Entrada e saída

```json
{
  "farmId": "<id da fazenda>",
  "to": ["pessoa@exemplo.com"],
  "template": "convite-equipe",
  "data": {
    "invitedBy": "dono@exemplo.com",
    "role": "Funcionário",
    "roleHint": "Vê e mexe em tudo, menos na equipe",
    "email": "pessoa@exemplo.com"
  }
}
```

| Campo | O que é | Regras |
| --- | --- | --- |
| `farmId` | O id da fazenda. | Obrigatório. Formato UUID. |
| `to` | Quem recebe. | Obrigatório. De 1 a 20 endereços, todos válidos. |
| `template` | O modelo. | Obrigatório. Um dos seis nomes da tabela de modelos. |
| `data` | Os dados que o modelo usa. | Obrigatório. Um objeto. |

O nome da fazenda que vai no e-mail é sempre o do banco, mesmo que o navegador mande outro. O endereço da plataforma nos links é o que o navegador mandou em `data.appUrl` ou, se não veio, o segredo `APP_URL`.

A resposta:

```json
{
  "ok": true,
  "status": "simulado",
  "subject": "dono@exemplo.com convidou você para a fazenda Fazenda Santa Luzia",
  "results": [{ "to": "pessoa@exemplo.com", "status": "simulado" }],
  "provider": "simulado"
}
```

| Campo | O que diz |
| --- | --- |
| `status` | O resultado do envio como um todo: `enviado` se pelo menos um saiu, `erro` se algum falhou e nenhum saiu, `simulado` no resto. |
| `subject` | O assunto montado pelo modelo. |
| `results` | Um item por endereço, com `status` e, quando falhou, `error`. |
| `provider` | `resend` ou `simulado`. |

### O que é "simulado"

Sem o segredo `RESEND_API_KEY`, a função não manda nada para fora. Ela monta o e-mail, grava uma linha em `email_log` com o status `simulado` e responde que deu certo. A lista de e-mails de Configurações mostra essa linha. Assim dá para ver o que sairia, sem ter conta no Resend.

Com a chave, o e-mail sai pela API do Resend, um por endereço, e a linha é gravada como `enviado`, com o identificador devolvido pelo provedor. Se o Resend recusa, a linha é gravada como `erro`, com a mensagem.

| Status | O que quer dizer |
| --- | --- |
| `enviado` | O Resend aceitou o e-mail. |
| `simulado` | Não há chave do Resend. Nada saiu, mas ficou registrado. |
| `erro` | O Resend respondeu com erro. A mensagem fica na coluna `error`. |

Todo envio é gravado em `email_log`, nos três casos.

### Os modelos de e-mail

Os seis modelos moram em `supabase/functions/_shared/emailTemplates.ts`. Cada um devolve assunto, versão em HTML e versão em texto.

| Modelo | Nome na tela | Assunto | Dados que usa | Quem dispara, pelo que achei no código |
| --- | --- | --- | --- | --- |
| `bem-vindo` | Boas-vindas | `Bem-vindo ao AgroMonitor · <fazenda>` | Nome de quem entrou. | Só a prévia da aba de e-mails. Não achei envio automático. |
| `convite-equipe` | Convite da equipe | `<quem convidou> convidou você para a fazenda <fazenda>` | Quem convidou, o papel, o que o papel pode e o e-mail convidado. | O convite na aba da equipe de Configurações. |
| `aviso-alerta` | Aviso de silo | `<nível>: <título> · <silo>` | Silo, grão, nível, título, detalhe, passos e quando o sistema viu. | A função `notify`. No modo exemplo, o navegador. |
| `resumo-diario` | Resumo diário | `Resumo de <data> · <fazenda>` | A data, a lista de silos, as cargas do dia e a lista do que fazer. | A função `notify`. No modo exemplo, o navegador. |
| `carga-entregue` | Carga entregue | `Carga <código> entregue · <toneladas> t para <comprador>` | Código da carga, motorista, comprador, silo, toneladas, ticket e hora. | Só a prévia da aba de e-mails e os e-mails de exemplo do seed. Não achei envio automático. |
| `teste` | Teste | `E-mail de teste · <fazenda>` | Quem apertou o botão e o modo (exemplo ou ao vivo). | O e-mail de teste da aba de e-mails e a ação `send_test_email` da central de admin. |

Todos os modelos recebem também o nome da fazenda e o endereço da plataforma.

### Erros

| Código | Mensagem | Quando |
| --- | --- | --- |
| 405 | `use POST` | Método diferente de `POST`. |
| 401 | `entre na plataforma para mandar e-mail` | Faltou o login. |
| 401 | `sua sessão venceu; entre de novo` | Login inválido ou vencido. |
| 400 | `envie um JSON com farmId, to, template e data` | O corpo não é um JSON. |
| 400 | `farmId precisa ser o id da fazenda` | `farmId` ausente ou fora do formato. |
| 400 | `to precisa ter pelo menos um e-mail` | Lista vazia. |
| 400 | `no máximo 20 destinatários por envio` | Lista grande demais. |
| 400 | `e-mail inválido: <endereço>` | Algum endereço malformado. |
| 400 | `template desconhecido` | Nome de modelo que não existe. |
| 400 | `data precisa ser um objeto com os dados do modelo` | `data` ausente. |
| 403 | `você não faz parte desta fazenda` | A pessoa não é membro ativo. |
| 500 | `não deu para conferir a equipe da fazenda` | O banco respondeu com erro. |
| 500 | A mensagem do erro, ou `não deu para montar o e-mail` | O modelo falhou ao montar. |

## `admin`: as ações da central de admin

Arquivo: `supabase/functions/admin/index.ts`.

### Para que serve e quem chama

A maior parte da central de admin funciona só com funções SQL (`admin_*`). Esta função cuida do que precisa da chave de serviço: criar e apagar contas, trocar senha, gerar link de acesso e mandar e-mail de teste da plataforma. Quem chama é o navegador, pela função `adminCall()` de `src/lib/backend/admin.ts`. As telas estão em [13-central-de-admin.md](13-central-de-admin.md).

### Como se autentica

A chamada leva o login da pessoa no cabeçalho `Authorization`. A função confere o login e depois pergunta ao banco, com esse mesmo login, se a pessoa é admin (`is_admin()`). Quem não está na tabela `admins` recebe 403.

O que o banco confere (criar fazenda, pôr o exemplo) roda com o login de quem chamou, e não com a chave de serviço. A chave de serviço fica só para mexer nas contas.

### Entrada e saída

O corpo é sempre `{ "action": "...", ... }`.

| Ação | Entrada | Saída | O que faz |
| --- | --- | --- | --- |
| `create_client` | `email`, `farm_name`, e os opcionais `password`, `name`, `demo` | `user_id`, `farm_id` e, sem senha, `invite_url` | Cria a conta do cliente e a fazenda dele, com o cliente de dono. Com `password`, a conta nasce confirmada. Sem `password`, gera um link de convite para a pessoa definir a senha. Com `demo` verdadeiro, põe a fazenda de exemplo dentro. Se a fazenda falhar, apaga o que criou, para não ficar conta nem fazenda pela metade. |
| `reset_password` | `user_id`, `password` | `ok` | Troca a senha de uma conta. |
| `delete_user` | `user_id` | `ok` | Apaga uma conta. Recusa apagar a própria conta e recusa apagar quem é admin. |
| `invite_link` | `email` | `url` | Gera um link de recuperação para uma conta que já existe. A pessoa entra por ele e define a senha. |
| `send_test_email` | `to` | `ok`, `status` e, se falhou, `error` | Manda o modelo `teste` em nome da plataforma. A linha em `email_log` fica sem fazenda. |

Exemplo de criação de cliente sem senha:

```json
{ "action": "create_client", "email": "cliente@exemplo.com", "name": "Cliente", "farm_name": "Fazenda Nova", "demo": true }
```

```json
{ "user_id": "<id da conta>", "farm_id": "<id da fazenda>", "invite_url": "<link para definir a senha>" }
```

Os links de acesso levam a pessoa para a tela de entrada do endereço definido em `APP_URL`.

### Erros

| Código | Mensagem | Quando |
| --- | --- | --- |
| 405 | `use POST` | Método diferente de `POST`. |
| 401 | `Entre na plataforma para usar a central de admin.` | Faltou o login. |
| 401 | `Sua sessão venceu. Entre de novo.` | Login inválido ou vencido. |
| 403 | `Só a central de admin da AgroMonitor pode fazer isso.` | A pessoa não é admin. |
| 500 | `Não deu para conferir o seu acesso.` | O banco não respondeu à pergunta de admin. |
| 400 | `envie um JSON com action` | O corpo não é um JSON. |
| 400 | `ação desconhecida` | Ação fora da lista. |
| 400 | `Confira o e-mail.` | E-mail malformado. |
| 400 | `Usuário inválido.` | `user_id` fora do formato. |
| 400 | `A senha precisa ter pelo menos 8 caracteres.` | Senha curta. |
| 400 | `Dê um nome para a fazenda.` | `farm_name` vazio. |
| 400 | `Já existe uma conta com este e-mail.` | Criação de cliente com e-mail já usado. |
| 400 | `Não existe conta com este e-mail.` | Link de acesso para conta que não existe. |
| 400 | `Usuário não encontrado.` | Troca de senha ou exclusão de conta que não existe. |
| 400 | `Você não pode apagar a sua própria conta.` | Exclusão da própria conta. |
| 400 | `Essa pessoa é admin. Tire o acesso de admin antes de apagar.` | Exclusão de um admin. |
| 500 | `Não deu para concluir. Tente de novo.` | Qualquer outra falha. O detalhe vai para o log da função. |

A tela mostra essas mensagens do jeito que chegam.

## Rodar e publicar as funções

| Onde | Como |
| --- | --- |
| No computador | `npm run db:functions`. Sobe as quatro em `http://127.0.0.1:54321/functions/v1/<nome>`, com os segredos de `supabase/.env.local`. Os logs aparecem no terminal. |
| Na nuvem, pelo painel | Cole cada arquivo de `supabase/colar/functions/` no editor de Edge Functions. O topo de cada arquivo repete o nome, o "Verify JWT" e os segredos. Passo a passo em `supabase/colar/LEIA-ME.md`. |
| Na nuvem, pela linha de comando | Veja [../banco.md](../banco.md). |

`npm run db:colar` gera os arquivos de `supabase/colar/functions/` a partir dos originais, com o conteúdo de `_shared/` colado dentro de cada função. Edite sempre os originais.

## Como o navegador conversa com o banco

O código fica em `src/lib/backend/`.

### Modo exemplo e ao vivo

A plataforma tem dois modos. O que decide é o build: se as variáveis do banco estão definidas, é ao vivo. Se não estão, é exemplo.

| Variável do navegador | Para quê |
| --- | --- |
| `VITE_SUPABASE_URL` | Endereço do projeto. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | A chave pública nova. Tem preferência. |
| `VITE_SUPABASE_ANON_KEY` | A chave pública antiga. É também a do banco local. |
| `VITE_INGEST_FUNCTION` | Opcional. Troca o nome da função da central no endereço mostrado na tela. |

A chave pública pode ir para o navegador. Quem protege os dados são as regras do banco.

| Assunto | Modo exemplo (sem banco) | Ao vivo (com banco) |
| --- | --- | --- |
| O que as telas mostram | Os dados da Fazenda Santa Luzia que vêm no código. | Só o que está no banco. O navegador não inventa nada. |
| Onde fica o que o produtor muda | No navegador (`localStorage`, com o prefixo `agromonitor_demo_`). | Em `farm_state`, no banco. O navegador guarda uma cópia com o prefixo `agromonitor_live_`. |
| Lista de silos | Os seis silos do código. | A tabela `silos`, com cabos e pontos. |
| Leituras | Geradas no navegador (`src/data/siloData.ts`). | Lidas do banco. |
| Documento que não existe | Não se aplica. | A tela mostra o estado vazio. A primeira mudança do produtor cria o documento. |
| E-mails | Ficam registrados só no navegador, como simulados, e no diário. | Passam pela função `send-email` e a lista vem de `email_log`. |
| Avisos por e-mail e resumo diário | O navegador dispara, enquanto a plataforma está aberta. | A função `notify`, no servidor, mesmo com tudo fechado. |
| Equipe | Uma equipe de exemplo, só no navegador. | A tabela `farm_members`. |
| Link do motorista | Funciona só no mesmo navegador. | Funciona em qualquer celular, pelas funções `driver_*`. |
| Central de admin | Não existe: **A central de admin precisa do banco ligado.** | Funciona. |

Os dois caches do navegador são separados de propósito, para o exemplo nunca vazar para o banco.

### O cliente (`supabase.ts` e `status.ts`)

`supabase.ts` cria o cliente do Supabase uma vez, com a sessão guardada no navegador e renovação automática do login. Sem as variáveis, o cliente é `null` e `isLive()` devolve falso.

| Função | O que faz |
| --- | --- |
| `isLive()` | Diz se o banco está configurado neste build. |
| `ingestUrl()` | Monta o endereço que a central chama. |
| `isLocalBackend()` | Diz se o endereço é o banco local do computador. |
| `projectLabel()` | O endereço do projeto para mostrar na tela, sem a chave. |
| `friendlyError()` | Troca um erro técnico por uma frase que o produtor entende. |
| `testConnection()` | Faz uma consulta leve em `farms` e mede o tempo. É o botão **Testar conexão** de Configurações. |

`status.ts` guarda a situação da conexão: o modo (`exemplo` ou `ao-vivo`), o nome da fazenda, a hora da última resposta do banco e o último erro. A barra de cima e a aba da conexão leem daqui.

### O que é carregado ao abrir

Com o banco ligado, tudo começa quando alguém entra (`src/context/AuthContext.tsx`).

1. O navegador pergunta ao banco se a pessoa é admin da plataforma (`is_admin`).
2. Começa a sincronização (`startSync` em `sync.ts`). A fase da fazenda vira "abrindo".
3. Os convites feitos para o e-mail da pessoa viram participação ativa (`claim_invites`).
4. O navegador procura a primeira fazenda em que a pessoa é membro ativo. Se não há nenhuma, cria uma chamada "Minha fazenda", com a pessoa de dono (`create_farm`).
5. Ao mesmo tempo, o navegador puxa todos os documentos de `farm_state` e começa a buscar as leituras. As leituras só entram na tela depois dos documentos.
6. Documento que existe no banco substitui o que estava no navegador. Documento que não existe fica vazio.
7. A fase vira "pronta". O navegador abre o canal de tempo real da fazenda.

Para o admin o passo 4 é diferente. Ele abre a fazenda que escolheu com **Ver como cliente** (a escolha fica guardada neste navegador). Sem escolha, abre uma fazenda em que ele é membro. Sem nenhuma das duas, não cria fazenda: a fase vira "sem-fazenda" e a tela vai para a central de admin.

### Os documentos (`sync.ts` e `syncLogic.ts`)

Cada store da plataforma é um documento em `farm_state`. A lista dos documentos e a regra da versão estão em [15-banco-de-dados.md](15-banco-de-dados.md).

| Momento | O que acontece |
| --- | --- |
| O produtor muda algo | A tela muda na hora. O navegador espera 600 ms sem novas mudanças e grava o documento inteiro, com a versão mais 1. |
| Outra pessoa gravou antes | A gravação não muda nenhuma linha. O navegador puxa o documento do servidor em vez de gravar por cima. |
| O documento ainda não existe | A primeira mudança cria a linha, com a versão 1. |
| A pessoa troca de aba ou fecha a página | O que estava esperando é gravado na hora. |
| A pessoa usa "voltar ao exemplo" estando ao vivo | O navegador esvazia os stores e relê tudo do banco. O exemplo não sobe. |
| A pessoa sai | O que estava esperando é gravado, o canal fecha e a busca de leituras para. |

### As leituras (`readings.ts` e `live.ts`)

`readings.ts` busca no banco e monta os dados. `live.ts` guarda o resultado e entrega para as telas. Quem desenha a tela não sabe de onde o número veio.

| O que | De quanto em quanto tempo | Como |
| --- | --- | --- |
| Silos, cabos e pontos | A cada 60 segundos | Leitura direta das tabelas `silos`, `cables` e `points`. |
| Última leitura de cada ponto | A cada 60 segundos | Função `last_readings`. |
| Último ar de cada silo | A cada 60 segundos | Função `last_air`. |
| Histórico de temperatura | A cada 15 minutos | Função `readings_history`, com 30 dias em blocos de 6 horas (120 amostras por ponto). |
| Histórico de umidade e CO₂ do grão | A cada 15 minutos | Função `gas_history`, nos mesmos blocos. |
| Histórico do ar | A cada 15 minutos | Função `air_history`, com 30 dias. |

Detalhes que importam:

- A primeira tela abre com a última leitura e o histórico de temperatura. Os históricos de umidade, CO₂ e ar chegam logo depois, para não atrasar a abertura.
- Só uma busca roda por vez. Se a anterior ainda não terminou, a nova é pulada.
- A cada busca, a lista de silos da tela é trocada pela do banco. Enquanto está ao vivo, os seis silos do código não aparecem.
- Cada silo do banco ganha uma entrada no documento `silos` (situação, nível, aeração), se ainda não tem. Sem isso não daria para editar o silo.
- O banco identifica o ponto por um id. A tela identifica por silo, ordem do cabo e ordem da altura. `indexPoints` faz essa tradução.
- O ar de um silo só entra na tela se vierem as quatro medidas (CO₂, temperatura de dentro, umidade de dentro e temperatura de fora).

Com o banco ligado, ponto sem leitura é ponto sem leitura. A tela nunca cai para um número de exemplo.

### O tempo real

O navegador abre um canal por fazenda, chamado `fazenda:<id>`, e escuta duas tabelas:

| Tabela | O que o navegador faz quando ela muda |
| --- | --- |
| `farm_state` | Recebe o documento que outra pessoa gravou. Só aceita se a versão que chegou for maior que a que ele conhece. A tela muda sem recarregar. |
| `gateways` | Entende que a central falou. Espera 1,5 segundo (vários silos chegam em sequência) e relê as leituras. |

Com isso, a leitura nova aparece poucos segundos depois de a central enviar, sem esperar a busca de 60 segundos. A busca de 60 segundos continua rodando, como garantia.

A tela de Expedição abre um segundo canal, `rota:<id>`, para as etapas e as posições do motorista (`driver.ts`). Veja [06-expedicao.md](06-expedicao.md).

### Sem internet ou com erro

O navegador não tem um modo "sem internet" separado. Cada chamada que falha vira um erro curto na situação da conexão. Esse texto aparece na barra de cima e na aba da conexão.

| O que falhou | O que acontece na tela | Texto |
| --- | --- | --- |
| Abrir a fazenda | A fase vira "sem-fazenda", se nenhuma fazenda estava aberta. | **Não deu para abrir a fazenda no banco.** |
| Buscar as leituras | Fica na tela a última leitura boa, com a hora dela. Não volta para número de exemplo. A próxima busca tenta de novo em 60 segundos. | **Não deu para ler as leituras do banco.** |
| Gravar um documento | A mudança continua na tela e na cópia do navegador. | **Não deu para salvar no banco. Suas mudanças ficam neste navegador.** |
| Ler um documento | O documento fica como estava. | **Não deu para ler a fazenda no banco.** |
| Reler tudo | Os documentos ficam como estavam. | **Não deu para reler a fazenda no banco.** |

Essas frases são o texto de reserva. Quando o erro é conhecido, `friendlyError()` troca por uma frase mais exata:

| Causa | Texto |
| --- | --- |
| Sem rede, ou banco local parado | **Sem conexão com o banco. Confira a internet (ou se o banco local está de pé: npm run db:start).** |
| As tabelas não existem neste banco | **As tabelas ainda não existem neste banco. Rode supabase/01_schema.sql (ou npm run db:reset).** |
| A conta não pode fazer aquilo | **Sua conta não tem permissão para isso nesta fazenda.** |
| Login vencido | **Sua sessão venceu. Entre de novo.** |
| Outro erro, sem texto de reserva | **O banco não respondeu. Tente de novo em instantes.** |

Sobre a gravação que falhou: não existe fila de reenvio. A próxima mudança no mesmo documento tenta gravar de novo, com o documento inteiro. Se a pessoa recarregar a página antes disso, vale o que está no banco, e a mudança que não subiu se perde.

Quando uma chamada volta a dar certo, o erro some da barra.

O botão **Testar conexão** responde com uma destas frases:

| Situação | Texto |
| --- | --- |
| O banco respondeu | **Banco respondeu em N ms.** |
| Build sem banco | **O banco não está configurado neste build: a plataforma está no modo exemplo.** |
| O banco respondeu com erro desconhecido | **O banco respondeu com erro. Confira a URL e a chave no .env.local.** |

### Os outros arquivos de `src/lib/backend/`

| Arquivo | O que faz |
| --- | --- |
| `supabase.ts` | O cliente, o endereço da central, o teste de conexão e as frases de erro. |
| `status.ts` | A situação da conexão, para a barra de cima e para a aba da conexão. |
| `sync.ts` | A fazenda aberta, os documentos de `farm_state` e o canal de tempo real. |
| `syncLogic.ts` | As decisões da sincronização (puxar ou gravar, próxima versão, espera de 600 ms), separadas do banco para dar para testar. |
| `readings.ts` | A busca das leituras e a montagem dos dados para a tela. |
| `live.ts` | Onde as leituras ficam guardadas e por onde as telas leem. |
| `silos.ts` | Criar, editar e remover silo nas tabelas `silos`, `cables` e `points`. Sem banco, usa o cadastro do navegador. |
| `team.ts` | A equipe: ler, convidar, trocar papel e remover em `farm_members`. |
| `farmInfo.ts` | O que a aba da conexão mostra: os silos com a chave de cada um e a central. |
| `driver.ts` | A área do motorista: publicar o link da carga, chamar as funções `driver_*` e escutar a rota. |
| `email.ts` | `sendEmail()`: chama a função `send-email` ao vivo, ou registra no navegador no modo exemplo. |
| `admin.ts` | As funções `admin_*` do banco e as ações da função `admin`. |

## O caminho de uma leitura

Do sensor dentro do grão até o aviso que chega à pessoa:

```mermaid
flowchart TD
    S["Sensores no cabo, dentro do grão"] --> C["Central da fazenda"]
    C -->|"POST com x-device-key"| I["Função ingest"]
    I -->|"código do ponto achado"| R[("readings e air_readings")]
    I -->|"a central falou"| G[("gateways: last_seen_at")]
    SIM["Central de mentira: simulate_tick, a cada 5 min"] -.->|"só fazenda de exemplo"| R
    SIM -.-> G
    G -->|"tempo real"| N["Navegador"]
    N -->|"last_readings, last_air e históricos"| R
    N --> T["Telas: início, silo e alertas"]
    CR["pg_cron: minuto 5 de cada hora"] -->|"POST com job hora"| NO["Função notify"]
    NO -->|"última leitura de cada ponto"| R
    NO -->|"limites, contatos e avisos resolvidos"| FS[("farm_state")]
    NO --> D{"Aviso aberto e ainda não avisado neste nível?"}
    D -->|"não"| X["Não manda nada"]
    D -->|"sim"| AN[("alert_notices: anota a chave e o nível")]
    D -->|"sim"| E["E-mail: Resend ou simulado"]
    D -->|"sim, com os segredos do provedor"| P["WhatsApp, SMS ou ligação"]
    E --> EL[("email_log")]
```

O mesmo caminho, em palavras:

1. O sensor mede a temperatura dentro do grão. A instalação dos cabos é feita por técnico habilitado.
2. A central junta as leituras do silo e faz um `POST` na função `ingest`, com a chave do silo.
3. A função confere a chave, acha cada ponto pelo código e grava em `readings`. O ar do silo vai para `air_readings`.
4. A função atualiza a central em `gateways`. Essa mudança chega ao navegador pelo tempo real.
5. O navegador relê a última leitura e mostra nas telas. As regras completas de aviso rodam no navegador, sobre essas leituras (veja [17-regras-de-aviso.md](17-regras-de-aviso.md)).
6. De hora em hora, o `pg_cron` chama a função `notify`. Ela lê a última leitura de cada ponto e os limites da fazenda.
7. Se há aviso aberto que ainda não foi avisado naquele nível, a função manda o e-mail, tenta os telefones (se há provedor) e anota em `alert_notices`.
8. Todo e-mail, mandado ou simulado, fica em `email_log`.

Na fazenda de exemplo, os passos 1 a 3 são trocados pela central de mentira, que grava direto no banco a cada 5 minutos.

Os termos desta página estão em [19-glossario.md](19-glossario.md). Os comandos estão em [18-codigo-e-comandos.md](18-codigo-e-comandos.md).

[Voltar ao índice](Home.md)
