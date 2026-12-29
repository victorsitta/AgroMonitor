# Equipamentos

Mostra o caminho que a leitura faz do sensor até o celular: a central, o módulo de cada silo, os cabos e os sensores. Serve para ver o que está enviando, o que parou e o que precisa de atenção, e para chamar o suporte.

Nesta versão, os dados da central e dos módulos (sinal, bateria, firmware, rede, data de instalação) são de exemplo e ficam fixos no código. O que vem das leituras de verdade é a parte dos sensores: quantos estão enviando e quais têm problema.

## Como chegar

- Menu lateral, grupo **Gestão**, item **Equipamentos**.
- No celular e no tablet (tela com menos de 1024 px de largura), barra de baixo, botão **Mais**, item **Equipamentos**.
- Endereço: `/dashboard/equipment`. O endereço antigo `/dashboard/sensors` leva para o mesmo lugar.
- Pela busca (Ctrl+K, ou Cmd+K no Mac): digite "Equipamentos", "sensores", "central", "módulos", "bateria" ou "sinal".

No computador, o pé do menu lateral mostra sempre um resumo da central: "Central em contato" ou "Central sem contato" e "Última leitura" com o tempo. Esse resumo aparece em todas as telas.

![Equipamentos no computador: a central, os módulos por silo e os sensores](img/plataforma-computador-13-equipamentos.webp)

## Como o kit é montado

Para entender a tela, vale saber as peças:

| Peça | Onde fica | O que faz |
| --- | --- | --- |
| Cabos com sensores | Dentro do silo, do fundo ao topo | Medem a temperatura em várias alturas. Cada cabo tem também um sensor de umidade do grão e um de CO₂. |
| Módulo do silo | Na parede do silo, por fora | Recebe os cabos daquele silo. Um módulo por silo. |
| Central | No galpão | Junta o que os módulos mandam e envia para a nuvem. |
| Nuvem AgroMonitor | Na internet | Guarda as leituras e gera os avisos. |
| Celular | Com quem cuida do grão | Recebe os avisos e abre a plataforma. |

A central e o módulo são montados pelo cliente, com o guia. Os cabos dentro do silo são instalados por um técnico habilitado.

## Cabeçalho da tela

| Botão ou controle | O que faz de verdade |
| --- | --- |
| **Falar com o suporte** | Abre uma conversa no WhatsApp com o número de suporte da AgroMonitor, numa aba nova. A conversa abre vazia: a plataforma não escreve mensagem nem manda dados do equipamento. É um link comum, a mensagem quem digita e envia é a pessoa. |
| **Testar aviso** | É uma simulação. Nenhuma mensagem sai: nem WhatsApp, nem e-mail, nem ligação. Aparece só o aviso **Aviso de teste enviado** no canto da tela, com "Para os contatos em ordem:" e os nomes dos contatos cadastrados em [Configurações](11-configuracoes.md), na ordem em que seriam avisados. Sem contato cadastrado, o texto é "Nenhum contato cadastrado: adicione um em Configurações.". Serve para conferir quem está na lista e em que ordem. |
| Mais ações (3 pontinhos) | Abre o menu abaixo. |

Menu de 3 pontinhos da página:

| Item | O que faz |
| --- | --- |
| **Baixar lista de sensores (CSV)** | Baixa o arquivo `sensores-exemplo.csv` com uma linha por sensor de temperatura de todos os silos. |

O menu da página tem só esse item. Os outros menus de 3 pontinhos da tela ficam nas linhas das tabelas e estão descritos em cada seção.

Colunas da planilha de sensores:

| Coluna | O que traz |
| --- | --- |
| Silo | O nome do silo. |
| Módulo | O código do módulo do silo (ex.: "N-023"). |
| Cabo | O nome do cabo. |
| Altura (m) | A altura do sensor no cabo. |
| Temperatura | A situação do sensor de temperatura: "enviando", "enviando (acima do grão)", "leitura estranha" ou "sem sinal". Não é o valor em graus. |
| Umidade | A situação do sensor de umidade naquele ponto: "enviando", "leitura estranha" ou "sem sinal". |
| Última leitura | Há quanto tempo o sensor mandou a última leitura (ex.: "há 12 min", "há 26 h") ou "desde a instalação", para o sensor que nunca mandou. |

O arquivo usa ponto e vírgula como separador e abre direto no Excel em português.

## A central

O primeiro painel leva o código da central no título (na fazenda de exemplo, "Central CT-0142"). Ao lado ficam o modelo ("Central AgroMonitor C2") e a etiqueta de contato.

### O que significa "Em contato"

| Etiqueta | Quando aparece |
| --- | --- |
| **Em contato** (verde) | A última leitura chegou dentro do intervalo de envio da central. O intervalo é de 60 minutos. |
| **Sem contato** (amarelo) | A última leitura está mais velha que o intervalo de envio. |

"Em contato" quer dizer só que a central falou com a nuvem há pouco tempo. Não quer dizer que todos os sensores estão enviando, e não quer dizer que o grão está bem.

Nesta versão, os dois números usados nessa conta são fixos nos dados de exemplo (última leitura há 12 minutos e intervalo de 60 minutos). Por isso esta tela mostra sempre **Em contato**, também com o banco ligado. Com o banco ligado, o resumo do pé do menu lateral é mais fiel: lá, "em contato" quer dizer que a última sincronização com o banco deu certo, e o tempo mostrado é o da última sincronização.

### Situação

Cinco números sobre o agora.

| Número | O que mostra | De onde vem |
| --- | --- | --- |
| **Última leitura** | Há quanto tempo chegou a última leitura (ex.: "há 12 min"). Embaixo: "dentro do esperado: envia a cada 60 min" (filete verde) ou "atrasada: deveria enviar a cada 60 min" (filete amarelo). | Valor fixo de exemplo: 12 minutos. |
| **Módulos** | "N de M", com "em contato" embaixo. Conta os módulos cujo último contato está dentro do intervalo de envio. Verde quando são todos, amarelo quando falta algum. | O último contato de cada módulo é o mesmo valor fixo de exemplo. O total de módulos é um por silo cadastrado. |
| **Sensores** | "N de M", com "enviando" embaixo. M é o total de sensores de temperatura de todos os silos, inclusive os que estão acima do grão. N são os que mandaram leitura nos últimos 180 minutos. Verde quando são todos, amarelo quando falta algum. | Das leituras: de exemplo ou, com o banco ligado, as do banco. |
| **Sinal** | A força do sinal da central em palavra, com o valor em dBm embaixo (ex.: "−71 dBm"). **Bom**: de −70 dBm para cima. **Médio**: de −85 a −71 dBm. **Fraco**: abaixo de −85 dBm. Quanto mais perto de zero, melhor. | Valor fixo de exemplo. |
| **Bateria de reserva** | A carga da bateria que segura a central quando falta luz, em %. Embaixo: **Boa** (50 % ou mais, verde), **Baixa** (de 20 a 49 %, amarelo) ou **Trocar** (abaixo de 20 %, vermelho). | Valor fixo de exemplo: 82 %. |

### Equipamento

Cinco dados da central instalada.

| Dado | O que mostra | Texto embaixo |
| --- | --- | --- |
| **Energia** | De onde a central tira energia: "Rede elétrica" ou "Solar". | "a reserva entra se faltar luz" |
| **Rede** | Como a central fala com a nuvem: "4G", "Wi-Fi" ou "Rádio". | A operadora. |
| **Firmware** | A versão do programa da central (ex.: "1.4.2"). | "atualiza sozinho" |
| **Instalada em** | O dia e o mês da instalação (ex.: "14/03"). | Há quanto tempo: "neste mês", "há 1 mês" ou "há N meses". A conta divide os dias desde a instalação por 30,4 e arredonda. |
| **Leituras por dia** | Quantas leituras de temperatura a fazenda gera por dia: o total de sensores vezes o número de envios por dia. Com envio a cada 60 minutos, são 24 envios. | "N sensores a cada 60 min" |

Todos esses dados são de exemplo, menos o total de sensores usado em **Leituras por dia**, que vem dos silos cadastrados.

### Caminho da leitura

Seis cartões numerados, na ordem em que a leitura anda. Cada um tem uma bolinha: verde quer dizer em contato, amarela quer dizer que algo falta nesse trecho. A legenda embaixo repete isso: "Bolinha verde: em contato. Amarela: algo falta nesse trecho."

| Nº | Cartão | Texto embaixo | Fica verde quando |
| --- | --- | --- | --- |
| 1 | **Temperatura nos cabos** | "N de M sensores enviando" | Todos os sensores de temperatura estão enviando. |
| 2 | **Umidade e CO₂** | "N de M sensores enviando". Aqui M é o número de cabos, porque há um conjunto por cabo. | Em todos os cabos a umidade chega e está dentro da faixa de 5 a 30 %. |
| 3 | **Módulo do silo** | "N de M em contato" | Todos os módulos estão em contato. |
| 4 | **Central** | O código da central e a rede (ex.: "CT-0142 · 4G") | A central está em contato. |
| 5 | **Nuvem AgroMonitor** | "leitura" e há quanto tempo (ex.: "leitura há 12 min") | A central está em contato. |
| 6 | **Seu celular** | "1 contato avisado", "N contatos avisados" ou "nenhum contato cadastrado" | Existe pelo menos um contato cadastrado em Configurações. |

Os cartões não são botões. Para resolver um trecho amarelo:

- Cartões 1 e 2: veja o painel **Sensores com problema**, mais abaixo.
- Cartão 3: veja a tabela **Módulos por silo**.
- Cartões 4 e 5: veja o bloco "Quando a central não envia", no painel **Ajuda e segurança**.
- Cartão 6: cadastre um contato em [Configurações](11-configuracoes.md).

## Módulos por silo

Uma linha por módulo, e um módulo por silo. Ao lado do título fica o resumo: a etiqueta amarela "1 para ver" ou "N para ver", ou o texto "N módulos, todos certos".

Um módulo entra em "para ver" quando algum sensor dele parou de enviar ou quando a bateria está abaixo de 50 %.

| Coluna | O que mostra |
| --- | --- |
| **Silo** | A etiqueta do grão e o nome do silo. |
| **Módulo** | O código do módulo (ex.: "N-021"). Os códigos seguem a ordem dos silos. |
| **Cabos · sensores** | Quantos cabos e quantos sensores de temperatura o silo tem, nessa ordem. |
| **Enviando** | "N de M": quantos sensores de temperatura do silo mandaram leitura nos últimos 180 minutos, sobre o total. Fica em negrito quando falta algum. |
| **Bateria** | A carga do módulo em % e a palavra: **Boa** (50 % ou mais, verde), **Baixa** (de 20 a 49 %, amarelo) ou **Trocar** (abaixo de 20 %, vermelho). |
| **Sinal** | **Bom**, **Médio** ou **Fraco**, com o valor em dBm. As faixas são as mesmas da central. |
| **Último contato** | Há quanto tempo o módulo falou com a central. |
| **Situação** | **Tudo certo** (verde) ou, em amarelo, o motivo. Veja a tabela abaixo. |
| Ações | O botão **Ver silo** e o menu de 3 pontinhos. |

O que a coluna **Situação** pode dizer:

| Etiqueta | Quando |
| --- | --- |
| **Tudo certo** | Todos os sensores enviando e bateria em 50 % ou mais. |
| "1 sensor mudo" ou "N sensores mudos" | Algum sensor de temperatura está há mais de 180 minutos sem mandar leitura. Tem prioridade sobre a bateria. |
| **Bateria baixa** | Todos os sensores enviando, mas a bateria está abaixo de 50 %. |

Bateria, sinal e último contato dos módulos são valores de exemplo. Na fazenda de exemplo, o módulo do Silo C aparece com 34 % de bateria.

| Botão ou controle | O que faz |
| --- | --- |
| Clique na linha | Abre a tela do [silo](03-silo.md). |
| **Ver silo** | Abre a tela do silo. |
| 3 pontinhos, **Ver CO₂ do silo** | Abre a tela do silo já na medida de CO₂. |
| 3 pontinhos, **Falar com o suporte** | Abre o WhatsApp do suporte numa aba nova, como o botão do cabeçalho. |
| Rodapé de páginas | Aparece com mais de 10 módulos. Mostra 10 por página, com setas e números. |

O nome do silo aparece no topo do menu de 3 pontinhos.

Embaixo da tabela fica a nota: 'Cada silo tem um módulo na parede, por fora, que recebe os cabos. "Para ver": algum sensor parou de enviar ou a bateria está abaixo de 50 %.'

## Sensores com problema

A lista dos sensores que precisam de atenção, um por linha. Ao lado do título fica "1 sensor" ou "N sensores" em amarelo, ou "nenhum agora".

### O que é "sem sinal" ou "mudo"

As duas palavras querem dizer a mesma coisa: o sensor está há mais de 180 minutos sem mandar leitura. Isso equivale a três envios seguidos perdidos, já que a central envia a cada 60 minutos. A lista usa **Sem sinal**. A tabela de módulos e a tela de alertas usam "mudo".

Sensor mudo não mede. Enquanto ele está sem sinal, aquele ponto do grão fica sem vigilância: a falta de aviso ali não quer dizer que está tudo bem.

### Os quatro problemas

| Etiqueta | Sensor | Quando aparece | O que a tela manda fazer |
| --- | --- | --- | --- |
| **Sem sinal** (amarelo) | Temperatura | Sensor dentro do grão há mais de 180 minutos sem leitura. | Se outros sensores do silo estão enviando: "Os outros sensores enviam: chame o suporte". Se nenhum está: "Veja se a central está ligada". |
| **Leitura estranha** (vermelho) | Temperatura | Sensor dentro do grão marcando um valor impossível: abaixo de −10 °C, acima de 80 °C ou exatamente 85 °C. | "Confira o grão nesse ponto por outro meio e chame o suporte". |
| **Umidade sem sinal** (amarelo) | Umidade | O ponto não tem valor de umidade chegando. | "O de temperatura envia: o sensor de umidade pode estar solto. Chame o suporte". |
| **Umidade estranha** (vermelho) | Umidade | A umidade chega, mas fora da faixa de 5 a 30 %. | "Fora da faixa de 5 a 30 %: não confie nesse ponto para a umidade. Chame o suporte". |

Leitura acima de 80 °C nunca é jogada fora em silêncio: além de aparecer aqui, ela pesa na situação do silo como crítica. As faixas e os limites acima fazem parte das regras de aviso, que são uma proposta a validar com um agrônomo. Veja [Regras de aviso](17-regras-de-aviso.md).

### Cada linha

| Parte | O que mostra |
| --- | --- |
| Ícone | Termômetro para sensor de temperatura, gota para sensor de umidade. |
| Onde | O nome do silo, o cabo, a altura e o tipo de sensor (ex.: "Silo C · cabo Oeste, 3 m · temperatura"). |
| Etiqueta | Um dos quatro problemas da tabela acima. |
| Detalhe | No sensor sem sinal: "desde" e há quanto tempo. Na leitura estranha: "marca" e o valor que o sensor mandou. |
| Orientação | O que fazer, na linha de baixo. |

| Botão ou controle | O que faz |
| --- | --- |
| **Ver no silo** | Abre a tela do [silo](03-silo.md) já com esse ponto escolhido. Em problema de umidade, abre na medida de umidade. |
| 3 pontinhos, **Falar com o suporte** | Abre o WhatsApp do suporte numa aba nova. O topo do menu mostra o silo, o cabo e a altura. |

Na fazenda de exemplo, o Silo C tem um sensor de temperatura sem sinal há cerca de 26 horas (cabo Oeste) e o Silo B tem um sensor de umidade com leitura estranha.

## Calibração do CO₂

O sensor de CO₂ desvia com o tempo. Este painel mostra quando cada módulo foi calibrado pela última vez e deixa registrar uma calibração nova. Ao lado do título fica "1 vencida" ou "N vencidas" em amarelo, ou "todas em dia".

| Coluna | O que mostra |
| --- | --- |
| **Silo e módulo** | O silo, o código do módulo e quantos sensores de CO₂ ele tem (um por cabo). |
| **Última calibração** | "calibrado hoje", "calibrado ontem", "calibrado há N dias" ou "nunca calibrado". Embaixo, a data e quem fez. |
| **Ajuste** | Quanto é somado às leituras de CO₂ do módulo (ex.: "+6 ppm", "−4 ppm"). Sem calibração, um traço. |
| **Situação** | **Em dia** (verde), **Vencida** (amarelo, passou de 180 dias) ou **Nunca feita** (amarelo). |
| Ações | O botão **Calibrar** e o menu de 3 pontinhos. |

| Botão ou controle | O que faz |
| --- | --- |
| **Calibrar** | Abre a janela de calibração do módulo. O botão fica cheio, em destaque, quando a calibração está vencida ou nunca foi feita. |
| 3 pontinhos, **Ver CO₂ do silo** | Abre a tela do silo já na medida de CO₂. |
| 3 pontinhos, **Falar com o suporte** | Abre o WhatsApp do suporte numa aba nova. |
| Rodapé de páginas | Aparece com mais de 10 módulos. |

Embaixo da tabela fica a nota: 'Calibre a cada 180 dias: o sensor de CO₂ desvia com o tempo. "Vencida" = passou de 180 dias. O ajuste gravado entra nas leituras de CO₂ do silo e fica no diário.'

### Janela Calibrar CO₂

Abre pelo botão **Calibrar** da linha. O título leva o nome do silo (ex.: "Calibrar CO₂ · Silo C") e o texto diz o módulo e a referência: "O ar livre tem 420 ppm: é a referência.".

A janela mostra três passos:

1. Tire o sensor de CO₂ do grão e deixe ao ar livre, na sombra, por 10 min.
2. Leia o valor que ele marca no visor do módulo (ou aqui, no Ar agora do silo).
3. Digite abaixo e confirme: a leitura passa a valer 420 ppm.

| Campo | O que é | Regras |
| --- | --- | --- |
| **O sensor marca, ao ar livre** | O valor em ppm que o sensor mostrou depois dos 10 minutos ao ar livre. | Obrigatório. Aceita número entre 200 e 2 000 ppm, com vírgula ou ponto. O valor é arredondado para inteiro. Vem preenchido com um valor de partida, que deve ser trocado pelo que o sensor marcou. Fora da faixa, aparece o erro "Digite um valor entre 200 e 2 000 ppm" e o botão de confirmar fica desligado. Com valor válido, a dica mostra o ajuste que vai ser gravado (ex.: "Ajuste: +6 ppm em todas as leituras deste módulo"). |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem gravar. |
| **Calibrar para 420 ppm** | Grava a calibração. |

O que acontece ao confirmar:

1. O ajuste é calculado: 420 menos o valor digitado. Se o sensor marcava 414 ppm, o ajuste é +6 ppm.
2. A calibração fica guardada para o módulo, com o valor lido, o ajuste, a data e quem fez (o e-mail da conta, ou "Você").
3. O ajuste passa a ser somado às leituras de CO₂ do silo.
4. O diário ganha uma linha do tipo **Equipamento**, no silo: "Sensor de CO₂ do módulo", o código, o silo, "calibrado: marcava" e o valor, "ajustado para 420 ppm" e o ajuste. Ela aparece em [Relatórios](09-relatorios.md), na visualização **Atividades**.
5. A linha da tabela passa para "calibrado hoje" e **Em dia**.
6. Aparece o aviso com "CO₂ do" e o nome do silo, "calibrado", o valor lido e o ajuste gravado.

Uma calibração nova substitui a anterior do mesmo módulo. Não há botão para apagar uma calibração.

## Ajuda e segurança

O último painel traz três blocos de texto fixo e um botão.

| Bloco | O que diz |
| --- | --- |
| **Segurança no silo** | Nunca entre com o grão em movimento ou em expurgo. Avise alguém antes de subir e nunca suba sozinho. Não ligue a aeração durante o expurgo: espalha o gás. Crosta na superfície pode esconder um vazio embaixo. |
| **Quando a central não envia** | Veja se a central está ligada e a tomada tem energia. Confira a antena e o sinal no painel da central. Reinicie pela chave e espere 15 min. Se seguir sem contato, chame o suporte. |
| **Como o kit é montado** | Cabos com sensores ficam dentro do silo, do fundo ao topo. O módulo do silo fica na parede, por fora, e recebe os cabos. A central fica no galpão e manda tudo para a nuvem. A central e o módulo são montados pelo cliente com o guia. Os cabos dentro do silo, por um técnico habilitado. |

| Botão ou controle | O que faz |
| --- | --- |
| Botão **WhatsApp** com o número do suporte | Abre a conversa com o suporte numa aba nova, como o botão **Falar com o suporte**. |

No pé da tela fica a nota: "Equipamento de exemplo: sinal, bateria e calibrações são ilustrativos."

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Nenhum silo cadastrado | Em **Módulos por silo**: "Nenhum módulo" e "Cadastre um silo em Configurações: o módulo aparece aqui." A tabela de calibração fica sem linhas. |
| Nenhum sensor com problema | Em **Sensores com problema**: "Todos os sensores enviando" e "Nenhum cabo mudo e nenhuma leitura estranha agora." |
| Sensor que nunca mandou leitura | O tempo aparece como "desde a instalação". |
| Módulo nunca calibrado | "nunca calibrado", um traço no ajuste e a etiqueta **Nunca feita**. Com o banco ligado e sem calibração registrada, todos os módulos começam assim. |
| Nenhum contato cadastrado | O cartão **Seu celular** fica amarelo, com "nenhum contato cadastrado". |
| Tela carregando | Um esqueleto cinza no lugar da tela, enquanto ela é baixada. |
| Banco ligado, antes da primeira leitura | O mesmo esqueleto. Se o banco não responder: "Não deu para abrir a fazenda", o motivo e o botão **Tentar de novo**. |
| Erro na tela | "Algo deu errado nesta tela", com os botões **Tentar de novo** e **Ir para o Início** e a área **Detalhes técnicos**. |
| Sem permissão | A tela não tem aviso próprio. Veja a próxima seção. |

Os números são calculados no momento em que a tela abre. Para atualizar, saia da tela e volte, ou recarregue a página.

## Quem pode fazer o quê

A tela não esconde nenhum botão por papel. A diferença está no banco, quando ele está ligado.

| Ação | Dono | Funcionário | Técnico |
| --- | --- | --- | --- |
| Ver a central, os módulos e os sensores | Sim | Sim | Sim |
| Falar com o suporte, testar aviso, baixar a lista de sensores | Sim | Sim | Sim |
| Gravar a calibração do CO₂ | Sim | Sim | A tela deixa, mas o banco recusa a gravação |

A calibração é guardada junto com os dados da fazenda, que só dono e funcionário podem gravar. No caso do técnico, a calibração fica só no navegador dele e a barra de cima mostra o erro de sincronização (a mensagem prevista é "Sua conta não tem permissão para isso nesta fazenda.").

No banco, o cadastro da central (tabela `gateways`) pode ser alterado por qualquer membro da fazenda, técnico incluído. Esta tela ainda não edita esse cadastro.

No modo de exemplo, sem banco, não há papéis: tudo fica no navegador de quem usa.

## No celular e no tablet

- Os blocos **Situação** e **Equipamento** passam de cinco colunas para duas (abaixo de 768 px). O primeiro número de cada bloco ocupa a linha inteira.
- O modelo da central some do título do painel no celular. A etiqueta **Em contato** continua.
- O **Caminho da leitura** passa de seis cartões em linha, com setas entre eles (em tela de 1536 px ou mais), para três colunas, depois duas, depois uma só no celular. As setas somem, e a ordem segue os números dos cartões.
- A tabela **Módulos por silo** vira cartões abaixo de 768 px: nome do silo, situação, código do módulo, sensores enviando, último contato, bateria e sinal, com o botão **Ver silo** e os 3 pontinhos embaixo. Entre 768 e 1024 px a tabela aparece sem as colunas **Cabos · sensores** e **Sinal**.
- Em **Sensores com problema**, os botões descem para baixo do texto quando não cabem ao lado.
- Na **Calibração do CO₂**, a coluna **Última calibração** some abaixo de 640 px e a coluna **Ajuste** some abaixo de 1024 px.
- Em **Ajuda e segurança**, os três blocos ficam um embaixo do outro abaixo de 768 px.
- No cabeçalho, os botões ficam mais apertados e o botão **Testar aviso** perde o ícone, para os 3 pontinhos caberem na mesma linha.

![Equipamentos no celular](img/plataforma-celular-13-equipamentos.webp)

## Por dentro

| O quê | Onde |
| --- | --- |
| Tela e planilha de sensores | `src/pages/EquipmentPage.tsx` (rota `equipment` em `src/App.tsx`) |
| Painel da central | `src/components/equipment/GatewayPanel.tsx` |
| Caminho da leitura | `src/components/equipment/ChainDiagram.tsx` |
| Módulos por silo | `src/components/equipment/NodesTable.tsx` |
| Sensores com problema | `src/components/equipment/ProblemSensors.tsx` |
| Contas dos sensores (quem envia, quem tem problema, linha da planilha) | `src/components/equipment/sensors.ts` |
| Calibração do CO₂ e a janela | `src/components/equipment/CalibrationPanel.tsx` |
| Ajuda e segurança | `src/components/equipment/HelpPanel.tsx` |
| Aviso de teste simulado | `src/components/equipment/testAlert.ts` |
| Central e módulos de exemplo, faixas de sinal e de bateria | `src/data/equipment.ts` |
| Calibrações (store `equipment`) | `src/lib/equipmentStore.ts` |
| Regras de sensor mudo, leitura estranha e faixa de umidade | `src/lib/siloRules.ts` |

- A central (`gateway`) e os módulos (`nodes`) são objetos fixos em `src/data/equipment.ts`. A lista de módulos é refeita quando um silo é criado ou removido. A tela não lê a tabela `gateways` do banco.
- A "última leitura" da central usa a constante `LAST_AGE_MIN` (12 minutos) de `src/data/siloData.ts`, e o intervalo de envio é `gateway.intervalMin` (60 minutos).
- A situação de cada sensor vem de `useSiloItems` (`src/lib/siloStore.ts`), que avalia cada ponto com `evaluateSilo`. O limite de 180 minutos é `LIMITS.muteAfterMin`. A faixa de leitura possível é `LIMITS.outOfRange` (de −10 a 80 °C). A faixa de umidade é `MOISTURE_RANGE` (de 5 a 30 %).
- Com o banco ligado, as leituras vêm de `src/lib/backend/readings.ts`. Sem banco, são geradas no código.
- A calibração fica no store `equipment`, no formato `{ co2: { "N-023": { rawPpm, offset, at, by } } }`. No modo de exemplo ele mora no `localStorage`. Com o banco ligado é um documento JSON na tabela `farm_state` (chave `equipment`). O ajuste é aplicado por `setCo2Offset`, em `src/data/siloData.ts`.
- O valor que vem preenchido na janela de calibração sai de `airSample`, o gerador de ar de exemplo.
- Constantes da calibração: `FRESH_AIR_PPM` (420), `CALIBRATION_MAX_DAYS` (180) e `CALIBRATION_WAIT_MIN` (10).
- O número do suporte fica em `src/components/landing/company.ts` (`WHATSAPP`).
- A lista de contatos usada pelo **Testar aviso** e pelo cartão **Seu celular** vem do store `settings`.

[Voltar ao índice](Home.md)
