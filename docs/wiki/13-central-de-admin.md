# Central de admin

A central de admin é a área de quem presta o serviço. Nela a equipe da AgroMonitor vê todas as fazendas de uma vez: quem está com a central em contato, quem tem aviso aberto, que e-mails saíram, quem tem conta e se o relógio do servidor está rodando. É também o lugar de criar cliente, mexer na equipe de uma fazenda e entrar numa fazenda como se fosse o cliente.

O produtor não vê esta área. Ela não tem modo de exemplo: só funciona com o banco ligado.

## O que é

A plataforma comum (`/dashboard`) mostra uma fazenda por vez, a de quem entrou. A central (`/admin`) fica por cima de todas. São oito telas:

| Tela | Endereço | Para que serve |
| --- | --- | --- |
| Visão geral | `/admin` | Os números de todas as fazendas e o que pede atenção agora |
| Fazendas | `/admin/fazendas` | A lista de clientes, com busca, filtros e as ações de cada fazenda |
| Fazenda | `/admin/fazendas/:id` | Uma fazenda por dentro: equipe, silos, centrais, avisos, e-mails, links de carga e documentos |
| Centrais | `/admin/centrais` | Todas as centrais, quem está em contato e quem está muda |
| Avisos | `/admin/avisos` | Os avisos de silo abertos em todas as fazendas |
| E-mails | `/admin/emails` | Tudo o que saiu (ou não saiu) por e-mail, e o envio de teste |
| Usuários | `/admin/usuarios` | Todas as contas, em que fazendas entram e quem é admin |
| Sistema | `/admin/sistema` | Relógio do servidor, simulação, admins, banco em uso e como publicar |

Admin não é um papel de fazenda. Dono, funcionário e técnico são papéis dentro de uma fazenda (veja [Configurações](11-configuracoes.md)). Admin é da plataforma inteira.

## Quem entra

### A tabela de admins

Quem é admin está escrito na tabela `public.admins` do banco. Cada linha tem a conta (`user_id`), o e-mail e a data em que a pessoa virou admin. Se a conta for apagada, a linha some junto.

A função `is_admin()` responde sim ou não: existe uma linha em `admins` para quem está logado? Tudo na central passa por ela:

- A plataforma chama `is_admin()` logo depois do login (em `src/context/AuthContext.tsx`, pela função `checkIsAdmin`). Sem banco ou com erro, a resposta é não.
- Cada função `admin_*` do banco confere de novo. Quem não é admin recebe a mensagem **Só a central de admin da AgroMonitor pode fazer isso.** ou uma lista vazia.
- A função de servidor `admin` também confere o login e o `is_admin()` antes de qualquer ação.

Esconder o menu não é a proteção. A proteção está no banco.

### O que acontece com cada pessoa

| Quem tenta abrir `/admin` | O que acontece |
| --- | --- |
| Quem não entrou | Vai para a tela de login (`/login`) |
| Quem entrou e não é admin | É levado para a plataforma (`/dashboard`) |
| Admin | Entra na central |

Enquanto a plataforma confere o login e o `is_admin()`, aparece uma rodinha girando no meio da tela.

O admin também pode usar a plataforma comum. A regra é esta: se ele abrir `/dashboard` sem nenhuma fazenda aberta, é levado para `/admin`. Para um admin, a plataforma nunca cria a fazenda automática "Minha fazenda" que um cliente novo ganha ao entrar pela primeira vez.

### Como nasce o primeiro admin

O SQL da central (`supabase/07_admin.sql`) não cria nenhuma conta. O primeiro admin nasce da função `admin_bootstrap(e-mail, senha)`, que só roda no SQL Editor do Supabase. Ela não pode ser chamada pelo site nem por nenhuma conta: a permissão foi tirada de todo mundo de propósito.

O que a função faz:

1. Confere o e-mail (precisa ter o formato de e-mail) e a senha (pelo menos 8 caracteres). Se não passar, para com **E-mail inválido** ou **A senha precisa ter pelo menos 8 caracteres.**
2. Se não existe conta com esse e-mail, cria a conta já confirmada.
3. Se a conta já existe, troca a senha pela que você escreveu e confirma o e-mail, se ainda não estava confirmado.
4. Escreve a conta na tabela `admins`.

No SQL Editor, a chamada tem esta forma. Troque os dois valores pelos seus:

```sql
select public.admin_bootstrap('seu@email.com.br', 'sua-senha-forte')
```

Cuidados:

- Use uma senha só sua. O admin vê e muda os dados de todas as fazendas.
- Depois de rodar, apague a consulta do editor, para a senha não ficar guardada no histórico. Esse cuidado está no guia `supabase/colar/LEIA-ME.md`.
- Esta wiki não escreve senha nenhuma. No banco local (Docker), o arquivo `supabase/08_admin_local_de_exemplo.sql` faz essa mesma chamada com uma conta de teste. Ele tem senha escrita, por isso não entra na pasta `supabase/colar/` e não deve ser usado no Supabase real.

Os admins seguintes nascem pela própria central, no botão **Tornar alguém admin** (telas [Usuários](#usuários) e [Sistema](#sistema)). A pessoa precisa já ter conta.

## Como chegar

- Pelo endereço: `/admin`.
- Pela plataforma: clique no círculo com as suas iniciais, no canto de cima à direita, e escolha **Central de admin**. Esse item só aparece para quem é admin.
- Admin sem fazenda aberta cai na central sozinho ao abrir a plataforma.
- Dentro da central, pelo menu lateral (computador) ou pela barra de baixo (celular e tablet).

![Visão geral da central de admin no computador](img/admin-computador-01-visao-geral.webp)

## A moldura

A central usa o mesmo visual da plataforma: barra lateral verde-escura, barra de cima e, no celular, barra de baixo. A marca diz **AgroMonitor** e, embaixo, **Central de admin**. Clicar na marca leva para a Visão geral.

### Menu lateral (computador)

| Grupo | Itens |
| --- | --- |
| **Clientes** | **Visão geral**, **Fazendas**, **Centrais** |
| **Comunicação** | **Avisos**, **E-mails** |
| **Plataforma** | **Usuários**, **Sistema** |

O item da tela aberta fica em verde cheio. A tela de uma fazenda (`/admin/fazendas/:id`) mantém **Fazendas** marcado.

| Botão ou controle | O que faz |
| --- | --- |
| **Ir para a plataforma** | Fica no pé do menu, com o nome da fazenda aberta embaixo (ou "nenhuma fazenda aberta"). Com fazenda aberta, leva para `/dashboard`. Sem fazenda, leva para **Fazendas** e mostra o aviso **Escolha uma fazenda primeiro**, com o texto "Em Fazendas, use “Ver como cliente” na fazenda que quer abrir." |
| **Recolher** | Encolhe o menu para uma coluna só de ícones. Os títulos dos grupos viram traços finos e o nome de cada item aparece ao parar o mouse em cima. O botão passa a se chamar **Abrir o menu**. A escolha fica guardada no navegador e vale também para a plataforma |

### Barra de cima

Da esquerda para a direita:

| Peça | O que mostra |
| --- | --- |
| Marca **Central** | Só no celular e no tablet (no computador a marca está no menu lateral). Em tela muito estreita fica só a folha |
| **Central de admin** e a data | Só no computador. A data aparece em telas a partir de 1280 px |
| "vendo **Fazenda X**" | O nome da fazenda que está aberta na plataforma, se houver. Aparece a partir de 768 px |
| Selo **Ao vivo** | Bolinha verde e o texto **Ao vivo**. Com uma fazenda aberta, mostra também há quanto tempo foi a última sincronização ("sync há 3 min"), a partir de 640 px. Se o banco der erro, o selo fica amarelo com o texto do erro |
| Círculo com as iniciais (**Minha conta**) | Abre o menu da conta |

O menu da conta tem:

| Item | O que faz |
| --- | --- |
| E-mail e a linha **Admin da plataforma** | Só informam quem está logado |
| **Ir para a plataforma** | O mesmo do pé do menu lateral |
| **Aparência**: **Claro**, **Escuro**, **Automático** | Troca o tema. **Automático** segue o aparelho |
| **Sair** | Encerra a sessão e leva para o login |

Sem rede, aparece uma faixa amarela embaixo da barra: "Sem conexão: mostrando a última leitura salva", com a hora.

### Barra de baixo (celular e tablet)

Abaixo de 1024 px de largura o menu lateral some e entra uma barra fixa no pé da tela.

| Item | O que abre |
| --- | --- |
| **Visão geral** | `/admin` |
| **Fazendas** | `/admin/fazendas` |
| **Centrais** | `/admin/centrais` |
| **Usuários** | `/admin/usuarios` |
| **Mais** | Um menu com **Avisos**, **E-mails**, **Sistema** e, depois de uma linha, **Ir para a plataforma** |

O item ativo fica verde, com um tracinho em cima. Se a tela aberta está dentro de **Mais**, é o **Mais** que fica marcado.

![Visão geral da central no celular, com a barra de baixo](img/admin-celular-01-visao-geral.webp)

## Peças que se repetem em todas as telas

Para não repetir em cada seção, estas peças funcionam igual na central inteira.

| Peça | Como funciona |
| --- | --- |
| **Atualizar** | Botão quadrado com duas setas em círculo, no cabeçalho. Lê o banco de novo. Gira enquanto lê |
| 3 pontinhos (**Mais ações**) | Guarda o que não é o botão principal nem o secundário. Itens em vermelho são os que apagam |
| Paginação | Só aparece quando a lista passa do tamanho de uma página. Mostra à esquerda os itens que estão na tela e o total, e à direita as setas **Página anterior** e **Próxima página** com os números. Mudar o filtro ou a busca volta para a página 1 |
| Nome de fazenda com setinha | É um link para a tela daquela fazenda na central |
| Contador à direita dos filtros | Diz quantos itens passaram no filtro |

Os números não mudam sozinhos. A central lê o banco quando a tela abre e guarda a resposta por 15 segundos. Não tenta de novo sozinha depois de um erro e não relê quando você volta para a aba. Para ver o estado de agora, use **Atualizar**.

### Como o tempo é escrito

| Texto | Regra |
| --- | --- |
| "há 12 min" | Menos de 60 minutos. O mínimo é "há 1 min" |
| "há 3 h" | De 1 hora até menos de 48 horas |
| "há 4 dias" | 48 horas ou mais |
| "nunca" | Não há data. Em algumas colunas o texto é "nunca entrou" ou "nunca rodou" |
| "29/12, 14:05" | Data e hora completas. Sem data, aparece um traço |

### Os selos

| Selo | Cor | Significado |
| --- | --- | --- |
| **Em contato** | Verde | A central falou com o banco há menos de 2 horas |
| **Muda** | Amarelo | A central já falou, mas a última vez foi há 2 horas ou mais |
| **Nunca falou** | Cinza | A central está cadastrada e nunca mandou nada |
| **Exemplo** | Azul | Fazenda marcada como exemplo: entra na simulação |
| **Atenção**, **Crítico** | Do nível | O nível do aviso de silo |
| **Enviado** | Verde | O provedor de e-mail aceitou a mensagem |
| **Simulado** | Azul | O servidor registrou o e-mail e não mandou, porque não tem a chave de envio |
| **Não saiu** | Vermelho | O provedor devolveu erro. Parar o mouse no selo mostra o erro |
| **Sem situação** | Cinza | O registro do e-mail não tem situação gravada |
| **Dono**, **Funcionário**, **Nosso técnico** | Verde, azul, verde-água | O papel da pessoa na fazenda. Parar o mouse mostra o que o papel pode |
| **Ativo** | Verde | A pessoa já entra na fazenda |
| **Convidado** | Amarelo | Convite feito, esperando a pessoa criar a conta |
| **Admin** | Verde | Admin da plataforma: vê e mexe em todas as fazendas |
| "você" | Cinza | A linha é a sua própria conta |

## Ver como cliente

É a ação mais usada da central. Ela abre a plataforma na fazenda do cliente, com os dados dele, sem precisar da senha dele.

O botão **Ver como cliente** aparece na Visão geral (lista de atenção), em Fazendas, na tela da Fazenda, em Centrais e em Avisos. No celular, a lista de atenção da Visão geral mostra o mesmo botão com o nome curto **Ver**.

### O que acontece ao clicar

1. A central guarda no navegador qual fazenda você escolheu.
2. A sincronização para e liga de novo, agora apontada para essa fazenda. Antes, o banco confirma que a fazenda existe (função `admin_farm`).
3. Os documentos da fazenda (configurações, estoque, cargas, calendário) e as leituras dos silos são baixados, e a plataforma passa a ouvir as mudanças dela ao vivo.
4. Aparece o aviso **Vendo a Fazenda Santa Luzia como admin**, com o texto "Para voltar, use “Sair da fazenda” na faixa do topo."
5. Você cai no Início da plataforma (`/dashboard`), vendo o que o cliente vê.

Se o banco não devolver a fazenda, aparece **Não deu para abrir a fazenda**, com "O banco não devolveu essa fazenda. Tente de novo.", e você continua na central.

### A faixa do topo

Enquanto você está numa fazenda escolhida pela central, a plataforma mostra uma faixa fina verde-clara logo abaixo da barra de cima:

> Você está vendo a **Fazenda Santa Luzia** como admin · **Sair da fazenda**

| Botão ou controle | O que faz |
| --- | --- |
| **Sair da fazenda** | Esquece a fazenda escolhida, religa a sincronização e volta para `/admin`. Enquanto sai, o texto vira "Saindo…" |

A faixa só aparece quando a fazenda aberta veio da escolha na central. Se o admin também é membro de uma fazenda e está nela por ser membro, a faixa não aparece.

Outras formas de voltar: o item **Central de admin** no menu da conta da plataforma. Nesse caso a fazenda continua aberta, e a barra de cima da central mostra "vendo **Fazenda Santa Luzia**". O botão **Ir para a plataforma** leva de volta para ela.

### O que o admin pode fazer lá dentro

Tudo o que um membro pode, e em qualquer fazenda. Não é uma visita só de leitura.

O banco tem uma regra chamada `admin_tudo` em cada tabela: `farms`, `farm_members`, `silos`, `cables`, `points`, `readings`, `air_readings`, `gateways`, `farm_state`, `load_links`, `load_events`, `load_positions`, `email_log`, `alert_notices` e `admins`. Ela vale para ler, criar, mudar e apagar, e só deixa passar quem o `is_admin()` confirma. As regras de membro continuam existindo: a do admin entra em paralelo.

Na prática:

- O que você mudar na plataforma (um limite em Configurações, uma baixa no estoque, uma carga, um evento no calendário) é gravado na fazenda do cliente e aparece para ele.
- As leituras dos sensores continuam só para leitura, até para o admin. Quem grava leitura é a central.
- Aja com o cuidado de quem está na casa do cliente. Não há um modo "só olhar".

### A escolha fica guardada

A fazenda escolhida fica no navegador (chave `agromonitor_admin_farm`). Ao recarregar a página ou entrar de novo neste navegador, o admin abre direto nela. Se a fazenda foi apagada nesse meio tempo, a escolha é esquecida. Aí o admin abre uma fazenda em que é membro, se houver, ou vai para a central.

Apagar uma fazenda que está aberta em "Ver como cliente" primeiro sai dela e depois apaga.

## Em contato e muda: a regra da central

Toda tela que mostra uma central usa a mesma conta, feita no banco pela função `gateway_online`:

> A central está **em contato** quando o campo `last_seen_at` (a última vez que ela falou) existe e é mais novo que o relógio do banco menos 2 horas.

| Situação | Regra exata | Selo |
| --- | --- | --- |
| Em contato | Falou há menos de 2 horas | **Em contato** |
| Muda | Falou alguma vez, e a última foi há 2 horas ou mais | **Muda** |
| Nunca falou | `last_seen_at` vazio | **Nunca falou** |

Pontos a saber:

- O `last_seen_at` é atualizado quando a central manda leituras para o servidor (veja [Servidor e central](16-servidor-e-central.md)). Nas fazendas de exemplo, a simulação atualiza esse campo a cada rodada.
- Nas contas e nos filtros, **Nunca falou** entra junto com as mudas. O cartão **Mudas** e o número "mudas há mais de 2 h" contam as duas situações.
- A conta é feita na hora em que a tela lê o banco. O selo não vira sozinho: use **Atualizar**.
- Parar o mouse no selo mostra "Última vez que a central falou:" com a data e a hora, ou "A central nunca falou com o banco".
- Central muda pode ser falta de energia, de internet ou o aparelho desligado. A própria tela sugere ligar para o cliente.
- Central muda não mede. Por isso uma fazenda sem aviso e com a central muda não está segura: ela só não está sendo medida.

## Visão geral

Endereço: `/admin`. É a primeira tela da central. Responde a duas perguntas: como está o serviço inteiro e quais fazendas precisam de um olhar agora.

### Cabeçalho

O título é **Visão geral**. A linha de baixo resume: quantas fazendas, quantos usuários e quantas centrais em contato. Antes de os números chegarem, o texto é "Todas as fazendas da AgroMonitor num olhar."

| Botão ou controle | O que faz |
| --- | --- |
| **Novo cliente** | Abre o diálogo de criar cliente (veja [Novo cliente](#novo-cliente)) |
| **Atualizar** | Relê tudo o que a central já carregou, de todas as telas |
| 3 pontinhos › **Ver as fazendas** | Vai para `/admin/fazendas` |
| 3 pontinhos › **Ver as centrais** | Vai para `/admin/centrais` |
| 3 pontinhos › **Rodar a simulação agora** | Roda uma rodada da simulação das fazendas de exemplo. Fica apagado enquanto roda |
| 3 pontinhos › **Enviar e-mail de teste** | Abre o diálogo de teste (veja [Enviar teste](#enviar-teste)). Aqui o campo **Para** começa vazio |

### Os oito cartões

Vêm todos de uma só consulta ao banco (`admin_overview`). Enquanto ela não chega, cada cartão mostra "…".

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Fazendas** | Quantas linhas há na tabela de fazendas | Quantas estão marcadas como exemplo ("1 de exemplo") | Sem cor |
| **Usuários** | Quantas contas existem no login da plataforma, de clientes e de admins | Quantos admins há na tabela `admins` ("1 admin da plataforma") | Sem cor |
| **Centrais em contato** | Quantas centrais falaram há menos de 2 horas. Ao lado, "de N": o total de centrais cadastradas | Quantas estão mudas ("2 mudas há mais de 2 h") ou "nenhuma muda". Aqui entram também as que nunca falaram | Amarelo se houver alguma muda |
| **Avisos abertos** | Quantos avisos de silo o servidor tem registrados como abertos, em todas as fazendas (tabela `alert_notices`) | "já mandados por e-mail" ou "nenhum silo esquentando" | Vermelho se houver algum |
| **E-mails em 24 h** | Quantos registros de e-mail foram criados nas últimas 24 horas, em qualquer situação (enviado, simulado ou erro) | Quantos deram erro nos últimos 7 dias ("1 não saiu em 7 dias") ou "todos saíram em 7 dias" | Amarelo se algum não saiu em 7 dias |
| **Leituras em 24 h** | Quantas leituras de temperatura chegaram nas últimas 24 horas, somando todas as fazendas | "de todas as centrais" | Sem cor |
| **Cargas abertas** | Quantos links de motorista ainda não venceram (veja [Área do motorista](07-area-do-motorista.md)) | "links de motorista ativos" | Sem cor |
| **Relógio do servidor** | **Ligado** se o agendador do banco tem pelo menos um destes trabalhos ativo: a simulação (`agromonitor-simulacao`) ou os avisos de hora em hora (`agromonitor-avisos-hora`). Senão, **Parado** | "simulação e avisos rodando" ou "avisos por e-mail não saem" | Verde ligado, vermelho parado |

Sobre o cartão do relógio: basta um dos dois trabalhos estar ativo para aparecer **Ligado**. Para saber qual está rodando e quando rodou pela última vez, abra a tela [Sistema](#sistema).

Sobre o cartão de avisos: "nenhum silo esquentando" quer dizer que o servidor não tem aviso registrado. Não quer dizer que os silos estão seguros. Se a central de uma fazenda está muda, ninguém está medindo.

Se a consulta falhar, os cartões dão lugar ao bloco **Não deu para ler do banco**, com o motivo e o botão **Tentar de novo**.

### Fazendas que pedem atenção

Lista as fazendas que têm pelo menos um dos motivos abaixo. Cada motivo vira um selo na coluna **O que há**.

| Motivo | Regra | Selo |
| --- | --- | --- |
| Aviso aberto | A fazenda tem um ou mais avisos de silo registrados | Vermelho: "2 avisos abertos" |
| Central muda | A fazenda tem central e a que falou por último não está em contato | Amarelo: "central muda há 5 h". Se a central nunca falou, o texto sai "central muda nunca" |
| Sem central | A fazenda não tem nenhuma central cadastrada | Amarelo: "sem central cadastrada" |
| Sem leitura | A fazenda tem silo e não recebeu nenhuma leitura nas últimas 24 horas | Amarelo: "sem leitura há 24 h" |

Uma fazenda pode ter mais de um selo. A lista segue a ordem alfabética do nome e não tem paginação.

Colunas no computador e no tablet (a partir de 768 px):

| Coluna | O que mostra |
| --- | --- |
| **Fazenda** | O nome, com link para a tela da fazenda |
| **O que há** | Os selos dos motivos |
| **Dono** | O e-mail do dono mais antigo da fazenda. Se o dono ainda é só um convite, o e-mail convidado. Sem dono, um traço |
| **Última leitura** | Há quanto tempo chegou a leitura mais nova de qualquer silo da fazenda |
| (sem título) | O botão **Ver como cliente** |

| Botão ou controle | O que faz |
| --- | --- |
| **Todas as fazendas** (no canto do painel) | Vai para `/admin/fazendas` |
| Nome da fazenda | Abre `/admin/fazendas/:id` |
| **Ver como cliente** (ou **Ver**, no celular) | Abre a plataforma nessa fazenda |

Quando nenhuma fazenda tem motivo, o painel mostra **Tudo em ordem**, com "Nenhuma central muda, nenhum aviso aberto, todas com leitura recente."

### Últimos e-mails

Os 8 registros de e-mail mais novos, de todas as fazendas. Cada linha mostra o modelo (por exemplo **Aviso de silo**), o selo da situação, o destinatário, a fazenda e a data.

| Botão ou controle | O que faz |
| --- | --- |
| **Todos** (no canto do painel) | Vai para `/admin/emails` |

Vazio: **Nenhum e-mail saiu ainda**, com "Os avisos de silo e os resumos diários aparecem aqui."

### Painel de sistema

O painel se chama **Sistema**. É um resumo de três linhas da tela [Sistema](#sistema).

| Linha | O que mostra |
| --- | --- |
| **Relógio do servidor** | O selo **Ligado** ou **Parado**, com a mesma regra do cartão |
| **Admins da plataforma** | Quantas pessoas estão na tabela `admins` |
| **Simulação das fazendas de exemplo** | O botão **Rodar agora** |

| Botão ou controle | O que faz |
| --- | --- |
| **Rodar agora** | Roda uma rodada da simulação. O texto vira "Rodando…". No fim aparece **Simulação rodada**, com "As fazendas de exemplo ganharam leituras novas.", e a tela relê tudo. Se falhar: **A simulação não rodou**, com o motivo |
| **Ver o sistema** | Vai para `/admin/sistema` |

## Fazendas

Endereço: `/admin/fazendas`. É a lista de clientes. Cada linha é uma fazenda, com a central, os avisos e os e-mails dela.

![Lista de fazendas da central de admin](img/admin-computador-02-fazendas.webp)

### Cabeçalho

A linha de baixo do título diz quantas fazendas existem, quantas estão com a central em contato e quantas têm aviso aberto. Antes de carregar: "Todos os clientes da AgroMonitor."

| Botão ou controle | O que faz |
| --- | --- |
| **Novo cliente** | Abre o diálogo de criar cliente |
| **Atualizar** | Relê a lista de fazendas |
| 3 pontinhos › **Ver as centrais** | Vai para `/admin/centrais` |
| 3 pontinhos › **Ver os usuários** | Vai para `/admin/usuarios` |
| 3 pontinhos › **Baixar planilha de fazendas** | Baixa o arquivo `fazendas.csv` com todas as fazendas. Fica apagado se não houver nenhuma |

A planilha ignora a busca e o filtro: sempre traz todas as fazendas. As colunas são: Fazenda, Exemplo, Dono, Membros, Silos, Central, Central em contato, Última vez da central, Avisos abertos, E-mails 7 dias, Leituras 24 h, Última leitura, Cargas abertas e Criada em. O arquivo usa ponto e vírgula entre as colunas e números no formato brasileiro.

### Busca e filtros

| Botão ou controle | O que faz |
| --- | --- |
| Campo de busca ("Fazenda, dono ou central…") | Filtra enquanto você digita. Procura no nome da fazenda, no e-mail do dono e no nome da central. Não liga para maiúsculas nem para acentos |
| **Todas** | Mostra todas as fazendas |
| **Com aviso** | Só as que têm pelo menos um aviso aberto |
| **Central muda** | Só as que têm central e ela não está em contato (muda ou nunca falou). Fazenda sem central cadastrada não entra aqui |
| **Exemplo** | Só as marcadas como exemplo |
| Contador | "12 fazendas" quando nada está filtrado, ou "3 de 12" quando está |

A busca e o filtro valem juntos.

### A tabela de clientes

No computador (a partir de 1280 px) o painel **Clientes** é uma tabela. São 15 fazendas por página, em ordem alfabética.

| Coluna | O que mostra | De onde vem |
| --- | --- | --- |
| **Fazenda** | O nome (link para a tela da fazenda), o selo **Exemplo** se for o caso e, embaixo, o e-mail do dono ou "sem dono" | O dono é o membro com papel de dono mais antigo |
| **Pessoas** | Quantas pessoas estão na equipe | Conta todas as linhas da equipe, ativas e convidadas |
| **Silos** | Quantos silos a fazenda tem cadastrados | Tabela de silos |
| **Central** | O selo **Em contato**, **Muda** ou **Nunca falou** e há quanto tempo falou. Sem central: "sem central" | Se a fazenda tem mais de uma central, vale a que falou por último |
| **Avisos** | O número de avisos abertos, em vermelho se for maior que zero | Avisos registrados pelo servidor |
| **E-mails 7 d** | Quantos registros de e-mail a fazenda teve nos últimos 7 dias. Só aparece em telas bem largas | Registro de e-mails |
| **Leituras 24 h** | Quantas leituras de temperatura chegaram nas últimas 24 horas | Soma de todos os silos da fazenda |
| (sem título) | Os botões da linha | |

| Botão ou controle | O que faz |
| --- | --- |
| Nome da fazenda | Abre `/admin/fazendas/:id` |
| **Ver como cliente** | Abre a plataforma nessa fazenda (veja [Ver como cliente](#ver-como-cliente)) |
| **Detalhes** | Abre `/admin/fazendas/:id`. Na tabela, só aparece em telas bem largas. No celular e no tablet aparece sempre |
| 3 pontinhos › **Renomear** | Abre o diálogo de trocar o nome |
| 3 pontinhos › **Marcar como exemplo** ou **Tirar de exemplo** | Liga ou desliga a marca de exemplo. Age na hora, sem pedir confirmação |
| 3 pontinhos › **Pôr dados de exemplo** | Copia para a fazenda os dados da Fazenda Santa Luzia. Age na hora, sem pedir confirmação |
| 3 pontinhos › **Apagar fazenda** | Abre a confirmação de apagar |

### Novo cliente

O botão **Novo cliente** está na Visão geral, em Fazendas e em Usuários. O diálogo é o mesmo nas três telas. Ele cria de uma vez a conta da pessoa, a fazenda dela e a coloca como dona.

![Diálogo Novo cliente](img/extra-admin-novo-cliente.webp)

| Campo | O que é | Regras |
| --- | --- | --- |
| **E-mail da pessoa** | O e-mail com que o cliente vai entrar | Obrigatório. Precisa ter formato de e-mail. Erro: **Digite um e-mail válido**. É gravado em minúsculas e sem espaços nas pontas |
| **Nome da pessoa** | O nome do cliente | Opcional. Fica guardado na conta |
| **Nome da fazenda** | O nome que aparece na plataforma e nos e-mails | Obrigatório. Erro: **Dê um nome para a fazenda** |
| **Senha** | A senha inicial da conta | Opcional. Se preencher, pelo menos 8 caracteres. Erro: **Pelo menos 8 caracteres (ou deixe vazio)**. Vazio: a pessoa escolhe a senha por um link de convite |
| **Começar com dados de exemplo** | Chave de liga e desliga. Põe na fazenda os silos, o estoque e as cargas da Fazenda Santa Luzia, para mostrar a plataforma | Desligada por padrão |

Os erros só aparecem depois da primeira tentativa de criar. A dica embaixo do campo **Senha** muda conforme você digita: "A pessoa entra com esta senha" ou "Vazio: sai um link de convite para a pessoa escolher a senha".

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha e limpa o que foi digitado |
| **Criar cliente** | Confere os campos e cria. O texto vira "Criando…" |

O que é criado no banco, nesta ordem:

1. **A conta.** Com senha: a conta nasce já confirmada, pronta para entrar. Sem senha: o servidor cria a conta por convite e devolve um link.
2. **A fazenda.** Uma linha nova na tabela `farms`, com o nome dado. Ela nasce sem a marca de exemplo, mesmo com a chave ligada.
3. **O dono.** Uma linha na tabela `farm_members` ligando a conta à fazenda, com papel de dono e situação ativa.
4. **Os dados de exemplo**, se a chave estiver ligada: os silos, cabos e pontos são copiados da fazenda de exemplo mais antiga (sem as leituras), uma central chamada "Central" é criada, e os documentos da fazenda (configurações, estoque, cargas, calendário) são preenchidos com os do exemplo. O nome que aparece dentro dos documentos e nos links de carga é trocado pelo nome da fazenda nova.

Se a fazenda ou os dados de exemplo falharem, o servidor desfaz: apaga a fazenda e a conta recém-criadas. Não sobra nada pela metade.

Dois avisos importantes:

- A fazenda criada com dados de exemplo tem silos e documentos, mas não tem leituras e não entra na simulação. Para ela ganhar leituras automáticas, use depois **Marcar como exemplo** nos 3 pontinhos da fazenda.
- O link de convite não é mandado por e-mail pela central. É você quem manda para a pessoa.

O que acontece depois de criar:

| Caso | O que aparece |
| --- | --- |
| Com senha | O aviso **Cliente criado**, dizendo que a pessoa já entra com a senha que você definiu. O diálogo fecha |
| Sem senha | O aviso **Cliente criado** e o diálogo vira **Link de convite**: "Mande este link para a pessoa. Ao abrir, a pessoa escolhe a senha e já entra na fazenda." Há o botão **Copiar** (avisa **Link copiado**) e o botão **Pronto**, que fecha |
| Erro | O aviso **Não deu para criar o cliente**, com o motivo. O diálogo continua aberto com o que você digitou |

Motivos de erro que o servidor devolve: **Já existe uma conta com este e-mail.**, **Confira o e-mail.**, **Dê um nome para a fazenda.**, **A senha precisa ter pelo menos 8 caracteres.** e, para falha inesperada, **Não deu para concluir. Tente de novo.**

As listas da central são relidas assim que o cliente é criado.

### Renomear fazenda

Abre pelos 3 pontinhos, em **Renomear**. O texto do diálogo lembra: "O nome aparece para o cliente na plataforma e nos e-mails."

| Campo | O que é | Regras |
| --- | --- | --- |
| **Nome** | O novo nome | Obrigatório. Começa preenchido com o nome atual. Erro: **Dê um nome para a fazenda** |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar |
| **Salvar** (ou a tecla Enter) | Grava o nome na tabela `farms`. Aparece **Fazenda renomeada**. Se falhar: **Não deu para renomear** |

### Marcar como exemplo e tirar de exemplo

Muda só a marca `demo` da fazenda. Não cria nem apaga dado nenhum.

| Ação | Aviso que aparece | Efeito |
| --- | --- | --- |
| **Marcar como exemplo** | **Fazenda de exemplo**: a fazenda "entra na simulação e ganha leituras automáticas" | O relógio do servidor passa a criar leituras para os silos dela a cada rodada (de 5 em 5 minutos) e a marcar a central dela como em contato |
| **Tirar de exemplo** | **Fazenda de verdade**: a fazenda "sai da simulação" | A simulação para de mexer nela. As leituras que já existem ficam |

Não marque como exemplo a fazenda de um cliente de verdade. A simulação escreve leituras inventadas e apaga leituras antigas das fazendas de exemplo.

### Pôr dados de exemplo

Copia para a fazenda os silos, o estoque e as cargas da Fazenda Santa Luzia. Serve para preparar uma demonstração.

O banco recusa quando a fazenda é de verdade e já tem algum silo ou documento. A mensagem é **Esta fazenda já tem dados de verdade. O exemplo só entra em fazenda vazia ou de exemplo.** Assim o exemplo nunca passa por cima do trabalho de um cliente.

| Resultado | Aviso |
| --- | --- |
| Deu certo | **Dados de exemplo colocados** |
| Falhou | **Não deu para pôr os dados de exemplo**, com o motivo |

Outros motivos de falha: **Os dados de exemplo (05_estado_de_exemplo.sql) ainda não foram colados.** e **Não há fazenda de exemplo para copiar os silos.**

Numa fazenda que já é de exemplo, a ação refaz os documentos com os dados do exemplo. O que foi mexido neles é trocado.

### Apagar fazenda

É a ação mais perigosa da central. Não tem volta.

O diálogo se chama **Apagar Fazenda X?** e explica: "Somem os silos, as leituras, a equipe, os documentos e os e-mails dessa fazenda. As contas das pessoas continuam existindo." Na lista de fazendas, o texto diz também quantas pessoas perdem o acesso.

| Campo | O que é | Regras |
| --- | --- | --- |
| "Digite **Fazenda X** para confirmar" (o nome da fazenda vem em negrito) | Trava de segurança | Precisa ser igual ao nome da fazenda, letra por letra, com maiúsculas e acentos. Espaços nas pontas não contam. Embaixo: "Isso não tem volta." |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem apagar |
| **Apagar fazenda** | Só acende quando o nome digitado confere. O texto vira "Apagando…" |

O que acontece ao confirmar:

1. Se você está vendo essa fazenda como cliente, a central sai dela primeiro.
2. A linha da fazenda é apagada. O banco apaga em cascata tudo o que depende dela: silos, cabos, pontos, leituras, centrais, equipe, documentos, links de carga e registros de e-mail.
3. As contas das pessoas continuam existindo. Elas só deixam de ter essa fazenda.
4. Aparece **Fazenda apagada** e as listas são relidas. Se falhar: **Não deu para apagar**.

## Fazenda

Endereço: `/admin/fazendas/:id`. Mostra uma fazenda por dentro, do jeito que ela está no banco. Chega-se aqui clicando no nome de uma fazenda em qualquer tela da central, ou em **Detalhes** na lista de fazendas.

![Tela de uma fazenda na central de admin](img/admin-computador-03-fazenda.webp)

O rodapé da tela resume a ideia: "Tudo o que você vê aqui é o que o cliente tem no banco. Para olhar como ele vê, use “Ver como cliente”."

### Cabeçalho

O título é o nome da fazenda, com o selo **Exemplo** se ela estiver marcada. A linha de baixo diz desde quando é cliente (dia e mês em que a fazenda foi criada) e quem é o dono: "dono:" seguido dos e-mails dos donos ativos, ou "sem dono ativo".

| Botão ou controle | O que faz |
| --- | --- |
| **Ver como cliente** | Abre a plataforma nesta fazenda |
| **Adicionar pessoa** | Abre o diálogo de pôr alguém na equipe |
| **Atualizar** | Relê os dados desta fazenda |
| 3 pontinhos › **Renomear** | Abre o diálogo de trocar o nome (veja [Renomear fazenda](#renomear-fazenda)) |
| 3 pontinhos › **Marcar como exemplo** ou **Tirar de exemplo** | Liga ou desliga a marca de exemplo, na hora |
| 3 pontinhos › **Pôr dados de exemplo** | Copia os dados da Fazenda Santa Luzia, na hora (veja [Pôr dados de exemplo](#pôr-dados-de-exemplo)) |
| 3 pontinhos › **Todas as fazendas** | Volta para `/admin/fazendas` |
| 3 pontinhos › **Apagar fazenda** | Abre a confirmação de apagar (veja [Apagar fazenda](#apagar-fazenda)). Depois de apagar, a central volta para a lista de fazendas |

Os botões ficam apagados até os dados chegarem.

### Os seis cartões

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Pessoas** | Quantas linhas a equipe tem, ativas e convidadas | Quantos donos ativos ("1 dono") | Sem cor |
| **Silos** | Quantos silos estão cadastrados | A soma da capacidade de todos, em toneladas | Sem cor |
| **Centrais em contato** | Quantas centrais da fazenda falaram há menos de 2 horas. Ao lado, "de N": o total de centrais | Sem texto | Amarelo se alguma não estiver em contato |
| **Avisos abertos** | Quantos avisos de silo o servidor tem registrados para a fazenda | Sem texto | Vermelho se houver algum |
| **E-mails** | Quantos registros de e-mail foram carregados | "últimos 50": a tela traz no máximo os 50 mais novos | Sem cor |
| **Documentos** | Quantos documentos a fazenda tem salvos | Há quanto tempo o documento mais recente foi mexido, ou "nada salvo ainda" | Sem cor |

### Equipe

Lista quem entra na fazenda. Cada linha mostra o e-mail, o selo do papel, o selo da situação e o nome da pessoa, se a conta tiver nome. A ordem é por papel e, dentro do papel, do mais antigo para o mais novo. O canto do painel diz quantas pessoas são.

| Botão ou controle | O que faz |
| --- | --- |
| 3 pontinhos da pessoa › **Mudar papel ou situação** | Abre o diálogo da pessoa, com o e-mail travado |
| 3 pontinhos da pessoa › **Remover da fazenda** | Abre a confirmação de remover |
| **Adicionar** (só com a equipe vazia) | O mesmo que **Adicionar pessoa** |

Com a equipe vazia aparece **Ninguém nesta fazenda**, com "Adicione o dono por e-mail."

#### Adicionar pessoa

O diálogo se chama **Adicionar pessoa à fazenda**. O texto explica: "Se a pessoa ainda não tem conta, entra como convidada e vira ativa quando criar a conta com este e-mail."

| Campo | O que é | Regras |
| --- | --- | --- |
| **E-mail** | O e-mail da pessoa | Obrigatório, com formato de e-mail. Erro: **Digite um e-mail válido** |
| **Papel** | **Dono**, **Funcionário** ou **Nosso técnico** | Começa em **Funcionário**. A dica embaixo muda com a escolha |
| **Situação** | **Ativo** ou **Convidado** | Começa em **Ativo**. Dica: "Já entra na fazenda" ou "Espera a pessoa criar a conta" |

O que cada papel pode, conforme a dica do próprio campo:

| Papel | Dica |
| --- | --- |
| **Dono** | Vê e mexe em tudo, convida e remove pessoas |
| **Funcionário** | Vê e mexe em tudo, menos na equipe |
| **Nosso técnico** | Só olha, cuida da central e dos sensores |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar |
| **Adicionar** (ou Enter no campo de e-mail) | Grava. O texto vira "Salvando…" |

O que o banco faz ao salvar (função `admin_set_member`):

| Caso | Resultado |
| --- | --- |
| A pessoa tem conta e já está na equipe | O papel e a situação dela são atualizados |
| Existe um convite pendente para esse e-mail | O convite é atualizado com o papel novo. Se a conta já existe, o convite é ligado a ela e recebe a situação escolhida. Se não existe, continua **Convidado** |
| A pessoa não está na equipe e tem conta | Entra na equipe com o papel e a situação escolhidos |
| A pessoa não está na equipe e não tem conta | Entra como **Convidado**, mesmo que você tenha escolhido **Ativo** |

O convite de quem ainda não tem conta vira ativo sozinho quando a pessoa cria a conta e entra com aquele e-mail. Já quem tem conta e foi posto como **Convidado** não entra na fazenda: as regras do banco só contam membro ativo. Para liberar, volte a situação para **Ativo**.

Avisos: **Pessoa adicionada**, com o papel e a fazenda. Se falhar, **Não deu para adicionar**.

Pontos de atenção:

- Este diálogo não manda e-mail de convite. Ele só grava a pessoa na equipe. Se ela ainda não tem conta, crie a conta ou gere um **Link de convite** na tela [Usuários](#usuários).
- A central não impede trocar o papel do único dono nem removê-lo. Se a fazenda ficar sem dono ativo, o cabeçalho passa a mostrar "sem dono ativo". Confira antes de salvar.

#### Mudar papel ou situação

É o mesmo diálogo, aberto pelos 3 pontinhos da pessoa. O título vira **Mudar papel ou situação**, o e-mail fica travado e o botão principal vira **Salvar**. Avisos: **Pessoa atualizada** ou **Não deu para atualizar**.

#### Remover da fazenda

Abre a confirmação **Remover** seguida do e-mail, com o texto "Essa pessoa deixa de entrar na fazenda. Dá para adicionar de novo depois."

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem remover |
| **Remover** | Apaga a linha da pessoa na equipe desta fazenda. Serve também para convite pendente |

A conta da pessoa continua existindo e ela segue nas outras fazendas em que estiver. Avisos: **Pessoa removida** ou **Não deu para remover**.

### Silos

Uma linha por silo, em ordem de código. O canto do painel diz quantos são.

| Coluna | O que mostra |
| --- | --- |
| **Silo** | O nome e o código (por exemplo, Silo D e `silo-d`) |
| **Grão** | O grão guardado |
| **Capacidade** | Em toneladas |
| **Cabos × pontos** | Quantos cabos e quantos pontos de medição o silo tem. Some no celular |
| **Máx.** | A temperatura mais alta entre todas as leituras do silo nas últimas 3 horas, em °C. Sem leitura nesse tempo, um traço |
| **Última leitura** | Há quanto tempo chegou a leitura mais nova. Só em telas bem largas |

A coluna **Máx.** mostra só o número. Ela não diz se está dentro ou fora do limite. Os limites de temperatura e as regras de aviso são uma proposta que ainda será validada por agrônomo (veja [Regras de aviso](17-regras-de-aviso.md)).

Vazio: **Nenhum silo cadastrado**, com "O cliente cadastra em Configurações › Fazenda e silos, ou você põe os dados de exemplo."

Esta tela não cria nem edita silo. Para isso, use **Ver como cliente** e vá em [Configurações](11-configuracoes.md).

### Centrais

Uma linha por central da fazenda, da mais antiga para a mais nova.

| Informação | O que mostra |
| --- | --- |
| Nome | O nome da central |
| Selo e tempo | **Em contato**, **Muda** ou **Nunca falou**, e há quanto tempo falou |
| **Bateria** | A porcentagem e a palavra: boa (50 % ou mais), baixa (de 20 % a 49 %) ou trocar (menos de 20 %) |
| **Sinal** | O valor em dBm e a palavra: bom (de -70 para cima), médio (de -85 a -71) ou fraco (abaixo de -85) |
| **Versão** | A versão do programa da central |

Sem valor, cada campo mostra um traço. Vazio: **Nenhuma central**, com "A central aparece aqui quando manda a primeira leitura para o banco."

### Avisos abertos

Os avisos de silo que o servidor tem registrados para a fazenda, do mais novo ao mais antigo. Cada linha mostra o silo e o ponto (por exemplo "Silo D · geral"), o selo do nível e "avisado há" tanto tempo.

Vazio: **Nenhum aviso aberto**, com "Nenhum silo desta fazenda está esquentando agora." Lembre que isso só vale se a central da fazenda estiver em contato.

### E-mails

Os registros de e-mail da fazenda, do mais novo ao mais antigo. A tela traz no máximo 50 e mostra 10 por página. O painel ocupa a largura toda no computador.

| Coluna | O que mostra |
| --- | --- |
| **Quando** | Data e hora |
| **Para** | O destinatário |
| **Modelo** | O tipo do e-mail. Some no celular |
| **Assunto** | O assunto. Só a partir de 1280 px |
| **Situação** | **Enviado**, **Simulado**, **Não saiu** ou **Sem situação** |

Vazio: **Nenhum e-mail saiu para esta fazenda**, com "Avisos de silo, resumos e cargas entregues aparecem aqui."

### Links de carga abertos

Os links de motorista da fazenda que ainda não venceram, do mais novo ao mais antigo. Cada linha mostra o silo e o comprador da carga (ou o código da carga, se não houver resumo), o começo do endereço do link (`/carga/` e os 8 primeiros caracteres) e quando vence.

A lista é só para conferir. Não há botão de abrir, copiar ou cancelar o link aqui. Isso se faz na [Expedição](06-expedicao.md), vendo como cliente.

Vazio: **Nenhum link de motorista aberto**, com "Cada carga planejada gera um link que o motorista abre no celular."

### Documentos da fazenda

A plataforma guarda as configurações, o estoque, as cargas e o calendário de cada fazenda como documentos no banco (tabela `farm_state`, veja [Banco de dados](15-banco-de-dados.md)). Esta lista mostra quais existem.

| Coluna | O que mostra |
| --- | --- |
| **Documento** | O nome técnico do documento |
| **Versão** | Sobe a cada vez que o documento é gravado |
| **Atualizado** | Data e hora da última gravação |

Serve para saber se o cliente está usando a plataforma e quando mexeu pela última vez. O conteúdo do documento não é mostrado.

Vazio: **Nada salvo ainda**, com "Configurações, estoque, cargas e calendário viram documentos quando o cliente mexe na plataforma."

### Ações perigosas desta tela

| Ação | Onde fica | Pede confirmação? | O que faz |
| --- | --- | --- | --- |
| **Apagar fazenda** | 3 pontinhos do cabeçalho | Sim, digitando o nome | Apaga a fazenda e tudo o que é dela. Não tem volta |
| **Remover da fazenda** | 3 pontinhos da pessoa | Sim, um clique | Tira a pessoa da equipe |
| **Marcar como exemplo** | 3 pontinhos do cabeçalho | Não | A simulação passa a escrever leituras inventadas na fazenda |
| **Pôr dados de exemplo** | 3 pontinhos do cabeçalho | Não | Põe os dados da Fazenda Santa Luzia. O banco recusa em fazenda de verdade que já tem dados |
| **Mudar papel ou situação** | 3 pontinhos da pessoa | Não, salva direto | Pode deixar a fazenda sem dono ativo |

## Centrais

Endereço: `/admin/centrais`. Mostra as centrais de todas as fazendas numa lista só, para achar rápido quem parou de falar.

![Centrais de todas as fazendas](img/admin-computador-04-centrais.webp)

### Cabeçalho

A linha de baixo do título diz quantas estão em contato, quantas estão mudas e quantas leituras chegaram em 24 horas. Antes de carregar: "As centrais de todas as fazendas."

| Botão ou controle | O que faz |
| --- | --- |
| **Ver as mudas** | Troca o filtro para **Mudas**. Fica apagado quando não há nenhuma |
| **Atualizar** | Relê a lista de centrais |
| 3 pontinhos › **Ver as fazendas** | Vai para `/admin/fazendas` |

### Os três cartões

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Em contato** | Quantas centrais falaram há menos de 2 horas. Ao lado, "de N": o total | "falaram há menos de 2 h" | Sem cor |
| **Mudas** | O total menos as que estão em contato. Inclui as que nunca falaram | "ligar para o cliente" ou "nenhuma" | Amarelo se houver alguma |
| **Leituras em 24 h** | A soma da coluna **Leituras 24 h** de todas as linhas | "de todas as centrais" | Sem cor |

A conta de leituras é feita por fazenda, não por central. Numa fazenda com duas centrais, as duas linhas mostram o mesmo número (o da fazenda) e ele entra duas vezes na soma do cartão.

### Busca e filtros

| Botão ou controle | O que faz |
| --- | --- |
| Campo de busca ("Central, fazenda ou versão…") | Procura no nome da central, no nome da fazenda e na versão. Não liga para maiúsculas. Aqui os acentos contam |
| **Todas** | Mostra todas |
| **Em contato** | Só as que falaram há menos de 2 horas |
| **Mudas** | Só as que não estão em contato, incluindo as que nunca falaram |
| Contador | Quantas centrais passaram no filtro |

### A tabela

O painel se chama **Centrais por última vez que falaram**. Quem falou por último fica em cima. Quem nunca falou fica no fim. São 20 por página.

| Coluna | O que mostra |
| --- | --- |
| **Central** | O nome da central |
| **Fazenda** | O nome da fazenda, com link para a tela dela |
| **Situação** | O selo **Em contato**, **Muda** ou **Nunca falou** |
| **Última vez** | Há quanto tempo a central falou |
| **Bateria** | A porcentagem e a palavra **Boa**, **Baixa** ou **Trocar** |
| **Sinal** | O valor em dBm e a palavra **Bom**, **Médio** ou **Fraco** |
| **Versão** | A versão do programa da central. Só em telas bem largas |
| **Leituras 24 h** | Quantas leituras a fazenda da central recebeu em 24 horas |
| (sem título) | O botão **Ver como cliente** |

| Botão ou controle | O que faz |
| --- | --- |
| Nome da fazenda | Abre `/admin/fazendas/:id` |
| **Ver como cliente** | Abre a plataforma na fazenda da central |

O rodapé repete a regra: "“Em contato” é a central que mandou leitura há menos de 2 h. Uma central muda pode ser energia, internet ou o aparelho desligado: vale ligar para o cliente."

Esta tela só mostra. Para ver a chave de cada silo ou testar a conexão da central, entre como cliente e abra [Configurações](11-configuracoes.md), na parte da conexão da central, ou [Equipamentos](10-equipamentos.md).

## Avisos

Endereço: `/admin/avisos`. Mostra os avisos de silo abertos em todas as fazendas.

![Avisos abertos em todas as fazendas](img/admin-computador-05-avisos.webp)

### O que é um aviso nesta tela

Esta lista não é calculada na hora. Ela mostra o que o servidor registrou (tabela `alert_notices`).

- A cada hora, no minuto 5, o relógio do servidor chama a função `notify`. Ela confere os silos de cada fazenda.
- Para cada alerta aberto que ainda não foi avisado naquele nível, a função manda o e-mail de aviso (se a fazenda está com os avisos por e-mail ligados e tem destinatário) e grava o aviso nesta lista. O aviso é gravado mesmo quando o e-mail não sai por falta de destinatário ou por estar desligado.
- Quando o silo volta ao normal, a função tira o aviso da lista. Se o problema voltar, avisa de novo.

Consequências:

- Um alerta que acabou de aparecer na plataforma do cliente pode levar até uma hora para surgir aqui.
- Se o relógio do servidor estiver parado, a lista congela. Confira na tela [Sistema](#sistema).
- A central não fecha nem apaga aviso. Ele sai sozinho quando o silo volta ao normal.

Os limites de temperatura e as regras que abrem um aviso são uma proposta que ainda será validada por agrônomo. Veja [Regras de aviso](17-regras-de-aviso.md) e [Alertas](04-alertas.md).

### Cabeçalho

A linha de baixo diz quantos avisos estão abertos, em quantas fazendas, e quantos são críticos. Antes de carregar: "Silos esquentando em todas as fazendas."

| Botão ou controle | O que faz |
| --- | --- |
| **Ver os críticos** | Troca o filtro para **Crítico**. Fica apagado quando não há nenhum |
| **Atualizar** | Relê a lista de avisos |
| 3 pontinhos › **Ver as fazendas** | Vai para `/admin/fazendas` |
| 3 pontinhos › **Ver os e-mails** | Vai para `/admin/emails` |

### Os três cartões

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Avisos abertos** | Quantos avisos há na lista | "já mandados por e-mail" | Sem cor |
| **Críticos** | Quantos estão no nível crítico | "grão em risco" ou "nenhum" | Vermelho se houver algum |
| **Fazendas com aviso** | Quantas fazendas diferentes aparecem na lista | "vale ligar" ou "tudo em ordem" | Amarelo se houver alguma |

### Filtro

| Botão ou controle | O que faz |
| --- | --- |
| **Todos** | Mostra todos os avisos |
| **Atenção** | Só os de nível atenção |
| **Crítico** | Só os de nível crítico |
| Contador | Quantos avisos passaram no filtro |

Esta tela não tem campo de busca.

### A tabela

O painel se chama **Avisos abertos, do mais novo ao mais antigo**. São 20 por página.

| Coluna | O que mostra |
| --- | --- |
| **Fazenda** | O nome, com link para a tela da fazenda |
| **Silo e ponto** | Onde é o aviso, por exemplo "Silo D · geral" |
| **Nível** | O selo **Atenção** ou **Crítico** |
| **Avisado em** | Data e hora em que o servidor registrou o aviso |
| **Há quanto tempo** | O mesmo momento, em tempo corrido |
| (sem título) | O botão **Ver como cliente** |

O rodapé lembra: "O aviso fica aberto enquanto o silo continua acima do limite. Sem aviso não quer dizer seguro: a central precisa estar em contato para medir."

## E-mails

Endereço: `/admin/emails`. Mostra tudo o que a plataforma tentou mandar por e-mail, para todas as fazendas, e permite mandar um teste.

![E-mails de todas as fazendas](img/admin-computador-06-emails.webp)

### Cabeçalho

A linha de baixo diz quantos e-mails estão na lista e quantos não saíram. Antes de carregar: "Tudo o que a plataforma mandou por e-mail."

| Botão ou controle | O que faz |
| --- | --- |
| **Enviar teste** | Abre o diálogo de teste |
| **Atualizar** | Relê a lista de e-mails |
| 3 pontinhos › **Ver as fazendas** | Vai para `/admin/fazendas` |

### Os três cartões

A tela carrega os 300 registros mais novos. Os cartões contam dentro desses 300.

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Na lista** | Quantos registros foram carregados | "até 300 mais novos" | Sem cor |
| **Não saíram** | Quantos estão com a situação de erro | "conferir a chave do Resend" ou "nenhum" | Vermelho se houver algum |
| **Simulados** | Quantos estão como simulados | "servidor sem chave de envio" ou "nenhum" | Amarelo se houver algum |

### O que é "Simulado"

O servidor manda e-mail por um provedor chamado Resend. Para isso ele precisa de uma chave, guardada nos segredos do servidor.

| Situação | O que aconteceu |
| --- | --- |
| **Enviado** | O servidor tem a chave e o provedor aceitou a mensagem |
| **Simulado** | O servidor não tem a chave. Ele montou o e-mail, registrou e não mandou nada. Ninguém recebeu |
| **Não saiu** | O servidor tem a chave e o provedor devolveu erro. O texto do erro aparece em vermelho ao lado do selo |

Simulado é o normal no banco local de desenvolvimento. Num serviço publicado, simulado é sinal de que a chave não foi cadastrada: os clientes não estão recebendo aviso por e-mail.

O rodapé da tela diz o mesmo: "“Simulado” é e-mail que o servidor registrou sem mandar, porque não tem a chave do Resend. “Não saiu” é erro do provedor: o texto do erro aparece ao lado."

### Busca e filtros

| Botão ou controle | O que faz |
| --- | --- |
| Campo de busca ("Para, assunto, fazenda ou modelo…") | Procura no destinatário, no assunto, no nome da fazenda e no nome do modelo. Não liga para maiúsculas |
| **Todos** | Mostra todos |
| **Enviados** | Só os que o provedor aceitou |
| **Não saíram** | Só os que deram erro |
| **Simulados** | Só os registrados sem envio |
| Contador | Quantos e-mails passaram no filtro |

### A tabela

O painel se chama **E-mails, do mais novo ao mais antigo**. São 20 por página.

| Coluna | O que mostra |
| --- | --- |
| **Quando** | Data e hora do registro |
| **Fazenda** | A fazenda do e-mail, com link. O e-mail de teste da central não é de nenhuma fazenda e mostra um traço |
| **Para** | O destinatário |
| **Modelo** | O tipo do e-mail |
| **Assunto** | O assunto. Só a partir de 1280 px |
| **Situação** | O selo e, em caso de erro, o texto do erro |

Os modelos que podem aparecer:

| Modelo | O que é |
| --- | --- |
| **Boas-vindas** | O e-mail de boas-vindas da plataforma |
| **Convite da equipe** | Mandado quando o dono convida alguém em Configurações, na parte da equipe |
| **Aviso de silo** | Mandado pelo relógio do servidor quando um silo abre um aviso |
| **Resumo diário** | Mandado pelo relógio do servidor uma vez por dia, na hora que a fazenda escolheu |
| **Carga entregue** | O e-mail de carga entregue da expedição |
| **Teste** | O teste mandado pela central ou pela parte de e-mails das Configurações |

O que cada modelo traz e quem recebe está em [Configurações](11-configuracoes.md).

### Enviar teste

O diálogo se chama **Enviar e-mail de teste**. O texto explica: "Usa o mesmo caminho dos avisos de silo. Se chegar, os e-mails dos clientes também chegam." Abre por **Enviar teste** nesta tela e por **Enviar e-mail de teste** nos 3 pontinhos da Visão geral e do Sistema.

| Campo | O que é | Regras |
| --- | --- | --- |
| **Para** | O endereço que vai receber o teste | Obrigatório, com formato de e-mail. Erro: **Digite um e-mail válido**. Em E-mails e em Sistema já vem com o seu e-mail. Na Visão geral vem vazio |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mandar |
| **Enviar teste** (ou Enter) | Manda. O texto vira "Enviando…" |

O que acontece:

1. O servidor monta o e-mail do modelo **Teste**, com o nome "AgroMonitor" no lugar da fazenda e o seu e-mail como quem pediu.
2. Manda pelo mesmo caminho dos avisos e grava um registro, sem fazenda.
3. A lista de e-mails é relida, tenha dado certo ou não.

| Resultado | O que aparece |
| --- | --- |
| Enviado | **E-mail de teste enviado**, pedindo para conferir a caixa de entrada e o spam. O diálogo fecha |
| Simulado | **O e-mail de teste não saiu**, com "O servidor não tem a chave do Resend: o e-mail ficou só registrado como simulado." O diálogo continua aberto |
| Erro do provedor | **O e-mail de teste não saiu**, com o texto do erro. O diálogo continua aberto |

## Usuários

Endereço: `/admin/usuarios`. Mostra todas as contas da plataforma, em que fazendas cada uma entra e quem é admin. É aqui que se troca senha, se gera link de convite, se dá ou tira o acesso de admin e se apaga conta.

![Usuários da plataforma](img/admin-computador-07-usuarios.webp)

### Cabeçalho

A linha de baixo diz quantas contas existem, quantos admins e quantas contas ainda não confirmaram o e-mail. Antes de carregar: "Todas as contas da plataforma."

| Botão ou controle | O que faz |
| --- | --- |
| **Novo cliente** | Abre o diálogo de criar cliente (veja [Novo cliente](#novo-cliente)) |
| **Tornar alguém admin** | Abre o diálogo de dar acesso de admin pelo e-mail |
| **Atualizar** | Relê a lista de contas |
| 3 pontinhos › **Ver as fazendas** | Vai para `/admin/fazendas` |

### Os três cartões

| Cartão | A conta | Linha de baixo | Cor |
| --- | --- | --- | --- |
| **Contas** | Quantas contas existem no login da plataforma | "em toda a plataforma" | Sem cor |
| **Admins** | Quantas dessas contas estão na tabela `admins` | "veem todas as fazendas" | Sem cor |
| **Sem confirmar** | Quantas contas ainda não confirmaram o e-mail | "mande o link de convite" ou "todas confirmadas" | Amarelo se houver alguma |

### Busca e filtros

| Botão ou controle | O que faz |
| --- | --- |
| Campo de busca ("E-mail ou fazenda…") | Procura no e-mail da conta e nos nomes das fazendas em que ela entra. Não liga para maiúsculas |
| **Todos** | Mostra todas as contas |
| **Admins** | Só quem é admin da plataforma |
| **Sem confirmar** | Só quem ainda não confirmou o e-mail |
| **Sem fazenda** | Só as contas que não estão na equipe de nenhuma fazenda |
| Contador | Quantas contas passaram no filtro |

### A tabela

O painel se chama **Contas**. A conta mais nova fica em cima. São 20 por página.

| Coluna | O que mostra |
| --- | --- |
| **E-mail** | O e-mail da conta, o selo **Admin** se for admin e o selo "você" na sua própria linha |
| **Fazendas** | Um selo por fazenda, com o nome e o papel ("Fazenda Santa Luzia · dono"). Fica amarelo quando o convite ainda está pendente. Sem fazenda: "sem fazenda" |
| **Confirmado** | **Sim** ou **Não**. Parar o mouse no **Não** mostra "Ainda não confirmou o e-mail: mande o link de convite" |
| **Criado** | Data e hora em que a conta foi criada |
| **Último acesso** | Há quanto tempo a pessoa entrou pela última vez, ou "nunca entrou" |
| (sem título) | **Trocar senha** e os 3 pontinhos |

| Botão ou controle | O que faz |
| --- | --- |
| **Trocar senha** | Abre o diálogo de definir uma senha nova para a conta |
| 3 pontinhos › **Link de convite** | Gera um link para a pessoa escolher a senha e entrar |
| 3 pontinhos › **Tornar admin** ou **Tirar admin** | Dá ou tira o acesso de admin, na hora, sem pedir confirmação. Fica apagado na sua própria linha |
| 3 pontinhos › **Apagar usuário** | Abre a confirmação de apagar. Fica apagado na sua própria linha e na linha de quem é admin |

O rodapé lembra: "Apagar um usuário não apaga a fazenda dele: outra pessoa pode virar dona depois. Um admin precisa deixar de ser admin antes de ser apagado."

Um convite feito para um e-mail que ainda não tem conta não aparece nesta tela, porque não existe conta. Ele aparece na equipe da fazenda, na tela [Fazenda](#fazenda).

### Tornar alguém admin

O diálogo se chama **Tornar admin da plataforma**. O texto avisa: "A conta precisa existir. Um admin vê e mexe em todas as fazendas: dê só para quem é da AgroMonitor."

| Campo | O que é | Regras |
| --- | --- | --- |
| **E-mail da conta** | O e-mail de uma conta que já existe | Obrigatório, com formato de e-mail. Erro: **Digite um e-mail válido** |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar |
| **Tornar admin** (ou Enter) | Grava. O texto vira "Salvando…" |

O banco procura a conta pelo e-mail e escreve a pessoa na tabela `admins`. Se não existir conta, devolve "Não existe conta com o e-mail" seguido do e-mail e de "A pessoa precisa criar a conta primeiro." Se a pessoa já for admin, nada muda.

Avisos: **Novo admin**, dizendo que a pessoa "agora vê e mexe em todas as fazendas". Se falhar: **Não deu para tornar admin**.

O item **Tornar admin** dos 3 pontinhos faz a mesma coisa para a conta daquela linha, sem abrir diálogo.

### Tirar admin

Na tela Usuários, pelos 3 pontinhos, o acesso sai na hora. Na tela Sistema, o mesmo botão pede confirmação.

O banco tem duas travas:

| Trava | Mensagem |
| --- | --- |
| Ninguém tira o próprio acesso | **Você não pode tirar o seu próprio acesso de admin.** |
| Sempre sobra pelo menos um admin | **Tem que sobrar pelo menos um admin.** |

Avisos: **Deixou de ser admin**, dizendo que a pessoa "volta a ver só as fazendas em que entra". Se falhar: **Não deu para tirar o admin**.

### Trocar senha

O diálogo se chama **Trocar a senha**. O texto diz para quem é a senha e pede: "Avise a pessoa por um canal seguro."

| Campo | O que é | Regras |
| --- | --- | --- |
| **Nova senha** | A senha nova da conta | Obrigatório, pelo menos 8 caracteres. Erro: **Pelo menos 8 caracteres** |
| **Repita a nova senha** | A mesma senha, de novo | Precisa ser igual. Erro: **As duas senhas precisam ser iguais** |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar |
| **Trocar senha** (ou Enter no segundo campo) | Grava. O texto vira "Trocando…" |

A troca vale na hora. A pessoa não precisa do e-mail de recuperação e a central não manda e-mail nenhum avisando: é você quem avisa. Os dois campos escondem o que é digitado.

Avisos: **Senha trocada**, dizendo que a pessoa "entra com a nova senha a partir de agora". Se falhar: **Não deu para trocar a senha**, com o motivo (por exemplo **Usuário não encontrado.**).

Prefira o **Link de convite** quando der. Com ele a pessoa escolhe a própria senha e você não fica sabendo qual é.

### Link de convite

Gera um link de acesso para uma conta que já existe. Ao abrir, a pessoa escolhe a senha e entra. Serve para quem não confirmou o e-mail e para quem esqueceu a senha.

Ao clicar, aparece o aviso **Link de convite pronto** e abre o diálogo **Link de convite**, com o texto "Mande este link para a pessoa. Ao abrir, a pessoa escolhe a senha e entra."

| Botão ou controle | O que faz |
| --- | --- |
| **Copiar** | Copia o link. Avisa **Link copiado**. Se o navegador não deixar copiar: **Não deu para copiar**, com "Selecione o texto e copie à mão." |
| **Pronto** | Fecha |

A central não manda o link por e-mail. Mande você, por um canal seguro: quem tiver o link entra na conta. Se falhar: **Não deu para gerar o link**.

### Apagar usuário

O diálogo se chama **Apagar** seguido do e-mail. O texto explica: "A conta some e a pessoa não entra mais. As fazendas em que ela estava continuam, sem ela."

| Campo | O que é | Regras |
| --- | --- | --- |
| "Digite ... para confirmar", com o e-mail da conta em negrito no meio | Trava de segurança | Precisa ser igual ao e-mail, letra por letra. Embaixo: "Isso não tem volta." |

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem apagar |
| **Apagar usuário** | Só acende quando o e-mail digitado confere |

O servidor recusa em dois casos, mesmo que alguém tente por fora da tela:

| Caso | Mensagem |
| --- | --- |
| A conta é a sua | **Você não pode apagar a sua própria conta.** |
| A conta é de um admin | **Essa pessoa é admin. Tire o acesso de admin antes de apagar.** |

Avisos: **Usuário apagado**, dizendo que a pessoa "não entra mais" e que "as fazendas continuam". Se falhar: **Não deu para apagar**.

Se a pessoa apagada era a única dona de uma fazenda, a fazenda fica sem dono. Ponha outro dono pela tela [Fazenda](#fazenda), em **Adicionar pessoa**.

## Sistema

Endereço: `/admin/sistema`. Mostra se o servidor está fazendo o trabalho dele sozinho, quem é admin, em que banco a central está ligada e o passo a passo para publicar.

### Cabeçalho

O título é **Sistema**. A linha de baixo é fixa: "O relógio do servidor, a simulação, quem é admin e como publicar no Supabase real."

| Botão ou controle | O que faz |
| --- | --- |
| **Rodar a simulação agora** | Roda uma rodada da simulação das fazendas de exemplo. O texto vira "Rodando…" |
| **Tornar alguém admin** | Abre o mesmo diálogo da tela Usuários |
| **Atualizar** | Relê tudo o que a central já carregou |
| 3 pontinhos › **Enviar e-mail de teste** | Abre o diálogo de teste, já com o seu e-mail |

### Relógio do servidor

O "relógio" é o agendador do banco (a extensão `pg_cron`). Ele dispara trabalhos de tempos em tempos, sem ninguém clicar. O selo no canto do painel diz **Ligado** ou **Parado**, com a mesma regra do cartão da Visão geral.

A tabela mostra todos os trabalhos agendados, em ordem de nome, com a última rodada de cada um.

| Coluna | O que mostra |
| --- | --- |
| **Trabalho** | O nome em palavras e, embaixo, o nome técnico |
| **De quanto em quanto** | A regra de horário, no formato do agendador. Some no celular |
| **Ativo** | **Sim** ou **Não**. Some no celular |
| **Última rodada** | Há quanto tempo rodou pela última vez, ou "nunca rodou". Parar o mouse mostra a data e a hora |
| **Como foi** | **Deu certo**, **Falhou** ou um traço se ainda não rodou |

Os dois trabalhos que o projeto cria:

| Nome técnico | De quanto em quanto | O que faz |
| --- | --- | --- |
| `agromonitor-simulacao` | A cada 5 minutos (`*/5 * * * *`) | Cria leituras novas nas fazendas marcadas como exemplo. Na tela, o nome em palavras é **Simulação das fazendas de exemplo** |
| `agromonitor-avisos-hora` | No minuto 5 de cada hora (`5 * * * *`) | Chama a função `notify`, que confere os silos de todas as fazendas, manda os avisos por e-mail e o resumo diário |

Hoje a tela só tem nome em palavras para o trabalho da simulação. O dos avisos aparece com o nome técnico nas duas linhas. O código tem o nome **Avisos por e-mail** guardado para um trabalho chamado `agromonitor-notify`, que não é o nome que o SQL cria.

O rodapé do painel explica: "A simulação cria leituras nas fazendas marcadas como exemplo. Os avisos por e-mail conferem todos os silos e mandam o aviso quando um passa do limite."

Sem nenhum trabalho, o painel mostra **Nenhum trabalho agendado**, com "O banco não tem o pg_cron ligado ou os trabalhos ainda não foram criados (supabase/06_simulacao.sql). Sem ele, a simulação e os avisos por e-mail não rodam sozinhos."

Como ler este painel:

- **Parado** ou lista vazia: os clientes não recebem aviso por e-mail e a tela [Avisos](#avisos) não se atualiza.
- Trabalho dos avisos com **Falhou**, ou com a última rodada há mais de uma hora: algo travou no caminho do aviso. Mande um e-mail de teste para separar problema de relógio de problema de envio.
- O trabalho dos avisos só é agendado se o banco tiver guardados o endereço do projeto e a chave de serviço. Sem isso o SQL avisa e não agenda. Veja [Servidor e central](16-servidor-e-central.md).

### Rodar a simulação agora

Faz na hora o que o relógio faz a cada 5 minutos: uma rodada da simulação, para todas as fazendas marcadas como exemplo. Não mexe em fazenda de verdade.

| Resultado | Aviso |
| --- | --- |
| Deu certo | **Simulação rodada**, com "As fazendas de exemplo ganharam leituras novas." A central relê tudo |
| Falhou | **A simulação não rodou**, com o motivo. Se o SQL da simulação não está no banco: **A simulação (06_simulacao.sql) ainda não foi colada.** |

Serve para testar sem esperar o relógio e para dar leituras frescas a uma fazenda de exemplo antes de uma demonstração.

### Admins da plataforma

Lista quem está na tabela `admins`, do mais antigo para o mais novo. Cada linha mostra o e-mail, o selo "você" na sua linha e desde quando a pessoa é admin. O canto do painel diz quantas pessoas são.

| Botão ou controle | O que faz |
| --- | --- |
| **Tirar admin** | Abre a confirmação. Fica apagado na sua própria linha e quando só existe um admin |

A confirmação se chama **Tirar o admin de** seguido do e-mail, com o texto "A pessoa volta a ver só as fazendas em que é membro. Dá para tornar admin de novo depois."

| Botão ou controle | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar |
| **Tirar admin** | Tira a pessoa da tabela `admins`. A conta dela continua |

O rodapé resume a regra: "Um admin vê e mexe em todas as fazendas. Sempre fica pelo menos um, e ninguém tira o próprio acesso."

Se a lista vier vazia, a tela mostra **Nenhum admin**, com "Isso não devia acontecer: você está aqui."

### Banco em uso

Mostra a que banco esta central está ligada. Serve para não confundir o banco de teste com o de verdade.

| Linha | O que mostra |
| --- | --- |
| **Projeto** | O endereço do banco, sem a chave. No banco local, vem com "· banco local" |
| **Onde** | O selo **Banco local (Docker)** quando o endereço é do próprio computador, ou **Supabase na nuvem** nos outros casos |
| **Você** | O e-mail de quem está logado |

### Como colocar no Supabase real

Um passo a passo fixo, escrito na própria tela. Não tem botão: é um lembrete para quem vai publicar.

1. Abrir `supabase/colar/LEIA-ME.md` no projeto. Ele tem a ordem certa e o que colar.
2. No SQL Editor do Supabase, colar `supabase/colar/01_tudo.sql` (tabelas, regras, relógio e a central de admin).
3. Publicar as funções de `supabase/colar/functions/` (`ingest`, `notify`, `send-email` e `admin`) e as chaves do Resend.
4. Criar o acesso de admin no SQL Editor, com a função `admin_bootstrap`, o seu e-mail e uma senha forte.
5. Apontar a plataforma para o projeto (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`), entrar e abrir `/admin`.

O fecho do painel diz como conferir: "Depois de publicar, volte aqui: o relógio tem de aparecer ligado e o e-mail de teste tem de chegar."

Um ponto em que os textos do projeto não batem: o passo 3 desta tela fala em publicar a função `admin` com "Verify JWT" ligado. Já o guia `supabase/colar/LEIA-ME.md` manda deixar o "Verify JWT" desligado nas quatro funções, porque a função `admin` confere o login por dentro. Na hora de publicar, siga o guia. O passo a passo completo está em [Servidor e central](16-servidor-e-central.md) e em [Código e comandos](18-codigo-e-comandos.md).

## Estados da tela

### Carregando

| Onde | O que aparece |
| --- | --- |
| Conferindo o login e se é admin | Uma rodinha girando no meio da tela |
| Baixando a tela pela primeira vez | O esqueleto da página, em blocos cinza |
| Cartões | "…" no lugar do número |
| Listas e tabelas | Linhas cinza piscando no lugar dos dados |
| Título da tela Fazenda | "Carregando…" |
| Relendo com dados já na tela | Os dados ficam e o botão **Atualizar** gira |

### Erro

| Situação | O que aparece |
| --- | --- |
| Uma leitura do banco falhou | No lugar da lista: **Não deu para ler do banco**, o motivo e o botão **Tentar de novo** |
| A fazenda não existe ou foi apagada | A tela Fazenda mostra o título "Fazenda", o bloco de erro com **Fazenda não encontrada.** e o botão **Voltar às fazendas** |
| Uma ação falhou (salvar, apagar, enviar) | Um aviso vermelho no canto, com o título da ação (o padrão é **Não deu para fazer isso**) e o motivo |
| Sem banco configurado | Qualquer leitura ou ação devolve **A central de admin precisa do banco ligado.** Na prática ninguém chega a esse ponto, porque sem banco ninguém é admin |
| Sessão vencida ao chamar o servidor | **Sua sessão venceu. Entre de novo.** |
| O servidor da central não respondeu | **O servidor da central não respondeu.** ou "O servidor da central respondeu com erro" seguido do número |
| A tela quebrou | O bloco **Algo deu errado nesta tela**, com **Tentar de novo**, **Ir para o Início** e os detalhes técnicos dobrados. O botão **Ir para o Início** leva para a plataforma, não para a central |
| Sem rede | A faixa amarela "Sem conexão" embaixo da barra de cima |

O motivo do erro vem em português. As mensagens escritas no banco e no servidor chegam como estão. Erros de conexão e de tabela que não existe são trocados por uma frase simples, como "Sem conexão com o banco" ou "As tabelas ainda não existem neste banco".

### Vazio

| Tela ou painel | Sem nada cadastrado | Com filtro que não acha nada |
| --- | --- | --- |
| Visão geral › Fazendas que pedem atenção | **Tudo em ordem** | Não tem filtro |
| Visão geral › Últimos e-mails | **Nenhum e-mail saiu ainda** | Não tem filtro |
| Fazendas | **Nenhuma fazenda ainda**, com o botão **Novo cliente** | **Nenhuma fazenda com esse filtro**: "Mude o filtro ou a busca." |
| Fazenda › Equipe | **Ninguém nesta fazenda**, com o botão **Adicionar** | Não tem filtro |
| Fazenda › Silos | **Nenhum silo cadastrado** | Não tem filtro |
| Fazenda › Centrais | **Nenhuma central** | Não tem filtro |
| Fazenda › Avisos abertos | **Nenhum aviso aberto** | Não tem filtro |
| Fazenda › E-mails | **Nenhum e-mail saiu para esta fazenda** | Não tem filtro |
| Fazenda › Links de carga abertos | **Nenhum link de motorista aberto** | Não tem filtro |
| Fazenda › Documentos da fazenda | **Nada salvo ainda** | Não tem filtro |
| Centrais | **Nenhuma central ainda**: "Uma central aparece aqui ao mandar a primeira leitura." | **Nenhuma central com esse filtro**: "Mude o filtro ou a busca." |
| Avisos | **Nenhum silo esquentando**: "Quando um silo passar do limite e o e-mail sair, o aviso aparece aqui até o silo voltar ao normal." | **Nenhum aviso desse nível**: "Mude o filtro." |
| E-mails | **Nenhum e-mail saiu ainda**: "Mande um teste para conferir se o envio está de pé.", com o botão **Enviar teste** | **Nenhum e-mail com esse filtro**: "Mude o filtro ou a busca." |
| Usuários | **Nenhuma conta**: "Crie o primeiro cliente." | **Nenhuma conta com esse filtro**: "Mude o filtro ou a busca." |
| Sistema › Relógio do servidor | **Nenhum trabalho agendado** | Não tem filtro |
| Sistema › Admins da plataforma | **Nenhum admin** | Não tem filtro |

### Sem leitura e sem permissão

| Situação | O que aparece |
| --- | --- |
| Fazenda com silo e sem leitura em 24 horas | Entra em **Fazendas que pedem atenção** com o selo "sem leitura há 24 h" |
| Silo sem leitura nas últimas 3 horas | Um traço na coluna **Máx.** da tela Fazenda |
| Central que nunca falou | O selo **Nunca falou** e o texto "nunca" |
| Quem não é admin abre `/admin` | Não vê tela de erro: é levado para a plataforma |
| Quem não é admin chama o banco direto | O banco responde **Só a central de admin da AgroMonitor pode fazer isso.** ou devolve lista vazia |

## Quem pode fazer o quê

A central não distingue dono, funcionário e técnico. Esses papéis valem dentro de uma fazenda. Aqui a pergunta é uma só: a conta está na tabela `admins`?

| Ação | Admin | Dono, funcionário ou técnico (sem ser admin) |
| --- | --- | --- |
| Abrir qualquer tela de `/admin` | Sim | Não, é levado para a plataforma |
| Ver todas as fazendas, centrais, avisos, e-mails e contas | Sim | Não |
| Ver como cliente qualquer fazenda, lendo e gravando | Sim | Não. Cada um só vê as fazendas em que é membro ativo |
| Criar cliente, renomear, marcar exemplo, apagar fazenda | Sim | Não |
| Mexer na equipe de qualquer fazenda | Sim | Não. O dono mexe só na equipe da própria fazenda, pelas Configurações |
| Trocar senha, gerar link, apagar conta | Sim, menos apagar a própria conta e a de outro admin | Não |
| Tornar ou tirar admin | Sim, menos tirar o próprio acesso e o do último admin | Não |
| Rodar a simulação e mandar e-mail de teste | Sim | Não |
| Criar o primeiro admin (`admin_bootstrap`) | Só pelo SQL Editor do Supabase | Só pelo SQL Editor do Supabase |

Vendo como cliente, o banco não olha o papel do admin naquela fazenda. Ele passa pela regra `admin_tudo`, que libera ler e gravar.

Um admin pode também ser membro de uma fazenda. Nesse caso ele abre essa fazenda como qualquer membro, sem a faixa "como admin".

## No celular e no tablet

![Lista de fazendas da central no celular](img/admin-celular-02-fazendas.webp)

O que muda na moldura:

| Largura | O que muda |
| --- | --- |
| Abaixo de 1024 px | O menu lateral some. Entra a barra de baixo com **Visão geral**, **Fazendas**, **Centrais**, **Usuários** e **Mais**. A marca **Central** vai para a barra de cima, e o texto "Central de admin" com a data some |
| Abaixo de 768 px | O texto "vendo Fazenda X" some da barra de cima |
| Abaixo de 640 px | O selo fica só **Ao vivo**, sem o tempo da sincronização. Os botões do cabeçalho ficam mais apertados e o segundo botão de texto perde o desenho (por exemplo **Adicionar pessoa** e **Tornar alguém admin**) |
| Abaixo de 360 px | A marca da barra de cima fica só a folha |

O que muda em cada tela:

| Tela | No celular e no tablet |
| --- | --- |
| Visão geral | Os oito cartões ficam em 2 colunas (4 a partir de 768 px). A lista de atenção vira cartões com o nome, os selos e o botão **Ver**, sem as colunas **Dono** e **Última leitura** (abaixo de 768 px). Os painéis **Últimos e-mails** e **Sistema** vão para baixo da lista (abaixo de 1280 px) |
| Fazendas | Abaixo de 1280 px a tabela vira um cartão por fazenda: nome, selo **Exemplo**, dono, 3 pontinhos, o selo da central, "N pessoas", "N silos", o selo vermelho de avisos e os botões **Ver como cliente** e **Detalhes**. Somem **E-mails 7 d** e **Leituras 24 h**. Abaixo de 640 px o campo de busca ocupa a largura toda |
| Fazenda | Os seis cartões ficam em 2 colunas (3 a partir de 768 px, 6 a partir de 1280 px). Os painéis ficam um embaixo do outro (lado a lado só a partir de 1280 px). Em **Silos** some **Cabos × pontos** abaixo de 640 px. Em **E-mails** some **Modelo** abaixo de 640 px e **Assunto** abaixo de 1280 px |
| Centrais | Abaixo de 1280 px cada central vira um cartão: nome, selo, fazenda, há quanto tempo falou, uma linha com bateria, sinal e leituras em 24 horas, e o botão **Ver como cliente**. A versão não aparece. O sinal vem só em palavra, sem o valor em dBm |
| Avisos | Abaixo de 768 px cada aviso vira um cartão com o silo, o nível, a fazenda e "avisado há" tanto tempo. O botão **Ver como cliente** não aparece: clique no nome da fazenda e use o botão da tela dela |
| E-mails | Abaixo de 1024 px cada e-mail vira um cartão com o modelo, o selo, o assunto, o destinatário, a fazenda, a data e o erro em vermelho, se houver |
| Usuários | Abaixo de 1280 px cada conta vira um cartão: e-mail, selos, uma linha com "criado", "último acesso" e "e-mail não confirmado", os selos das fazendas, o botão **Trocar senha** e os 3 pontinhos |
| Sistema | Os painéis ficam um embaixo do outro. Na tabela do relógio somem **De quanto em quanto** e **Ativo** abaixo de 640 px |

Os três cartões de Centrais, Avisos, E-mails e Usuários ficam sempre em 3 colunas, em qualquer largura. Os filtros com muitas opções rolam de lado. No diálogo **Novo cliente**, os campos ficam um embaixo do outro abaixo de 640 px.

## Por dentro

### Arquivos

| Arquivo | O que tem |
| --- | --- |
| `src/App.tsx` | As rotas de `/admin`, todas dentro de `ProtectedRoute admin` e da moldura `AdminShell` |
| `src/components/ProtectedRoute.tsx` | A regra de quem passa: sem login vai para `/login`, sem ser admin vai para `/dashboard`, admin sem fazenda vai para `/admin` |
| `src/context/AuthContext.tsx` | Chama `checkIsAdmin()` depois do login e liga a sincronização em modo admin |
| `src/components/admin/AdminShell.tsx` | A moldura: menu lateral, barra de cima, barra de baixo, "Ir para a plataforma" |
| `src/components/app/shellParts.tsx` | As peças de moldura que a central divide com a plataforma (selo **Ao vivo**, recolher, tema, faixa sem rede) |
| `src/components/app/AppShell.tsx` | A faixa "Você está vendo a fazenda como admin" e o item **Central de admin** do menu da conta |
| `src/components/admin/shared.tsx` | A leitura com estados (`useAdminQuery`, `QueryState`), `runAdmin`, os selos, os textos de tempo e `useViewAsClient` |
| `src/pages/admin/AdminOverview.tsx` | Visão geral |
| `src/pages/admin/AdminFarms.tsx` | Fazendas |
| `src/pages/admin/AdminFarm.tsx` | Fazenda |
| `src/pages/admin/AdminGateways.tsx` | Centrais |
| `src/pages/admin/AdminAlerts.tsx` | Avisos |
| `src/pages/admin/AdminEmails.tsx` | E-mails |
| `src/pages/admin/AdminUsers.tsx` | Usuários |
| `src/pages/admin/AdminSystem.tsx` | Sistema |
| `src/components/admin/NewClientDialog.tsx` | Novo cliente |
| `src/components/admin/MemberDialog.tsx` | Adicionar pessoa e mudar papel ou situação |
| `src/components/admin/RenameFarmDialog.tsx` | Renomear fazenda |
| `src/components/admin/ConfirmDeleteDialog.tsx` | A confirmação de apagar, digitando o nome |
| `src/components/admin/AddAdminDialog.tsx` | Tornar alguém admin |
| `src/components/admin/PasswordDialog.tsx` | Trocar senha |
| `src/components/admin/SendTestEmailDialog.tsx` | Enviar e-mail de teste |
| `src/lib/backend/admin.ts` | Os tipos, uma função por chamada ao banco e `adminCall` para a função de servidor |
| `src/lib/backend/sync.ts` | `viewFarmAsAdmin`, `isViewingAsAdmin`, `adminFarmId` e a abertura da fazenda em modo admin |
| `supabase/07_admin.sql` | A tabela `admins`, `is_admin()`, a regra `admin_tudo`, as funções `admin_*` e `admin_bootstrap` |
| `supabase/migrations/20261229000007_admin.sql` | Cópia gerada do arquivo acima. Não se edita à mão |
| `supabase/08_admin_local_de_exemplo.sql` | Só para o banco local: cria o admin de teste |
| `supabase/functions/admin/index.ts` | A função de servidor `admin` |
| `supabase/functions/_shared/mailer.ts` | O envio de e-mail e a regra do **Simulado** |

### De onde vêm os dados

A central não usa os stores da plataforma. Cada tela chama o banco direto, pelo React Query, com chaves que começam por `admin`. Depois de uma ação, as leituras afetadas são marcadas para reler. As leituras não tentam de novo sozinhas, não relêem ao voltar para a aba e valem por 15 segundos.

Funções do banco que só leem:

| Função | Quem usa | O que devolve |
| --- | --- | --- |
| `is_admin()` | Login, função de servidor | Sim ou não |
| `admin_overview()` | Visão geral, Sistema | Os onze números dos cartões e o `cron_ok` (relógio ligado ou parado) |
| `admin_farms()` | Visão geral, Fazendas | Uma linha por fazenda, com dono, contagens, a central que falou por último e a última leitura |
| `admin_farm(fazenda)` | Fazenda, Ver como cliente | A fazenda, a equipe, os silos, as centrais, os avisos, os 50 últimos e-mails, os links abertos e os documentos |
| `admin_gateways()` | Centrais | Uma linha por central, com a fazenda e as leituras em 24 horas |
| `admin_alerts()` | Avisos | As linhas de `alert_notices`, com o nome da fazenda |
| `admin_emails(limite)` | Visão geral (8), E-mails (300) | Os registros de `email_log` mais novos. O limite fica entre 1 e 1000 |
| `admin_users()` | Usuários | As contas do login, se confirmaram o e-mail, se são admin e as fazendas de cada uma |
| `admin_admins()` | Sistema | As linhas da tabela `admins` |
| `admin_cron()` | Sistema | Os trabalhos do agendador e a última rodada de cada um. Sem `pg_cron`, devolve vazio |
| `gateway_online(data)` | Usada pelas outras | A regra das 2 horas |

Funções do banco que gravam:

| Função | O que grava |
| --- | --- |
| `admin_add(e-mail)` | Uma linha em `admins` |
| `admin_remove(conta)` | Apaga a linha de `admins`, com as duas travas |
| `admin_set_member(fazenda, e-mail, papel, situação)` | Cria ou atualiza a linha em `farm_members` |
| `admin_remove_member(fazenda, id)` | Apaga a linha de `farm_members`, pelo id da conta ou pelo id da linha |
| `admin_create_farm(nome, e-mail do dono, exemplo)` | Uma linha em `farms` e o dono em `farm_members`. As telas não chamam direto: quem chama é a função de servidor |
| `admin_rename_farm(fazenda, nome)` | O campo `name` de `farms` |
| `admin_set_demo(fazenda, sim ou não)` | O campo `demo` de `farms` |
| `admin_delete_farm(fazenda)` | Apaga a linha de `farms`. O resto vai em cascata |
| `admin_seed_demo(fazenda)` | Copia silos, cabos, pontos e uma central da fazenda de exemplo mais antiga e preenche os documentos |
| `admin_simulate_tick()` | Chama `simulate_tick()`, que escreve leituras nas fazendas de exemplo |

Todas conferem `is_admin()` antes de qualquer coisa. As que devolvem lista respondem vazio para quem não é admin. As outras param com a mensagem de recusa. A permissão de executar foi dada só a quem está logado, e tirada de `admin_bootstrap`, `admin_check` e `admin_copy_demo_silos`, que só o próprio banco chama.

### A função de servidor `admin`

Fica em `supabase/functions/admin/index.ts`. Existe para o que precisa da chave de serviço e não dá para fazer só com SQL: mexer nas contas do login e mandar e-mail. A tela chama com `adminCall`, mandando o login de quem está na central. A função confere o login, chama `is_admin()` com esse login e só então usa a chave de serviço.

| Ação | O que recebe | O que faz |
| --- | --- | --- |
| `create_client` | E-mail, senha (opcional), nome (opcional), nome da fazenda, exemplo | Cria a conta, a fazenda, o dono e, se pedido, os dados de exemplo. Desfaz tudo se uma parte falhar |
| `reset_password` | Conta e senha nova | Troca a senha da conta |
| `delete_user` | Conta | Apaga a conta, menos a própria e a de admin |
| `invite_link` | E-mail | Gera o link de acesso de uma conta que já existe |
| `send_test_email` | Destinatário | Manda o e-mail de teste e grava em `email_log`, sem fazenda |

Respostas de recusa: sem login, **Entre na plataforma para usar a central de admin.** Sem ser admin, **Só a central de admin da AgroMonitor pode fazer isso.** Para falha inesperada, **Não deu para concluir. Tente de novo.**, e o detalhe técnico fica só no registro do servidor.

### O que fica guardado no navegador

| Chave | O que guarda |
| --- | --- |
| `agromonitor_admin_farm` | O id da fazenda escolhida em **Ver como cliente** |
| `agromonitor_sidebar` | Se o menu lateral está recolhido |
| `agromonitor_theme` | O tema escolhido em **Aparência** |

Nada da central é guardado em store local. Senhas digitadas nos diálogos vão direto para o servidor e não ficam no navegador.

### Páginas relacionadas

- [Navegação](01-navegacao.md): a moldura da plataforma, que a central copia.
- [Configurações](11-configuracoes.md): a equipe, os e-mails e a conexão da central, do lado do cliente.
- [Entrar e criar conta](12-entrar-e-criar-conta.md): o login e o que acontece com o link de convite.
- [Banco de dados](15-banco-de-dados.md): as tabelas e as regras de acesso.
- [Servidor e central](16-servidor-e-central.md): as funções de servidor e o relógio.
- [Regras de aviso](17-regras-de-aviso.md): quando um silo abre aviso.
- [Glossário](19-glossario.md): central, aviso, documento, exemplo.

[Voltar ao índice](Home.md)
