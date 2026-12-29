# Tela do silo

A tela do silo mostra um silo por dentro: a temperatura de cada sensor, o histórico, a hora boa de aerar e o diário do que aconteceu. É aqui que se confere um aviso e se registra o que foi feito.

## Como chegar

- No [Início](02-inicio.md): clique no cartão do silo em **Seus silos**, numa linha de **Silos em detalhe** ou no botão **Ver no silo** de um aviso.
- Na busca (Ctrl K): digite o nome do silo ou o grão.
- De dentro de outro silo: use a fila de silos no alto da tela.
- Endereço: `/dashboard/silos/:siloId`. Exemplo: `/dashboard/silos/silo-d`.

O endereço aceita três complementos, usados pelos links das outras telas:

| Complemento | O que faz | Valores |
| --- | --- | --- |
| `?ponto=` | Abre com um sensor já escolhido no mapa | O código do ponto. Nos dados de exemplo, `silo-d-c2-p2` é o cabo Centro, a 3 m, do Silo D |
| `?aba=` | Abre numa aba | `mapa`, `historico`, `aeracao`, `diario` |
| `?medida=` | Abre o mapa numa medida | `temp`, `moisture`, `co2` |

Sem complemento, a tela abre na aba **Mapa**, na medida **Temperatura**, com o ponto que mais pesa na situação do silo já escolhido.

No menu, o item **Início** continua marcado enquanto você está num silo.

![A tela do silo na aba Mapa](img/plataforma-computador-02-silo-mapa.webp)

## Ordem da tela

1. A fila de silos.
2. O cabeçalho: situação, o que fazer, botões e a faixa de números.
3. A barra de abas e de visualização.
4. O conteúdo da aba: **Mapa**, **Histórico**, **Aeração** ou **Diário**.
5. A nota de rodapé.

## Fila de silos

No alto fica uma fila com todos os silos da fazenda.

| Botão ou controle | O que faz |
| --- | --- |
| **Início** (com a seta) | Volta para o Início. |
| Botão de cada silo, com o nome e o grão | Abre aquele silo. O silo aberto fica verde. |

Trocar de silo recomeça a tela: volta para a aba **Mapa** e para o ponto principal do novo silo.

## Cabeçalho do silo

O cabeçalho é um cartão com um filete colorido à esquerda. A cor é a da situação: verde, amarelo ou vermelho. Fica cinza quando o silo está Vazio ou Sem medição.

Primeira linha:

| Parte | O que mostra |
| --- | --- |
| Selo do grão, nome e grão | "Silo D Café". |
| Selo da situação | **Normal**, **Atenção**, **Crítico**, **Vazio** ou **Sem medição**. |
| Selo do estado | Só aparece quando o silo não está apenas armazenando: **Em expurgo** (vermelho), **Em manutenção** (amarelo), **Enchendo ou esvaziando** ou **Vazio** (cinza). |
| Selo **Aerando** | Aparece quando a aeração está marcada como ligada. |
| "leitura há 12 min" | A idade da leitura mais nova entre os sensores deste silo. Num silo que nunca mandou leitura aparece "leitura desde a instalação". |

Depois vem o motivo da situação em uma frase, com o título em negrito, e a lista numerada do que fazer. Exemplo do Silo D na fazenda de exemplo:

**Foco de calor.** 32,1 °C no cabo Centro, a 3 m, +6,4 °C em 7 dias.

1. Avise o responsável técnico agora
2. Ligue a aeração se o ar de fora estiver mais frio que o grão
3. Não entre no silo

Quando o silo está em expurgo, aparece um alerta com borda vermelha: **Expurgo em andamento: NÃO ENTRAR no silo.**

### Como a situação é decidida

Os limites e as regras abaixo são uma proposta. Ainda serão validados por agrônomo antes de valer para decisão. A regra completa está em [Regras de aviso](17-regras-de-aviso.md).

Cada sensor é avaliado sozinho, nesta ordem:

| Caso | Regra | Resultado |
| --- | --- | --- |
| Acima do grão | O sensor está mais alto que o nível informado, ou o silo está no estado Vazio | Não conta. Mede o ar e não gera aviso. |
| Leitura impossível alta | Acima de 80 °C | Crítico. Temperatura alta nunca é descartada em silêncio. |
| Leitura impossível baixa | Abaixo de −10 °C | Atenção, como leitura estranha. Não avisa se o silo está em manutenção. |
| Sem sinal | A última leitura tem mais de 180 minutos (3 envios perdidos) | Atenção. Não avisa se o silo está em manutenção. |
| Foco de calor | Subiu 5 °C ou mais em 7 dias. Ou está 5 °C ou mais acima dos vizinhos e subiu 1 °C ou mais em 24 horas | Crítico. |
| Acima do limite crítico | Acima do limite Crítico do grão (35 °C no padrão) | Crítico. |
| Acima do limite de atenção | Acima do limite Atenção do grão (25 °C no padrão) | Atenção. |
| Esquentando | Subiu mais de 2 °C em 24 horas ou em 7 dias | Atenção. |
| Nenhum dos casos | | Normal. |

Detalhes:

- "Vizinhos" são os sensores logo acima e logo abaixo no mesmo cabo, e os da mesma altura nos cabos ao lado. Só entram os que estão dentro do grão e com sinal. A comparação usa a mediana deles.
- Enquanto o silo está **Enchendo ou esvaziando**, as regras de subida (foco de calor e esquentando) ficam desligadas, porque o grão em movimento muda de temperatura sem ser problema.
- Os limites de Atenção e Crítico são por grão e mudam em [Configurações](11-configuracoes.md), na aba Limites por grão.

A situação do silo é a do pior sensor:

| Situação | Quando |
| --- | --- |
| **Vazio** | O estado do silo é Vazio. Os avisos do grão ficam desligados. |
| **Crítico** | Algum sensor está em Crítico. |
| **Atenção** | Nenhum Crítico, e algum sensor está em Atenção (inclusive sensor sem sinal). |
| **Normal** | Nenhum sensor com problema e pelo menos um sensor válido dentro do grão. |
| **Sem medição** | Nenhum sensor com problema, mas também nenhum sensor válido dentro do grão. O sistema não consegue avisar. |

**Normal** quer dizer que nenhum cabo acusou problema. Não quer dizer que o silo está seguro: um foco longe dos cabos pode não aparecer.

### Títulos e passos que o cabeçalho pode mostrar

| Título | Quando | O que fazer (passos da tela) |
| --- | --- | --- |
| **Foco de calor** | O pior ponto caiu na regra de foco | Crítico: "Avise o responsável técnico agora", "Ligue a aeração se o ar de fora estiver mais frio que o grão", "Não entre no silo". |
| **Temperatura alta** | O pior ponto passou de um limite | Atenção: "Acompanhe este ponto nas próximas 24 h", "Ligue a aeração se o ar de fora estiver mais frio que o grão". Crítico: os três passos do foco de calor. |
| **Grão esquentando** | O pior ponto subiu mais de 2 °C | Os mesmos passos de Atenção. |
| Qualquer um dos três, com o silo **em expurgo** | | "Avise o responsável pelo expurgo agora", "Não ligue a aeração até ele liberar", "Não entre no silo". |
| **Um sensor parou de enviar** ou **3 sensores pararam de enviar** | O pior ponto é um sensor sem sinal | "Chame o suporte: os outros sensores estão enviando" (ou "Veja se a central está ligada", se nenhum sensor envia) e "Enquanto isso, este ponto não gera aviso de temperatura". |
| **Sensor ainda sem leitura** | Um sensor nunca mandou leitura, e outros já mandam | "Chame o suporte: os outros sensores estão enviando". |
| **Silo ainda sem leitura** | Nenhum sensor do silo mandou leitura até hoje | "Veja se a central está ligada", "Confira a chave do silo em Configurações, na aba Conexão". |
| **Leitura estranha em um ponto** | Um sensor marcou um valor impossível | "Confira o grão nesse ponto por outro meio", "Chame o suporte". |
| **Sem medição do grão** | Nenhum sensor dentro do grão no nível informado | "Confira o nível informado", "Vistorie o grão por fora, sem entrar no silo". |
| **Nenhum aviso nos cabos** | Situação Normal | Sem passos. O texto lembra: "Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina." |
| **Silo vazio** | Estado Vazio | Sem passos. "Os avisos do grão estão desligados." |

Durante o expurgo a orientação é sempre a mesma: não ligar a aeração e não entrar no silo. O ar espalha o gás e estraga o tratamento.

### Botões do cabeçalho

| Botão ou controle | O que faz |
| --- | --- |
| **Atualizar silo** | Abre a janela de atualizar estado, nível e aeração. Veja "Janela Atualizar silo". |
| **Vou cuidar** | Aparece quando o silo tem um aviso que ninguém assumiu. Marca que você está cuidando. |
| **Resolvido** | Aparece no lugar de **Vou cuidar** depois que alguém assumiu. Abre a janela **Marcar como resolvido**. |
| 3 pontinhos | Abre o menu de mais ações do silo. |

Sem aviso no silo, só aparecem **Atualizar silo** e os 3 pontinhos. Se o silo tem mais de um aviso (por exemplo, temperatura alta e um sensor sem sinal), os botões valem para o primeiro deles na ordem de urgência. Os outros são tratados em [Alertas](04-alertas.md).

O que **Vou cuidar** faz:

- O aviso passa de "aberto" para "em tratamento".
- Aparece a mensagem "Você está cuidando do Silo D", com o texto "Quem mais receber o aviso vai ver o seu nome."
- O diário do silo ganha a linha "Assumiu o aviso".
- No sininho e na tela de Alertas, o aviso passa a mostrar que tem alguém cuidando.

### Menu de 3 pontinhos

O menu tem o nome do silo no alto. É o mesmo menu que aparece nos avisos e nas linhas do Início.

| Item | Quando aparece | O que faz |
| --- | --- | --- |
| **Marcar aviso como visto** | O aviso do silo ainda está aberto | Marca que alguém já olhou, sem assumir. Mensagem: "Aviso visto no Silo D", com o texto "Os outros contatos veem que alguém já olhou." Diário: "Viu o aviso". |
| **Reabrir aviso** | O aviso foi marcado como resolvido, mas o sensor ainda acusa o problema | Volta o aviso para aberto. Mensagem: "Aviso reaberto no Silo D". Diário: "Aviso reaberto". |
| **Atualizar estado e nível** | Sempre | Abre a mesma janela do botão **Atualizar silo**. |
| **Marcar aeração ligada** | A aeração está desligada | Registra que o ventilador foi ligado. Diário: "Aeração ligada". |
| **Marcar aeração desligada** | A aeração está ligada | Registra que o ventilador foi desligado. Diário: "Aeração desligada". |
| **Aeração bloqueada no expurgo** | O silo está em expurgo | Item apagado, sem ação. Não se liga a aeração durante o expurgo. |
| **Planejar carga deste silo** | Sempre | Abre a [Expedição](06-expedicao.md) com a janela de nova carga e este silo já escolhido. |
| **Registrar entrada ou saída** | Sempre | Abre o [Estoque](05-estoque.md) com a janela de novo movimento e este silo já escolhido. |
| **Copiar aviso** | Sempre | Copia um texto pronto para colar numa conversa. |
| **Baixar leituras** | Sempre | Baixa uma planilha com as leituras de agora. |

**Copiar aviso** copia o nome do silo, o grão, a situação, o motivo e a lista do que fazer. Exemplo:

```
Silo D, Café [Crítico]
Foco de calor. 32,1 °C no cabo Centro, a 3 m, +6,4 °C em 7 dias.
O que fazer:
1. Avise o responsável técnico agora
2. Ligue a aeração se o ar de fora estiver mais frio que o grão
3. Não entre no silo
(dados de exemplo)
```

Ao copiar aparece **Aviso copiado**, com o texto "Cole na conversa de quem vai cuidar." Se o navegador não permitir, aparece "O navegador não deixou copiar."

**Baixar leituras** baixa o arquivo `silo-d-leituras-exemplo.csv` (o começo do nome é o código do silo). Ele abre direto no Excel em português e tem uma linha por sensor, com estas colunas:

| Coluna | O que traz |
| --- | --- |
| Cabo | O nome do cabo (Oeste, Centro, Leste...). |
| Altura (m) | A altura do sensor desde a base. |
| Agora (°C) | A temperatura de agora. |
| Há 24 h (°C) | A temperatura de 24 horas atrás. |
| Há 7 dias (°C) | A temperatura de 7 dias atrás. |
| Umidade (%) | A umidade do grão, quando o sensor mede. |
| CO₂ (ppm) | O CO₂ no grão, quando o sensor mede. |
| Situação | "Normal", "Atenção", "Crítico", "acima do grão" ou "sem sinal". |

Sensores acima do grão e sem sinal saem com as colunas de medida vazias.

### Faixa de números

Embaixo do cabeçalho, depois de um traço verde, vêm quatro números:

| Número | Como é calculado |
| --- | --- |
| **Mais quente** | A maior temperatura entre os sensores válidos dentro do grão. Sem sensor válido aparece um traço. |
| **Média do grão** | A média das temperaturas dos sensores válidos dentro do grão. Sem sensor válido aparece um traço. |
| **Quantidade** | "180 de 300 t". Toneladas = capacidade × nível ÷ altura do silo, arredondado. Zero quando o estado é Vazio. |
| **Nível do grão** | "6,0 de 10 m". É o nível informado por quem atualizou o silo. Aparece um traço quando o estado é Vazio. |

"Sensor válido" é o que está dentro do grão, com sinal e com leitura possível.

## Barra de abas e de visualização

Uma barra só reúne as abas e as trocas de visualização.

| Botão ou controle | Quando aparece | O que faz |
| --- | --- | --- |
| **Ver**: **Mapa**, **Histórico**, **Aeração**, **Diário** | Sempre | Troca a aba. |
| **Medida**: **Temperatura**, **Umidade**, **CO₂** | Na aba Mapa | Troca o que o mapa colore e o que o painel do ponto destaca. |
| **Período**: **24 h**, **7 dias**, **30 dias**, **90 dias** | Na aba Histórico | Troca o período dos gráficos. Começa em **7 dias**. |
| **Ver como**: **Diagrama** ou **Tabela** | Na aba Mapa | Troca o desenho do silo por uma tabela de números. |
| **Ver como**: **Gráficos** ou **Tabela** | Na aba Histórico | Troca os gráficos por uma tabela de leituras. |

A escolha de **Tabela** vale para as duas abas: se você deixou em Tabela no Mapa, o Histórico também abre em Tabela.

## Aba Mapa

A aba Mapa tem o painel do mapa à esquerda e, à direita, o painel do ponto escolhido e o painel **Ar agora**.

### As três medidas

| Medida | Título do painel | Unidade | Escala de cor | Limites mostrados |
| --- | --- | --- | --- | --- |
| **Temperatura** | **Temperatura do grão (°C)** | °C | Laranja. De 18 °C (claro) a 35 °C (escuro) | Atenção e Crítico do grão do silo (25° e 35° no padrão) |
| **Umidade** | **Umidade do grão (%)** | % | Azul. De 11 % (claro) a 16 % (escuro) | "seguro até 12 %" e "crítico 14 %" (para o café) |
| **CO₂** | **CO₂ no grão (ppm)** | ppm | Roxo. De 400 ppm (claro) a 3.000 ppm (escuro) | "atenção 1.500 ppm" e "crítico 3.000 ppm" |

Em todas, quanto mais escuro, maior o valor.

Limites da umidade do grão e do CO₂:

- Umidade: acima da umidade segura do grão é Atenção. Dois pontos percentuais acima é Crítico. A umidade segura de referência é 14 % para soja, milho e feijão, 13 % para trigo e arroz e 12 % para café.
- Umidade fora da faixa de 5 % a 30 % é tratada como leitura estranha do sensor, não como grão molhado.
- CO₂: a partir de 1.500 ppm é Atenção e a partir de 3.000 ppm é Crítico. Esses dois números mudam em Configurações.
- Por enquanto, umidade e CO₂ são só para olhar. Eles não mudam a situação do silo e não geram aviso. Só a temperatura gera aviso.
- Como os de temperatura, esses limites são uma proposta a validar com agrônomo.

### O mapa de calor (Diagrama)

O desenho é um corte do silo, como num desenho técnico.

| Elemento do desenho | O que é |
| --- | --- |
| Corpo e teto | O silo visto de lado. |
| Área cor de palha | O grão, até o nível informado. |
| Linha tracejada com "6,0 m" à direita | O nível do grão. |
| Linhas verticais finas | Os cabos, pendurados do teto. |
| Nomes embaixo | O nome de cada cabo. Com 3 cabos: Oeste, Centro, Leste. Com 5: Oeste, Norte, Centro, Sul, Leste. Com 1: Centro. |
| Régua à esquerda | A altura de cada sensor, em metros. Os sensores ficam a cada 2 m, a partir de 1 m da base. |
| Cada quadrado | Um sensor. O número dentro é a leitura na medida escolhida. A cor segue a escala da medida. |
| Triângulo amarelo no canto do quadrado | Sensor em Atenção. |
| Octógono vermelho no canto do quadrado | Sensor em Crítico. |
| Anel vermelho pulsando | Marca o ponto crítico que mais pesa na situação do silo. |
| Quadrado cinza com "?" | Sensor sem sinal. Na medida Umidade, também marca leitura estranha do sensor. |
| Quadrado tracejado com um traço | Sensor acima do grão. Não gera aviso. |
| Quadrado cinza com um traço | O sensor não tem valor para a medida escolhida. |
| Quadrado com borda grossa | O ponto escolhido. |
| Faixa amarela e preta no alto do corpo | O silo está em expurgo. |
| Ventilador no pé, à direita | A aeração. Fica verde e gira quando a aeração está marcada como ligada. |

No cabeçalho do painel aparece o selo **Aeração ligada** quando a aeração está marcada como ligada.

| Botão ou controle | O que faz |
| --- | --- |
| Clicar num quadrado | Escolhe aquele sensor. O painel do ponto, à direita, passa a mostrar os dados dele. |
| Passar o mouse num quadrado | Mostra a descrição. Exemplos: "Cabo Centro, 3 m: 32,1 graus, Crítico", "Cabo Oeste, 3 m: sem sinal há 26 h", "Cabo Leste, 9 m: acima do grão, fora dos avisos". |
| Teclado | Tab passa de quadrado em quadrado. Enter ou espaço escolhe. |

Ao lado do desenho (ou embaixo, em tela estreita) ficam três blocos:

**Mais quentes** (o nome muda para **Mais úmidos** ou **Mais CO₂** conforme a medida). É a lista dos pontos com os maiores valores, do maior para o menor. Mostra de 5 a 8 pontos, conforme o tamanho do silo. Cada linha tem a cor do ponto, o cabo e a altura, a marca de Atenção ou Crítico e o valor. Só entram sensores válidos.

| Botão ou controle | O que faz |
| --- | --- |
| Linha da lista | Escolhe aquele ponto no mapa. |

**Cabos vistos de cima**. Um círculo que representa o silo visto do alto, com uma bolinha para cada cabo na posição em que ele está. A letra é a inicial do cabo. A bolinha fica vermelha se o cabo tem algum ponto em Crítico na medida escolhida, amarela se tem algum em Atenção e escura se não tem nenhum. Um anel marca o cabo do ponto escolhido.

| Botão ou controle | O que faz |
| --- | --- |
| Bolinha de um cabo | Escolhe o ponto de maior valor daquele cabo. |

**Legenda**. A barra da escala de cor com os extremos ("até 18,0°" e "35,0° ou mais"), o significado das marcas (**Atenção**, **Crítico**, "? sem sinal", "– acima do grão") e a linha dos limites ("atenção 25° · crítico 35°").

![A tela do silo no celular, na aba Mapa](img/plataforma-celular-02-silo-mapa.webp)

### O mapa em tabela

Com **Ver como** em **Tabela**, o desenho vira uma tabela.

![O mapa do silo em forma de tabela](img/extra-silo-tabela.webp)

- Cada coluna é um cabo. Cada linha é uma altura, da mais alta para a mais baixa.
- Cada célula traz a marca de Atenção ou Crítico (quando há), um quadradinho na cor da escala e o valor com a unidade.
- Sensor acima do grão aparece com um traço. Sensor sem sinal aparece como "sem sinal". Umidade fora da faixa aparece como "leitura estranha".
- Embaixo da tabela vem a linha dos limites da medida.

A tabela não escolhe ponto: para trocar o ponto do painel ao lado, volte ao **Diagrama**.

### Painel do ponto escolhido

O painel à direita tem como título o cabo e a altura, por exemplo **Cabo Centro, 3 m**, e o selo do nível do ponto na medida escolhida.

Ao abrir a tela, o ponto escolhido é, nesta ordem: o do link (quando a tela veio de um aviso), o ponto que mais pesa na situação do silo, o ponto mais quente ou o primeiro sensor.

| Parte | O que mostra |
| --- | --- |
| Número grande | O valor de agora na medida escolhida, com a unidade. |
| Linha de baixo | A medida e a idade da leitura, por exemplo "Temperatura · há 12 min". |
| **Em 24 horas** | Quanto o valor mudou em 24 horas: valor de agora menos o de 24 horas atrás. Exemplo: "+0,9 °C". |
| **Em 7 dias** | Quanto mudou em 7 dias, pela mesma conta. |
| Frase de leitura (só Umidade e CO₂) | Uma frase que explica o valor. Exemplos: "Dentro do seguro para café (até 12 %).", "Acima de 1.500 ppm: o grão está respirando mais. Confira o ponto nas próximas 24 h." |
| As outras duas medidas | Em tamanho menor, o valor de agora das duas medidas que não estão escolhidas. |
| Gráfico | O ponto nos últimos 14 dias (uma amostra a cada 12 horas), na medida escolhida, com as linhas tracejadas dos limites. Passar o mouse mostra o dia, a hora e o valor. |

Casos especiais:

| Caso | O que o painel mostra |
| --- | --- |
| Ponto acima do grão | Só a frase "Este ponto está acima do grão. Ele mede o ar e não gera aviso." |
| Ponto sem sinal | O último valor conhecido em cinza e "última leitura há 26 h". As mudanças de 24 horas e 7 dias somem. |
| Ponto que nunca mandou leitura | Um traço no lugar do valor e "última leitura desde a instalação". |
| Umidade com leitura estranha | "?" no lugar do valor e "leitura estranha: sensor de umidade a conferir". |
| Sem valor na medida | No lugar do gráfico aparece, por exemplo, "Sem umidade neste ponto." |

### Ar agora

O painel **Ar agora** mostra o ar medido pela central neste silo, com o valor de agora e um gráfico pequeno das últimas 48 horas (uma amostra a cada 2 horas).

| Quadro | O que é |
| --- | --- |
| **CO₂ no topo** | O CO₂ no ar do topo do silo, em ppm. |
| **Ar dentro** | A temperatura do ar dentro do silo, acima do grão, em °C. |
| **Umidade dentro** | A umidade do ar dentro do silo, em %. |
| **Ar fora** | A temperatura do ar do lado de fora, em °C. |

Este painel só informa. A escala completa de cada um está na aba Histórico.

## Aba Histórico

A aba Histórico mostra como o silo se comportou no período escolhido.

![A aba Histórico, com os gráficos do período](img/plataforma-computador-03-silo-historico.webp)

### Períodos

| Período | Um ponto no gráfico a cada | Pontos no total |
| --- | --- | --- |
| **24 h** | 1 hora | 25 |
| **7 dias** (padrão) | 3 horas | 57 |
| **30 dias** | 12 horas | 61 |
| **90 dias** | 24 horas | 91 |

No período de 24 horas o eixo mostra a hora. Nos outros mostra o dia e o mês.

### Gráficos

São cinco gráficos. O de temperatura do grão ocupa a largura toda, porque é o que mais importa. Os outros quatro ficam dois a dois.

| Gráfico | Linhas | Linhas de limite | Observação na tela |
| --- | --- | --- | --- |
| **Temperatura do grão (°C)** | **Ponto mais quente** (laranja) e **Média** (azul) | "atenção 25°" e "crítico 35°" (os limites do grão do silo) | |
| **Umidade do grão (%)** | **Mais úmido** (roxo) e **Média** (azul) | "seguro até 12 %" e "crítico 14 %" (para o café) | "Acima de 12 % o café pode mofar. Ainda não gera aviso: confira por amostra." |
| **CO₂ (ppm)** | **No grão (máximo)** (roxo) e **No topo do silo** (azul) | "atenção 1.500 ppm" | "Acima de 1.500 ppm no grão é respiração forte: começo de deterioração. Ainda não gera aviso." |
| **Temperatura do ar (°C)** | **Dentro** (azul) e **Fora** (laranja) | | |
| **Umidade do ar (%)** | **Dentro** (azul) e **Fora** (laranja) | | A linha **Fora** só aparece quando há esse dado. A central não mede a umidade de fora. |

Como cada ponto do gráfico é calculado:

- Grão: entram só os sensores dentro do grão, no nível informado hoje. O ponto mais quente é a maior temperatura entre eles naquele momento. A média é a média deles.
- Umidade do grão: média e máximo dos sensores, deixando de fora as leituras estranhas (fora de 5 % a 30 %).
- CO₂ no grão: o maior valor entre os sensores naquele momento.
- Ar: a média das medidas de cada intervalo, para os períodos longos não mostrarem só uma hora do dia.
- Uma linha de limite só aparece quando cabe na escala do gráfico.

Outros elementos:

| Elemento | O que é |
| --- | --- |
| Faixa verde clara no fundo | Os períodos em que a aeração esteve marcada como ligada. Quando há alguma, a legenda "aeração ligada" aparece embaixo do gráfico. |
| Caixa ao passar o mouse | O dia, a hora e o valor de cada linha naquele ponto. |
| "Sem medição neste período." | Aparece no lugar do gráfico quando não há nenhum dado no período. |

A faixa de aeração vem do diário: cada "Aeração ligada" abre uma faixa, que vai até a "Aeração desligada" seguinte. Se a aeração ainda está ligada, a faixa vai até agora.

Com o banco ligado, a plataforma carrega 30 dias de histórico dos sensores e do ar. Por isso, no período de **90 dias**, o trecho mais antigo que 30 dias pode vir sem medição.

Num silo no estado Vazio, os gráficos do grão ficam sem medição. Os do ar continuam.

### Histórico em tabela

Com **Ver como** em **Tabela**, aparece o painel **Leituras do período**, com a contagem de linhas e o período no cabeçalho ("57 linhas · 7 dias").

| Coluna | O que traz |
| --- | --- |
| Quando | Dia, mês, hora e minuto. |
| Máx. °C | O ponto mais quente do grão naquele momento. |
| Média °C | A média do grão. |
| Umid. grão % | A média da umidade do grão. |
| CO₂ grão ppm | O maior CO₂ no grão. |
| CO₂ topo ppm | O CO₂ no topo do silo. |
| Ar dentro °C | A temperatura do ar dentro. |
| Ar fora °C | A temperatura do ar fora. |
| Umid. dentro % | A umidade do ar dentro. |
| Umid. fora % | A umidade do ar fora, quando existe. |

A linha mais nova vem primeiro. Onde não há medida aparece um traço. A tabela rola por dentro do painel e o cabeçalho fica preso no alto.

## Aba Aeração

A aba Aeração compara o ar de fora com o grão e diz se é hora de ligar o ventilador, com o motivo.

![A aba Aeração](img/plataforma-computador-04-silo-aeracao.webp)

A regra usada é uma proposta, a validar com agrônomo: é bom aerar quando o ar de fora está pelo menos 3 °C mais frio que a média do grão e com umidade de até 75 %.

A plataforma não liga nem desliga o ventilador. Ela indica a hora e registra o que você marcar.

### Painel "Aerar agora?"

| Botão ou controle | O que faz |
| --- | --- |
| **Marcar ligada** | Registra que você ligou o ventilador. |
| **Marcar desligada** | Aparece no lugar do botão acima quando a aeração está ligada. Registra que você desligou. |
| Selo **Ligada** | Aparece ao lado do botão enquanto a aeração está marcada como ligada. |

O botão não aparece quando o silo está em expurgo nem quando está vazio.

O que acontece ao marcar:

- O silo passa a mostrar o selo **Aerando** no cabeçalho, no Início e nas listas.
- O ventilador do desenho do mapa fica verde e gira.
- O diário ganha a linha "Aeração ligada" ou "Aeração desligada", com a hora e quem marcou.
- O registro da aeração, ao lado, e a faixa verde dos gráficos do Histórico passam a contar o período.
- Se o silo for colocado em expurgo, a aeração é desmarcada sozinha.

### Como a tela decide

A resposta sai de três números: a média do grão, a temperatura do ar de fora e a umidade do ar de fora.

| Resposta | Quando | Explicação na tela |
| --- | --- | --- |
| **Não ligue a aeração** | O silo está em expurgo | "O silo está em expurgo: o ar espalha o gás e estraga o tratamento." |
| **Silo vazio** | O estado é Vazio | "Não há grão para resfriar." |
| **Sem medição do grão** | Não há sensor válido dentro do grão | "Nenhum sensor dentro do grão: confira o nível informado." |
| **Bom momento para aerar** | O ar está 3 °C ou mais abaixo do grão e a umidade é de até 75 % | "O ar está 5,2 °C mais frio que o grão e seco o bastante", com os três números. |
| **Espere o ar esfriar** | O ar não está 3 °C abaixo do grão | "O ar precisa estar 3 °C mais frio que o grão e está só 1,4 °C", com os três números. |
| **Espere o ar secar** | O ar está frio o bastante, mas a umidade passa de 75 % | "Umidade acima de 75 % molha o grão", com os três números. |

Se a aeração já está marcada como ligada, três títulos mudam: **Bom momento: continue aerando**, **Ar quente: considere desligar** e **Ar úmido: considere desligar**.

A cor do ícone acompanha: verde para ligar, amarelo para esperar, vermelho para o bloqueio do expurgo.

### A janela provável

Quando a resposta é esperar, a tela procura a próxima hora boa:

- Ela olha as próximas 24 horas, de hora em hora.
- Uma hora é boa quando a regra vale nela: ar 3 °C ou mais abaixo da média do grão e umidade de até 75 %.
- Horas boas seguidas formam uma janela.
- A tela mostra a primeira janela: **Provável janela: 22:00 às 06:00**. Se ela começa daqui a mais de 12 horas, vem com "de amanhã".
- Se não há janela, aparece "Nenhuma janela boa nas próximas 24 h." e o motivo: "O ar esfria de noite, mas a umidade passa de 75 %." ou "O ar não fica frio o bastante em nenhuma hora."

### Os três números

| Cartão | O que mostra | Linha de baixo |
| --- | --- | --- |
| **Ar de fora** | A temperatura do ar de fora agora | A umidade do ar de fora |
| **Grão (média)** | A média dos sensores válidos dentro do grão | "mais quente 32,1 °C" ou "sem medição" |
| **Diferença** | Média do grão menos ar de fora | "precisa de 3 °C". O filete fica verde quando a diferença chega a 3 °C e amarelo quando não chega. |

### O gráfico das próximas 24 horas

| Elemento | O que é |
| --- | --- |
| Linha azul | A temperatura do ar de fora, hora a hora. |
| Faixas verdes | As horas boas para aerar. |
| Linha tracejada "grão 26,4°" | A média do grão. |
| Linha pontilhada "ar bom abaixo daqui" | A média do grão menos 3 °C. |

De onde vem o ar de fora:

- Se a fazenda tem o lugar definido em Configurações, vem de um serviço de previsão do tempo. O título do gráfico mostra "previsão:" e o nome do lugar.
- Se não tem, ou se a previsão não respondeu, a tela usa uma estimativa de exemplo e avisa no título: "estimativa pelo padrão dos últimos dias · previsão de exemplo".

### Registro da aeração

O painel **Registro da aeração** lista as vezes em que a aeração foi marcada.

- No cabeçalho: o total de horas nos últimos 30 dias, por exemplo "14 h em 30 dias".
- Cada linha: o começo e o fim ("28/12 22:00 → 29/12 06:00"), a nota "registrado no diário" e a duração em horas.
- Aparecem as 8 vezes mais recentes.
- Uma aeração ainda ligada aparece com o fim na hora em que a tela foi aberta.
- No rodapé, a regra: "Regra de exemplo: ar 3 °C mais frio que o grão e umidade até 75 %. A validar com um agrônomo."

O registro é montado a partir do diário: cada "Aeração ligada" até a "Aeração desligada" seguinte vira uma linha.

## Aba Diário

A aba Diário mostra tudo o que aconteceu no silo, em ordem, e deixa anotar.

![A aba Diário do silo](img/extra-silo-diario.webp)

| Botão ou controle | O que faz |
| --- | --- |
| Campo de texto | Recebe a anotação. O texto de exemplo sugere: cheiro, crosta, inseto, visita do agrônomo. |
| **Anotar** | Grava a nota no diário do silo. Fica apagado enquanto o campo está vazio. Enter no campo faz o mesmo. |
| Números de página e setas | Aparecem quando há mais de 20 registros. Trocam a página. Ao lado vem "1–20 de 57 registros". |

Ao anotar, aparece a mensagem **Nota registrada** com o texto da nota, e o campo é limpo.

| Campo | O que é | Regras |
| --- | --- | --- |
| Nova nota | Texto livre sobre o silo | Obrigatório para o botão funcionar. Espaços no começo e no fim são tirados. Nota só com espaços não é gravada. |

Como a lista é mostrada:

- Os registros são agrupados por dia: **Hoje**, **Ontem** ou a data por extenso ("segunda-feira, 28 de dezembro").
- Dentro do dia, do mais novo para o mais antigo.
- Cada linha tem a hora, o texto, quem fez e um selo com o tipo.
- "Quem fez" é o e-mail da conta que estava usando a plataforma. O que o motorista marca pela página dele aparece em nome do motorista. Nos dados de exemplo há também registros em nome de "Sistema" e de pessoas da fazenda de exemplo.

Tipos de registro:

| Selo | O que registra | De onde vem |
| --- | --- | --- |
| **Estado** | Mudança de estado, silo criado ou dados do silo atualizados | Janela Atualizar silo e Configurações |
| **Nível** | "Nível ajustado para 6 m (180 t)" | Janela Atualizar silo |
| **Aeração** | "Aeração ligada" e "Aeração desligada" | Botões de marcar aeração |
| **Aviso** | "Viu o aviso", "Assumiu o aviso", "Aviso resolvido: ..." e "Aviso reaberto" | Botões dos avisos |
| **Carga** | Carga planejada, mudança de situação, entrega, cancelamento e o que o motorista marcou | [Expedição](06-expedicao.md) e [Área do motorista](07-area-do-motorista.md) |
| **Estoque** | Entradas e saídas | [Estoque](05-estoque.md) |
| **Agenda** | Evento agendado, cancelado, feito ou reaberto, quando ligado ao silo | [Calendário](08-calendario.md) |
| **Equipamento** | Ocorrências de sensores e manutenção | [Equipamentos](10-equipamentos.md) |
| **Nota** | Anotações escritas à mão | Esta aba |

O diário não deixa editar nem apagar um registro. Ele guarda os 500 registros mais recentes da fazenda toda.

## Janela Atualizar silo

Abre pelo botão **Atualizar silo** do cabeçalho ou pelo item **Atualizar estado e nível** do menu de 3 pontinhos (aqui, no Início e nos avisos).

![A janela de atualizar o estado e o nível do silo](img/extra-silo-atualizar.webp)

O título é **Atualizar Silo D** e a explicação é "O estado e o nível mudam o que gera aviso."

À esquerda fica o desenho do silo, que muda na hora conforme você mexe: o nível sobe e desce, os sensores acima do grão ficam tracejados, o ventilador gira. No canto vem a quantidade que o nível representa: "180 de 300 t".

| Campo | O que é | Regras |
| --- | --- | --- |
| Estado do silo | Uma de cinco opções: **Armazenando**, **Enchendo ou esvaziando**, **Vazio**, **Em expurgo**, **Em manutenção** | Sempre há uma escolhida. |
| **Nível do grão** | A altura do grão, em metros, numa barra de arrastar | De 0,5 m até a altura do silo, de 0,5 em 0,5 m. Fica travado e mostra um traço quando o estado é **Vazio**. |
| **Aeração ligada** | Chave de liga e desliga | Em **Em expurgo** a chave fica travada e desligada, e o nome vira **Aeração bloqueada no expurgo**. |

A janela não tem mensagem de erro: os controles já só aceitam valores válidos.

No rodapé, antes de salvar, a janela mostra o selo da situação e o título do aviso que o silo teria com as escolhas feitas. Assim dá para ver o efeito antes de gravar.

| Botão ou controle | O que faz |
| --- | --- |
| **Salvar silo** | Grava e fecha. |
| **Cancelar** | Fecha sem gravar. |
| X da janela ou clicar fora | Fecha sem gravar. |

O que acontece ao salvar:

- Aparece a mensagem "Silo D atualizado", com o estado e as toneladas.
- O diário ganha uma linha para cada coisa que mudou: "Estado: em expurgo", "Nível ajustado para 6 m (180 t)", "Aeração ligada" ou "Aeração desligada".
- A situação do silo é recalculada em todas as telas: Início, Alertas, sininho e busca.
- A quantidade em toneladas muda junto com o nível, no Início, no Estoque e nos relatórios. Mudar o nível aqui não cria um movimento de entrada ou saída no Estoque.

O que cada estado muda nas regras:

| Estado | Efeito |
| --- | --- |
| **Armazenando** | O normal. Todas as regras valem. |
| **Enchendo ou esvaziando** | As regras de subida rápida (foco de calor e grão esquentando) ficam desligadas. Os limites de temperatura continuam valendo. |
| **Vazio** | Nenhum sensor conta. Os avisos do grão ficam desligados e a quantidade vai a zero. |
| **Em expurgo** | A aeração é desmarcada e fica bloqueada. Os passos dos avisos mudam para avisar o responsável pelo expurgo, não ligar a aeração e não entrar. Aparece o alerta de não entrar no silo. |
| **Em manutenção** | Sensor sem sinal e leitura estranha baixa não geram aviso. Temperatura alta continua gerando. |

O nível também muda as regras: sensor acima do nível informado não conta. Por isso vale conferir o nível depois de cada carga ou descarga.

## Janela Marcar como resolvido

Abre pelo botão **Resolvido**, que aparece depois que alguém assumiu o aviso.

A explicação traz o aviso e o silo, e diz: "O que foi feito fica no diário do silo e no relatório."

| Campo | O que é | Regras |
| --- | --- | --- |
| **O que foi feito** | Texto livre | Opcional. A dica dá um exemplo: aerado por 8 h, voltou a 24 °C. |

| Botão ou controle | O que faz |
| --- | --- |
| **Resolvido** | Grava e fecha. |
| **Cancelar** | Fecha sem gravar. |

O que acontece ao salvar:

- O aviso passa para "resolvido", com a anotação.
- O diário ganha a linha "Aviso resolvido" com a anotação.
- O aviso entra no histórico de avisos resolvidos, que aparece em [Alertas](04-alertas.md), no Início (**Resolvidos há pouco**) e nos [Relatórios](09-relatorios.md).
- Aparece a mensagem "Aviso resolvido no Silo D", com o botão **Desfazer**. Desfazer volta o aviso para a etapa em que estava e tira o registro do histórico.
- Se o sensor ainda acusa o problema, a mensagem avisa: "O sensor ainda marca o problema: se voltar, o aviso reabre em Alertas." Nesse caso o item **Reabrir aviso** fica disponível nos 3 pontinhos.

## Nota de rodapé

No fim da tela há uma linha fixa: "Dados e limites de exemplo, a validar com um agrônomo. O que você mudar fica salvo neste navegador."

## Estados da tela

| Estado | O que aparece |
| --- | --- |
| Carregando | O esqueleto cinza, descrito em [Navegação](01-navegacao.md). |
| Erro na tela | O cartão **Algo deu errado nesta tela**, descrito em [Navegação](01-navegacao.md). |
| Silo que não existe | Um endereço com código de silo desconhecido volta para o Início. |
| Silo sem aviso | Título **Nenhum aviso nos cabos**. Só aparecem os botões **Atualizar silo** e os 3 pontinhos. |
| Silo vazio | Selo **Vazio**, título **Silo vazio**. No mapa, todos os sensores ficam tracejados. **Mais quente**, **Média do grão** e **Nível do grão** mostram um traço. Na aba Aeração: **Silo vazio**. |
| Sem medição | Selo **Sem medição**, título **Sem medição do grão**. Acontece quando o nível informado está abaixo do sensor mais baixo. |
| Sem conexão | A faixa amarela da moldura. A tela continua com a última leitura salva. |

### Silo que ainda não tem leitura

Com o banco ligado, um silo recém-cadastrado ainda não recebeu nada da central. Nesse caso a tela nunca inventa número. Ela mostra:

| Onde | O que aparece |
| --- | --- |
| Cabeçalho | Título **Silo ainda sem leitura**, com o texto "A central ainda não mandou nenhuma leitura deste silo." e os passos "Veja se a central está ligada" e "Confira a chave do silo em Configurações, na aba Conexão". |
| Idade da leitura | "leitura desde a instalação". |
| Selo | **Atenção**, porque sensor sem sinal pede atenção. Se o silo estiver em manutenção, o selo é **Sem medição** e o título vira **Sem medição do grão**. |
| Faixa de números | **Mais quente** e **Média do grão** com um traço. |
| Mapa | Todos os sensores dentro do grão em cinza, com "?". |
| Painel do ponto | Um traço no valor e "última leitura desde a instalação". |
| **Ar agora** | "A central ainda não mediu o ar deste silo." |
| Histórico | "Sem medição neste período." em cada gráfico. |
| Aeração | **Sem medição do grão**. |

Quando só um sensor nunca mandou leitura e os outros já mandam, o título é **Sensor ainda sem leitura** e o passo é chamar o suporte.

A chave do silo, que liga o silo à central, está em [Configurações](11-configuracoes.md), na aba Conexão. O caminho da leitura, do sensor até a tela, está em [Servidor e central](16-servidor-e-central.md).

### Outros vazios

| Onde | Texto |
| --- | --- |
| Diário sem registro | **Nada registrado ainda**, com o texto "Mudanças de estado, aeração, avisos e cargas aparecem aqui, na ordem em que acontecem." |
| Registro da aeração vazio | **Nenhuma aeração registrada**, com o texto "Marque aqui quando ligar e desligar o ventilador: cada vez aparece nesta lista, com as horas." |
| Gráfico sem dado | "Sem medição neste período." |

## Quem pode fazer o quê

A tela é igual para todos os papéis: não esconde botão nenhum. O que muda, com o banco ligado, é o que o banco aceita gravar.

| Ação | Dono | Funcionário | Técnico |
| --- | --- | --- | --- |
| Ver o mapa, o histórico, a aeração e o diário | Sim | Sim | Sim |
| Baixar leituras e copiar aviso | Sim | Sim | Sim |
| **Atualizar silo** (estado, nível, aeração) | Sim | Sim | Não é gravado |
| **Marcar ligada** e **Marcar desligada** | Sim | Sim | Não é gravado |
| **Vou cuidar**, **Resolvido**, marcar como visto, reabrir | Sim | Sim | Não é gravado |
| **Anotar** no diário | Sim | Sim | Não é gravado |

O técnico só olha e cuida da central. Se ele tentar mudar algo aqui, a regra do banco recusa a gravação: a mudança não chega às outras pessoas e o selo de conexão da barra de cima mostra o erro. Com dados de exemplo (sem banco) não existe essa separação.

Criar um silo, mudar as medidas e remover um silo não são feitos nesta tela. Ficam em [Configurações](11-configuracoes.md).

## No celular e no tablet

- A fila de silos rola para o lado. Ao abrir a tela, ela já rola sozinha até o silo aberto.
- No cabeçalho, os botões **Atualizar silo**, **Vou cuidar** e os 3 pontinhos descem para baixo do texto. No computador (1024 px ou mais) ficam à direita.
- A faixa de números fica em duas colunas no celular e em quatro a partir de 640 px.
- A barra de abas quebra em mais de uma linha. Os risquinhos que separam os grupos somem no celular.
- Na aba Mapa, o painel do ponto e o **Ar agora** descem para baixo do mapa.
- Dentro do painel do mapa, a lista dos mais quentes, os cabos vistos de cima e a legenda ficam embaixo do desenho. No celular, a lista e a vista de cima ficam lado a lado e a legenda ocupa a linha de baixo. Só em tela bem larga (1280 px ou mais) os três formam uma coluna à direita do desenho.
- Na aba Histórico, os gráficos ficam um embaixo do outro abaixo de 768 px. A tabela rola para o lado.
- Na aba Aeração, o registro da aeração desce para baixo do painel **Aerar agora?**.
- Na aba Diário, a frase do cabeçalho do painel some no celular.
- Na janela **Atualizar silo**, o desenho do silo fica em cima e os campos embaixo.
- Na impressão, a fila de silos, os botões do cabeçalho e a barra de abas não saem no papel.

## Por dentro

Arquivos principais:

| Arquivo | O que tem |
| --- | --- |
| `src/pages/SiloPage.tsx` | A tela: fila de silos, cabeçalho, faixa de números, barra de abas e a escolha do que mostrar. |
| `src/components/silo/SiloMap.tsx` | O painel do mapa: desenho ou tabela, lista dos maiores, cabos vistos de cima e legenda. |
| `src/components/silo/SiloDiagram.tsx` | O desenho do silo em corte (`SiloDiagram`) e a versão pequena (`SiloMini`). |
| `src/components/silo/measures.ts` | As três medidas: nome, unidade, escala de cor e limites. |
| `src/components/silo/PointPanel.tsx` | O painel do ponto escolhido. |
| `src/components/silo/TrendChart.tsx` | O gráfico de 14 dias de um ponto. |
| `src/components/silo/AirNow.tsx` | O painel **Ar agora**. |
| `src/components/silo/SiloHistory.tsx` | Os gráficos e a tabela do Histórico, e a lista de períodos (`PERIODS`). |
| `src/components/silo/AerationPanel.tsx` | A aba Aeração, a regra (`AERATION_RULE`) e a decisão (`aerationVerdict`). |
| `src/components/silo/SiloJournal.tsx` | A aba Diário. |
| `src/components/silo/SiloDialog.tsx` | A janela Atualizar silo. |
| `src/components/silo/SiloMenu.tsx` | O menu de 3 pontinhos, o texto de copiar e a planilha. |
| `src/components/alerts/CareButton.tsx` | **Vou cuidar**, **Resolvido**, marcar como visto, reabrir e a janela de resolver. |
| `src/components/silo/ui.tsx` | Cores das situações, selos, escala de calor e a frase "há X min" (`ago`). |
| `src/lib/siloRules.ts` | As regras: avaliação de cada ponto e do silo, títulos, passos e limites padrão. |
| `src/lib/siloStore.ts` | Estado, nível, aeração e avisos assumidos de cada silo. `updateSilo`, `setCare`, `tonsAt`, `evaluateNow`. |
| `src/data/siloData.ts` | O formato silo, cabo e ponto, os silos de exemplo e a leitura de cada ponto (`pointReading`). |
| `src/lib/journal.ts` | O diário (`log`) e a montagem dos períodos de aeração (`aerationRuns`). |

De onde vêm os dados:

| Dado | Origem |
| --- | --- |
| Lista de silos, cabos e pontos | Sem banco: os silos de exemplo e os criados em Configurações. Com banco: as tabelas `silos`, `cables` e `points`. |
| Leitura de cada sensor | `pointReading`. Com banco, vem do que `src/lib/backend/readings.ts` leu pelas funções `last_readings` (última leitura) e `readings_history` (30 dias, uma amostra a cada 6 horas). Sem banco, vem do gerador de exemplo. |
| Ar do silo | `measuredAir`. Com banco, das funções `last_air` e `air_history`. |
| Umidade e CO₂ do grão no histórico | Com banco, da função `gas_history`. |
| Estado, nível, aeração e etapa dos avisos | Documento `silos` (`siloStore`). |
| Limites por grão e de CO₂ | Documento `settings` (`settingsStore`). |
| Diário | Documento `journal` (`journalStore`). |
| Avisos resolvidos | Documento `past-alerts`. |
| Previsão do tempo | `src/lib/weather.ts` (serviço Open-Meteo), guardada por 1 hora no navegador. |

O que a tela grava e onde:

| Ação | O que grava |
| --- | --- |
| **Salvar silo** | Documento `silos` (estado, nível, aeração) e linhas no `journal`. |
| Marcar aeração | Documento `silos` (campo `aerating`) e uma linha no `journal`. |
| **Vou cuidar**, visto, reabrir | Documento `silos` (campo `care` do silo) e uma linha no `journal`. |
| **Resolvido** | Documento `silos`, documento `past-alerts` e uma linha no `journal`. |
| **Anotar** | Uma linha no `journal`. |

Com o banco ligado, cada documento é uma linha da tabela `farm_state`, gravada pouco depois da mudança e recebida na hora pelas outras pessoas da fazenda. Sem banco, fica só no navegador. A plataforma relê as leituras a cada 1 minuto e quando a central avisa que mandou dados. Veja [Banco de dados](15-banco-de-dados.md).

A aba, a medida, o período e o ponto escolhidos não são guardados: voltam ao padrão ao abrir a tela de novo.

[Voltar ao índice](Home.md)
