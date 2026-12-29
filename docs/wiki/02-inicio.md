# Início

O Início é a primeira tela da plataforma. Ele responde, de cima para baixo: está tudo bem? Quais silos pedem atenção? O que eu faço agora? O que está marcado para hoje?

## Como chegar

- Menu lateral: **Início**, no grupo **Monitoramento**. No celular, **Início** na barra de baixo.
- Endereço: `/dashboard`.
- Clicar na marca AgroMonitor (no menu lateral ou na barra de cima) também leva ao Início.
- Depois de entrar com a conta, é a tela que abre.
- Na busca (Ctrl K), digite "início", "home", "painel" ou "resumo".

![O Início no computador](img/plataforma-computador-01-inicio.webp)

A moldura em volta da tela (menu, busca, sininho, conta) está em [Navegação](01-navegacao.md).

## Ordem da tela

1. A frase do topo.
2. O lembrete dos primeiros passos (só enquanto faltar passo).
3. O cartão **Instalar no celular** (só no celular e no tablet, e só quando o navegador oferece).
4. Os cinco cartões de resumo.
5. **Seus silos**.
6. **O que fazer agora**, com **Hoje**, **Estoque** e **Ar de fora** ao lado.
7. **Silos em detalhe**.
8. A nota de rodapé.

## A frase do topo

O título da tela é uma frase que muda conforme a situação dos silos:

| Situação | Frase |
| --- | --- |
| Um silo em Crítico | "O Silo D precisa de você agora." |
| Mais de um silo em Crítico | "Silo C e Silo D precisam de você agora." |
| Nenhum Crítico, um silo em Atenção ou Sem medição | "O Silo C pede atenção." |
| Nenhum Crítico, mais de um em Atenção ou Sem medição | "Silo A, Silo C e Silo F pedem atenção." |
| Nenhum dos casos acima | "Nenhum aviso nos cabos." |

Regras:

- Crítico sempre ganha. Se há um silo em Crítico, a frase fala só dos críticos.
- Um silo **Sem medição** (com grão, mas sem nenhum sensor válido dentro dele) entra junto com os de Atenção, porque o sistema não consegue avisar sobre ele.
- "Nenhum aviso nos cabos" não quer dizer que está tudo seguro. Os sensores medem perto dos cabos, e um foco longe deles pode não aparecer. As vistorias de rotina continuam valendo.

Embaixo do título vem uma linha com o nome da fazenda, a quantidade de silos e a idade da leitura. Exemplo: "Fazenda Santa Luzia · 6 silos · leitura há 12 min". A idade é a da leitura mais nova entre todos os sensores da fazenda.

Como a situação de cada silo é decidida está resumido na [Tela do silo](03-silo.md) e completo em [Regras de aviso](17-regras-de-aviso.md). Os limites de temperatura e as regras são uma proposta, que ainda será validada por agrônomo.

## Lembrete dos primeiros passos

Enquanto faltar algum dos quatro primeiros passos, aparece uma faixa fina logo abaixo do título. Exemplo: **Faltam 2 passos** para a plataforma ficar completa · próximo: dizer quem é avisado.

| Botão ou controle | O que faz |
| --- | --- |
| **Continuar** | Abre a tela onde o próximo passo é feito. |
| X (**Esconder este lembrete**) | Esconde a faixa neste navegador. Ela não volta sozinha. |

Os quatro passos e como cada um é dado como feito:

| Passo | Fica feito quando | Para onde o botão leva |
| --- | --- | --- |
| **Cadastrar o primeiro silo** | Existe pelo menos um silo cadastrado | Configurações, aba Fazenda e silos |
| **Dizer quem é avisado** | Pelo menos um contato tem um canal de aviso marcado | Configurações, aba Avisos e contatos |
| **Ligar a central** | A plataforma está ao vivo, ligada ao banco | Configurações, aba Conexão |
| **Conferir os limites por grão** | Todo grão armazenado tem limite definido | Configurações, aba Limites por grão |

Ninguém marca o passo à mão: a plataforma olha o estado real. A faixa some quando os quatro estão feitos.

## Cartão "Instalar no celular"

Só aparece em telas com menos de 1024 px de largura e só quando o navegador oferece instalar a plataforma como aplicativo.

Texto: **Instalar no celular**. Abre direto, sem navegador, e guarda a última leitura.

| Botão ou controle | O que faz |
| --- | --- |
| **Instalar** | Abre a pergunta de instalação do navegador. Ao aceitar aparece a mensagem **AgroMonitor instalado**, com o texto "Procure o ícone na tela inicial do celular." |

Depois de instalado, o cartão some. A mesma instalação está no menu da conta (veja [Navegação](01-navegacao.md)).

## Cartões de resumo

Cinco cartões lado a lado. Cada um tem um nome, um número grande e uma linha de explicação. Três deles têm um filete colorido à esquerda: verde é normal, amarelo é atenção e vermelho é crítico.

| Cartão | Número | Linha de baixo | Cor do filete |
| --- | --- | --- | --- |
| **Central** | **Em contato** ou **Sem contato** | "envia a cada 60 min" | Verde em contato, amarelo sem contato |
| **Sensores** | "170 de 171": quantos estão enviando, do total | "1 sem sinal" ou "todos enviando" | Amarelo se algum está sem sinal, senão verde |
| **Avisos** | Quantos avisos ainda não foram resolvidos | "2 sem ninguém", "todos com alguém" ou "nenhum aberto" | Vermelho se algum é crítico, amarelo se há algum, verde se não há |
| **Armazenado** | Toneladas guardadas em todos os silos | "80% do espaço" | Sem filete |
| **Cargas hoje** | Quantas cargas estão marcadas para hoje | "1 na estrada, 2 a sair" ou "nenhuma marcada" | Sem filete |

Os cartões só informam: não são botões.

Como cada número é calculado:

### Central

- A plataforma pega a leitura mais nova entre todos os sensores de todos os silos.
- Se essa leitura tem até 60 minutos, a central está **Em contato**. Se tem mais que isso, **Sem contato**.
- 60 minutos é o intervalo de envio da central.

### Sensores

- O total é a soma de todos os sensores de todos os cabos de todos os silos, inclusive os que estão acima do grão.
- Um sensor conta como **sem sinal** quando a última leitura dele tem mais de 180 minutos (3 horas, ou três envios perdidos).
- O número grande é o total menos os sem sinal.

### Avisos

- Conta os avisos que não estão resolvidos: os abertos, os vistos e os que alguém já assumiu.
- "Sem ninguém" são os que ainda estão abertos, sem ninguém ter marcado como visto nem assumido.
- Um aviso é um problema, não um sensor. Um silo com foco de calor gera um aviso, mesmo que vários sensores estejam quentes.
- Os avisos completos ficam em [Alertas](04-alertas.md).

### Armazenado

- Para cada silo, a quantidade sai do nível do grão: capacidade × nível ÷ altura do silo, arredondado para tonelada inteira. Exemplo: Silo A, 500 t de capacidade, 12 m de altura e grão a 11 m. 500 × 11 ÷ 12 = 458 t.
- Um silo no estado **Vazio** conta zero.
- O cartão soma todos os silos. A linha de baixo é essa soma dividida pela soma das capacidades.
- O nível muda quando alguém atualiza o silo ou registra entrada e saída. Veja [Estoque](05-estoque.md).

### Cargas hoje

- Conta as cargas com data de hoje que não foram canceladas.
- "Na estrada" são as que estão com a situação **Em viagem**.
- "A sair" são as cargas de hoje que ainda não foram entregues. Esse número inclui as que já estão na estrada.
- As cargas ficam em [Expedição](06-expedicao.md).

## Seus silos

O painel **Seus silos** é o pátio: um cartão por silo, em ordem de nome, para bater o olho. No cabeçalho, uma legenda curta lembra que cada quadradinho do desenho é um sensor e que a cor é a temperatura.

| Botão ou controle | O que faz |
| --- | --- |
| **Cadastrar e editar** | Abre Configurações, na aba Fazenda e silos, para criar um silo ou mudar as medidas. Veja [Configurações](11-configuracoes.md). |
| Cartão de um silo | O cartão inteiro é um botão. Abre a [Tela do silo](03-silo.md). |

O que cada cartão de silo mostra:

| Parte | O que é |
| --- | --- |
| Borda esquerda colorida | A situação do silo: verde é Normal, amarelo é Atenção, vermelho é Crítico. Cinza quando o silo está Vazio ou Sem medição. |
| Nome e grão | "Silo D" e "Café". O selo colorido é o desenho do grão. |
| Desenho do silo | Um corte pequeno do silo. Cada quadradinho é um sensor. |
| Temperatura grande | O ponto mais quente dentro do grão, com o ícone da situação. Se não há ponto válido, no lugar vem a palavra da situação: **Vazio**, **Sem medição** ou, em silo que ainda não mandou leitura, **Atenção**. |
| Tendência de 7 dias | Quanto o ponto mais quente mudou em 7 dias. Exemplo: "+6,4 °C em 7 d". Se mudou menos de 0,05 °C aparece "igual em 7 d". |
| Quantidade | "180 de 300 t": toneladas guardadas e capacidade. |
| Barra | Quanto do silo está cheio. |
| Linha de estado | Só aparece em dois casos: **Em expurgo** (com o ícone de proibido) ou **Aerando** (com o ícone de vento). |

Como ler o desenho pequeno:

- A parte cor de palha é o grão. A linha tracejada é o nível informado.
- Quadradinho colorido: sensor dentro do grão. Quanto mais escuro o laranja, mais quente. A escala vai de 18 °C (claro) a 35 °C (escuro).
- Quadradinho só com contorno tracejado: sensor acima do grão. Ele mede o ar e não gera aviso.
- Quadradinho cinza: sensor sem sinal.
- Quadradinho com contorno vermelho: o ponto crítico do silo.

Como a tendência de 7 dias é calculada: temperatura de agora do ponto mais quente menos a temperatura desse mesmo ponto 7 dias atrás. Subida forte em poucos dias é o sinal mais importante de foco de calor.

## O que fazer agora

Este painel mostra os avisos que precisam de alguém, do mais urgente para o menos. No cabeçalho vem a contagem, por exemplo "3 avisos".

Aparecem no máximo três avisos. A ordem é: primeiro os que ninguém viu, depois os vistos, depois os que já têm alguém cuidando. Dentro de cada grupo, os críticos vêm antes. Os outros ficam em [Alertas](04-alertas.md).

O primeiro aviso vem maior, com tudo:

- O título e o silo. Exemplo: "Foco de calor no Silo D".
- O selo do nível: **Atenção** ou **Crítico**.
- O detalhe. Exemplo: "32,1 °C no cabo Centro, a 3 m, +6,4 °C em 7 dias."
- Se o silo está em expurgo, o alerta **Em expurgo: NÃO ENTRAR no silo.**
- A lista numerada do que fazer, com todos os passos.
- Um gráfico do ponto do aviso nos últimos 14 dias, com as linhas dos limites de atenção e crítico. No computador largo ele fica ao lado. Só aparece quando o ponto tem leitura válida.

O segundo e o terceiro vêm resumidos: título, selo, detalhe e a linha **Faça:** com o primeiro passo.

Botões de cada aviso:

| Botão ou controle | O que faz |
| --- | --- |
| **Ver no silo** | Abre a [Tela do silo](03-silo.md) já com o ponto do aviso escolhido no mapa. |
| **Vou cuidar** | Aparece enquanto ninguém assumiu. Marca que você está cuidando. Aparece a mensagem "Você está cuidando do Silo D", e o diário do silo registra "Assumiu o aviso". |
| **Resolvido** | Aparece no lugar de **Vou cuidar** quando alguém já assumiu. Abre a janela **Marcar como resolvido** (descrita na [Tela do silo](03-silo.md)). |
| 3 pontinhos | Abre o menu de mais ações do silo. Veja a tabela abaixo. |

Itens do menu de 3 pontinhos de um aviso:

| Item | O que faz |
| --- | --- |
| **Marcar aviso como visto** | Só aparece em aviso ainda aberto. Marca que alguém já olhou, sem assumir. |
| **Atualizar estado e nível** | Abre a janela de atualizar o silo. |
| **Marcar aeração ligada** ou **Marcar aeração desligada** | Registra que o ventilador foi ligado ou desligado. Em silo em expurgo o item vira **Aeração bloqueada no expurgo** e fica apagado. |
| **Planejar carga deste silo** | Abre a Expedição com a janela de nova carga, já com o silo escolhido. |
| **Registrar entrada ou saída** | Abre o Estoque com a janela de novo movimento, já com o silo escolhido. |
| **Copiar aviso** | Copia um texto pronto com o silo, a situação e o que fazer, para colar numa conversa. |
| **Baixar leituras** | Baixa uma planilha com a leitura de cada sensor do silo. |

Cada item está explicado em detalhe na [Tela do silo](03-silo.md), que usa o mesmo menu.

Embaixo dos avisos:

- **Resolvidos há pouco**: os três últimos avisos resolvidos, com o título, o silo, a anotação de quem resolveu e há quanto tempo. Clicar numa linha abre o aviso em Alertas.
- Rodapé: "Mais 2 avisos esperando." quando há mais de três pendentes. Senão, "Quem é avisado e em que ordem está em Alertas."

| Botão ou controle | O que faz |
| --- | --- |
| Linha de **Resolvidos há pouco** | Abre a tela de Alertas com aquele aviso aberto. |
| **Todos os avisos** | Abre a tela de Alertas. |

Os passos do que fazer vêm das regras. Dois cuidados que as regras já trazem: em silo em expurgo a orientação é não ligar a aeração até o responsável liberar, e nunca entrar no silo.

## Hoje

O painel **Hoje** junta a agenda do calendário com as cargas da expedição. Ele mostra até seis linhas, nesta ordem:

1. O que ficou **atrasado**: marcado para um dia que já passou e ainda não foi feito.
2. O que é de **hoje**. Um expurgo em andamento conta como de hoje durante todo o período de carência.
3. Os três próximos compromissos dos dias seguintes.

Cada linha mostra:

| Parte | O que é |
| --- | --- |
| Quando | **Atrasado** (em vermelho), a hora ou **Hoje**, **Amanhã** ou o dia ("qui., 31/12"). Para carga, aparece "manhã" ou "tarde". |
| O quê | O título e o silo. Evento sem silo mostra "Fazenda toda". Para carga, o título é a quantidade e o comprador, por exemplo "32 t para Cooperativa". |
| Selo | O tipo: **Vistoria**, **Expurgo**, **Manutenção**, **Aeração**, **Amostragem** ou **Outro**. Para carga, o selo é a situação dela: **Planejada**, **Aguardando**, **Carregando** ou **Em viagem**. |

| Botão ou controle | O que faz |
| --- | --- |
| **Agenda** | Abre o [Calendário](08-calendario.md). |
| Linha de um evento | Abre o Calendário no dia do evento. |
| Linha de uma carga | Abre a [Expedição](06-expedicao.md) com a carga aberta. |

Cargas entregues e eventos já marcados como feitos não aparecem. Cargas canceladas também não.

## Estoque

O painel **Estoque** mostra quanto há de cada grão e quanto ainda cabe.

- Primeira linha: o total. Na fazenda de exemplo: "3.351 t de 4.200 t · 80 % cheio".
- Uma linha por grão, do que tem mais para o que tem menos: o selo do grão, o nome, uma barra e as toneladas.
- Na barra, o trilho cinza é a capacidade somada dos silos daquele grão, e a parte verde é o que está guardado. O trilho do grão com mais capacidade ocupa a largura toda. Os outros ficam proporcionais.
- Passar o mouse numa linha mostra em quais silos o grão está. Exemplo: "Milho: 600 de 800 t em Silo C".

As toneladas usam a mesma conta do cartão **Armazenado**.

| Botão ou controle | O que faz |
| --- | --- |
| **Ver estoque** | Abre a tela de [Estoque](05-estoque.md). |

## Ar de fora

O painel **Ar de fora** mostra o ar do lado de fora agora e nas últimas 24 horas. É com ele que se decide a aeração.

| Parte | O que é |
| --- | --- |
| **Temperatura** | A temperatura de agora, um gráfico pequeno das últimas 24 horas (um ponto por hora) e a faixa do período, por exemplo "18 a 29 °C". |
| **Umidade** | A umidade do ar de agora, o gráfico das últimas 24 horas e a faixa, por exemplo "48 a 82 %". |
| Linha de baixo | De onde vieram os números. |

De onde vêm os números:

| Linha de baixo | O que quer dizer |
| --- | --- |
| "previsão: Ribeirão Preto, São Paulo" | A fazenda tem o lugar definido em Configurações. Os números vêm de um serviço de previsão do tempo, hora a hora. |
| "buscando previsão…" | A previsão está sendo carregada. Enquanto isso valem os números de exemplo. |
| "sem rede: previsão de exemplo" | O lugar está definido, mas a previsão não respondeu. Valem os números de exemplo. |
| "previsão de exemplo" com o link **defina o lugar da fazenda** | A fazenda ainda não tem lugar. Valem os números de exemplo. |

| Botão ou controle | O que faz |
| --- | --- |
| **defina o lugar da fazenda** | Abre Configurações, na aba Fazenda e silos, onde se escolhe a cidade. |

A previsão fica guardada no navegador por 1 hora, para não buscar a cada abertura. A decisão de aerar, com a regra e a janela provável, está na aba Aeração da [Tela do silo](03-silo.md).

## Silos em detalhe

O último painel é a mesma frota em forma de tabela, para comparar e filtrar.

Filtros, numa barra só:

| Botão ou controle | O que faz |
| --- | --- |
| **Situação**: **Todos**, **Crítico**, **Atenção**, **Normal**, **Sem leitura** | Mostra só os silos daquela situação. Cada opção traz a contagem. Uma opção sem nenhum silo não aparece. **Sem leitura** junta os silos Vazios e os Sem medição. |
| **Grão** | Mostra só os silos de um grão. Começa em **Todos os grãos**. A lista traz os grãos que existem na fazenda. |
| **Ordenar por** | **Mais urgente** (padrão), **Mais quente**, **Mais cheio** ou **Nome**. |

Como cada ordem funciona:

| Ordem | Regra |
| --- | --- |
| **Mais urgente** | Crítico, depois Atenção, depois Sem medição, depois Normal, depois Vazio. |
| **Mais quente** | Pelo ponto mais quente do silo, do maior para o menor. Silo sem ponto válido vai para o fim. |
| **Mais cheio** | Pela parte ocupada (toneladas ÷ capacidade), da maior para a menor. |
| **Nome** | Ordem alfabética. |

Colunas da tabela:

| Coluna | O que mostra |
| --- | --- |
| **Silo** | O selo do grão, o nome do silo e o grão. |
| **Situação** | O selo **Normal**, **Atenção**, **Crítico**, **Vazio** ou **Sem medição**. |
| **Mais quente** | A temperatura do ponto mais quente dentro do grão. Sem ponto válido aparece "sem grão" (silo vazio) ou "sem leitura". |
| **7 dias** | Um gráfico pequeno do ponto mais quente nos últimos 7 dias (um ponto a cada 6 horas) e a mudança no período, por exemplo "+6,4 °C" ou "igual". A mudança fica em negrito quando chega a 2 °C ou mais, para cima ou para baixo. |
| **Quantidade** | Uma barra do quanto está cheio e "180 de 300 t". |
| **Estado** | "Armazenando", ou os selos **Em expurgo**, **Em manutenção**, **Enchendo ou esvaziando**, **Vazio**. O selo **Aerando** aparece junto quando a aeração está marcada como ligada. |
| Última coluna | Os 3 pontinhos e uma seta. |

Sobre o gráfico de 7 dias: todos usam a mesma escala, de 18 a 36 °C, para um silo parado parecer parado e um silo esquentando saltar aos olhos. A linha tracejada é o limite de Atenção do grão daquele silo.

| Botão ou controle | O que faz |
| --- | --- |
| Linha da tabela | A linha inteira abre a [Tela do silo](03-silo.md). |
| Nome do silo | Também abre a tela do silo. |
| 3 pontinhos | Abre o menu de mais ações do silo, sem sair do Início. |
| **Limpar filtros** | Aparece quando nenhum silo combina com os filtros. Volta para **Todos** e **Todos os grãos**. |

Itens do menu de 3 pontinhos de uma linha:

| Item | O que faz |
| --- | --- |
| **Atualizar estado e nível** | Abre a janela de atualizar o silo. |
| **Marcar aeração ligada** ou **Marcar aeração desligada** | Registra o ventilador ligado ou desligado. Em expurgo vira **Aeração bloqueada no expurgo**, apagado. |
| **Planejar carga deste silo** | Abre a Expedição com a nova carga já no silo. |
| **Registrar entrada ou saída** | Abre o Estoque com o novo movimento já no silo. |
| **Copiar aviso** | Copia o resumo do silo para colar numa conversa. |
| **Baixar leituras** | Baixa a planilha das leituras do silo. |

## Nota de rodapé

No fim da tela há uma linha fixa: "Dados de exemplo. Limites por grão em **Configurações**, a validar com um agrônomo."

| Botão ou controle | O que faz |
| --- | --- |
| **Configurações** | Abre Configurações, na aba Limites por grão. |

O recado vale para a tela toda: os limites de Atenção e Crítico são uma proposta, e precisam ser conferidos por um agrônomo antes de valer para decisão.

## Estados da tela

### Fazenda sem nenhum silo

Quando ainda não há silo cadastrado, os painéis não teriam o que mostrar. No lugar deles aparece:

- O título **Bem-vindo ao AgroMonitor** e a linha com o nome da fazenda e "quatro passos e a plataforma fica pronta para os seus silos".
- O painel **Primeiros passos**, com a contagem "1 de 4 feitos" e os quatro passos da tabela lá de cima. O próximo passo a fazer fica destacado.
- O cartão **Instalar no celular** (nas mesmas condições de sempre).
- O painel **Hoje**.

| Botão ou controle | O que faz |
| --- | --- |
| **Começar** | Aparece no próximo passo a fazer. Abre a tela daquele passo. |
| **Fazer** | Aparece nos outros passos que ainda faltam. Abre a tela daquele passo. |
| Selo **Feito** | Aparece no passo concluído, com um resumo: "1 silo cadastrado", "2 pessoas avisadas", "Ao vivo · Fazenda Santa Luzia" ou "3 grãos com limite". |

O rodapé do painel lembra que os sensores e a central são instalados pela equipe da AgroMonitor. O produtor só cadastra e confere.

### Outros estados

| Estado | O que aparece |
| --- | --- |
| Carregando | O esqueleto cinza, descrito em [Navegação](01-navegacao.md). |
| Erro na tela | O cartão **Algo deu errado nesta tela**, descrito em [Navegação](01-navegacao.md). |
| Nenhum aviso pendente | No painel **O que fazer agora**: **Nada para fazer agora**, com o texto "Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina." |
| Nada na agenda | No painel **Hoje**: **Nada marcado**, com o texto "Use a agenda para vistorias, expurgo e manutenção." |
| Filtros sem resultado | Em **Silos em detalhe**: **Nenhum silo com esses filtros**, com o texto "Troque a situação ou o grão para ver os silos de novo." e o botão **Limpar filtros**. |
| Silo sem leitura | O cartão do silo mostra os quadradinhos em cinza. Na frase do topo ele entra em "pede atenção", e em **O que fazer agora** aparece o aviso **Silo ainda sem leitura**. |
| Silo sem medição | O cartão mostra **Sem medição** no lugar da temperatura. Acontece quando nenhum sensor está dentro do grão no nível informado. |
| Silo vazio | O cartão mostra **Vazio**, zero toneladas e nenhum aviso de grão. |
| Sem conexão | A faixa amarela da moldura. A tela continua com a última leitura salva. |

## Quem pode fazer o quê

A tela é igual para todos os papéis: não esconde botão nenhum. O que muda, com o banco ligado, é o que o banco aceita gravar.

| Ação | Dono | Funcionário | Técnico |
| --- | --- | --- | --- |
| Ver tudo o que a tela mostra | Sim | Sim | Sim |
| **Vou cuidar**, **Resolvido**, marcar aviso como visto | Sim | Sim | Não é gravado |
| Atualizar estado e nível, marcar aeração | Sim | Sim | Não é gravado |
| Copiar aviso e baixar leituras | Sim | Sim | Sim |
| Esconder o lembrete dos primeiros passos (vale só no navegador de quem escondeu) | Sim | Sim | Sim |

O técnico só olha e cuida da central. Se ele tentar mudar algo aqui, a regra do banco recusa: a mudança não chega às outras pessoas e o selo de conexão da barra de cima mostra o erro. Com dados de exemplo (sem banco) não existe essa separação.

## No celular e no tablet

![O Início no celular](img/plataforma-celular-01-inicio.webp)

- Os cartões de resumo ficam em duas colunas. **Cargas hoje** ocupa a linha inteira embaixo. A partir de 768 px voltam a ficar os cinco lado a lado.
- O cartão **Instalar no celular** só existe aqui (abaixo de 1024 px).
- **Seus silos** fica em duas colunas no celular. O nome do grão some do cartão e fica só o selo do grão. O desenho do silo fica menor, e a tendência aparece mais curta: "+6,4 °C 7 d".
- A legenda do cabeçalho de **Seus silos** some abaixo de 768 px.
- **O que fazer agora**, **Hoje**, **Estoque** e **Ar de fora** ficam um embaixo do outro. No computador (1024 px ou mais), os três últimos formam uma coluna à direita.
- O gráfico de 14 dias do primeiro aviso fica embaixo do texto. Só vai para o lado a partir de 1280 px.
- Em **Resolvidos há pouco**, a anotação de quem resolveu some no celular.
- Em **Silos em detalhe**, a coluna **7 dias** some abaixo de 768 px e a coluna **Estado** some abaixo de 1024 px. A barra da coluna **Quantidade** some no celular e fica só o número. Os filtros **Grão** e **Ordenar por** dividem uma linha.
- No lembrete dos primeiros passos, o trecho "para a plataforma ficar completa" some no celular.

## Por dentro

Arquivos principais:

| Arquivo | O que tem |
| --- | --- |
| `src/pages/DashboardHome.tsx` | A tela: a frase do topo, os cartões, os filtros e a tabela. |
| `src/components/home/Fleet.tsx` | Os cartões de **Seus silos**. |
| `src/components/home/ActionList.tsx` | **O que fazer agora** e **Resolvidos há pouco**. |
| `src/components/home/Today.tsx` | O painel **Hoje**. |
| `src/components/home/Stock.tsx` | O painel **Estoque**. |
| `src/components/home/OutsideAir.tsx` | O painel **Ar de fora**. |
| `src/components/home/SiloRow.tsx` | Uma linha de **Silos em detalhe**. |
| `src/components/home/FirstSteps.tsx` | Os primeiros passos (painel e lembrete). |
| `src/components/home/InstallCard.tsx` | O cartão de instalar. |
| `src/components/silo/SiloDiagram.tsx` | O desenho pequeno do silo (`SiloMini`). |
| `src/components/silo/SiloMenu.tsx` | O menu de 3 pontinhos do silo. |
| `src/components/alerts/CareButton.tsx` | **Vou cuidar** e **Resolvido**. |

De onde vêm os dados:

| Dado | Origem |
| --- | --- |
| Silos avaliados | `useSiloItems` em `src/lib/siloStore.ts`. Junta a lista de silos, o estado e o nível de cada um e a avaliação das regras (`evaluateSilo`, em `src/lib/siloRules.ts`). |
| Leituras dos sensores | `pointReading` em `src/data/siloData.ts`. Com o banco ligado, usa o que `src/lib/backend/readings.ts` leu das tabelas de leituras. Sem banco, usa os dados de exemplo. |
| Frase do topo | `headline` em `src/lib/siloRules.ts`. |
| Avisos | `useAlerts` em `src/lib/alerts.ts`. |
| Cargas | `useLogistics` em `src/lib/logisticsStore.ts`. |
| Agenda | `useAgenda` em `src/lib/useAgenda.ts`, que junta `calendarStore` e as cargas. |
| Estoque por grão | `stockByGrain` em `src/lib/stockStore.ts`. |
| Previsão do tempo | `useWeather` em `src/lib/weather.ts` (serviço Open-Meteo, sem chave). |
| Primeiros passos | `useFirstSteps` em `src/lib/firstSteps.ts`. |
| Intervalo da central (60 min) | `gateway.intervalMin` em `src/data/equipment.ts`. |

O que a tela grava:

- **Vou cuidar**, **Resolvido** e **Marcar aviso como visto** gravam no documento `silos` (campo `care` de cada silo) e escrevem uma linha no diário (documento `journal`). **Resolvido** também grava no histórico de avisos (documento `past-alerts`).
- Marcar a aeração e atualizar estado e nível gravam no documento `silos` e no diário.
- Com o banco ligado, cada documento é uma linha da tabela `farm_state`. Sem banco, fica só no navegador. Veja [Banco de dados](15-banco-de-dados.md).
- O lembrete escondido fica só no navegador, na chave `agromonitor_first_steps_hidden`.
- Os filtros de **Silos em detalhe** não são guardados: voltam ao padrão quando a tela é aberta de novo.

[Voltar ao índice](Home.md)
