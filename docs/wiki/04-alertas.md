# Alertas

A tela Alertas junta, numa lista só, tudo o que precisa de alguém nos silos: ponto quente, grão esquentando, sensor que parou de enviar. Cada aviso tem dono, passo a passo do que fazer e histórico do que foi feito.

Importante: "nenhum aviso" não quer dizer "seguro". Um foco longe dos cabos pode não aparecer. As vistorias de rotina continuam valendo.

Os limites de temperatura e as regras que geram os avisos são uma proposta. Ainda precisam ser validados por um agrônomo antes de valer para um cliente. A própria tela lembra isso no rodapé: **Avisos de exemplo gerados pelas regras de temperatura. Limites a validar com um agrônomo.**

## Como chegar

| Caminho | Onde fica |
| --- | --- |
| Menu lateral | Grupo **Monitoramento**, item **Alertas**. A bolinha com número ao lado conta os avisos que ainda estão sem ninguém (situação "aberto"). |
| Barra de baixo (celular e tablet) | Item **Alertas**, com a mesma bolinha. |
| Endereço | `/dashboard/alerts` |
| Sininho no topo | Clicar num aviso da lista abre esta tela já com ele aberto. O link **Ver todos os avisos** abre a tela inteira. |
| Início | Cada linha de **Resolvidos há pouco** abre o aviso aqui. O link **Todos os avisos** abre a tela inteira. |
| Busca | Digitar "Alertas", "avisos" ou "problemas". |
| Aviso no aparelho | Tocar na notificação do navegador abre o aviso aqui. |

Endereço com um aviso já aberto: `/dashboard/alerts?aviso=<chave>`. A chave é `silo/ponto`, por exemplo `silo-c/silo-c-c1-p2`. Para um aviso que não é de um ponto só, a chave termina em `/geral`. Veja a seção "O endereço com `?aviso=`" mais abaixo.

![Tela Alertas no computador](img/plataforma-computador-05-alertas.webp)

## Cabeçalho

Mostra o título **Alertas** e uma frase de resumo:

- Com avisos pendentes: **N avisos precisam de alguém · M resolvidos** (no singular, **1 aviso precisa de alguém**). N soma os avisos das abas **Abertos** e **Em tratamento**. M é o total da aba **Resolvidos**.
- Sem avisos pendentes: **Nenhum aviso aberto. Um foco longe dos cabos pode não aparecer.**

Esta tela não tem botões no cabeçalho.

## Barra de filtros

| Botão ou controle | O que faz |
| --- | --- |
| **Abertos** (com contador) | Mostra os avisos que ninguém assumiu ainda. Entram aqui os avisos novos e os que só foram marcados como vistos. É a aba que abre por padrão. |
| **Em tratamento** (com contador) | Mostra os avisos em que alguém apertou **Vou cuidar**. |
| **Resolvidos** (com contador) | Mostra os avisos marcados como resolvidos, mais os avisos antigos guardados no histórico. |
| Filtro de silo | Lista **Todos os silos** e cada silo com o grão (exemplo: **Silo D · Café**). Mostra só os avisos do silo escolhido. Vale também para o painel **Resolvidos há pouco**. |

O número ao lado de cada aba conta todos os silos, mesmo com o filtro de silo ligado.

Trocar de aba ou de silo volta a lista para a primeira página.

### A ordem da lista

1. Primeiro pela situação: aberto, visto, em tratamento, resolvido.
2. Dentro da mesma situação, os de nível **Crítico** vêm antes.
3. Depois, o que abriu há menos tempo vem antes.

## Os níveis

| Nível | Cor | O que quer dizer |
| --- | --- | --- |
| **Atenção** | Amarelo, ícone de triângulo | Algo saiu do normal e precisa ser acompanhado. |
| **Crítico** | Vermelho, ícone de octógono | Pede ação agora. |

O nível **Normal** existe nas outras telas, mas não gera aviso. Silo vazio também não gera aviso: os avisos do grão ficam desligados.

## Os tipos de aviso

Um aviso é um problema, não um sensor. Cada silo gera no máximo dois avisos ao mesmo tempo: o problema principal (o ponto que mais pesa na situação do silo) e, se houver, um aviso separado de sensor que parou de enviar.

Os números abaixo são os padrões do sistema e são uma proposta a validar com agrônomo. Os limites de atenção e crítico podem ser mudados por grão em [Configurações](11-configuracoes.md). A explicação completa das regras está em [Regras de aviso](17-regras-de-aviso.md).

| Título do aviso | Quando aparece | Nível |
| --- | --- | --- |
| **Foco de calor** | O ponto subiu 5 °C ou mais em 7 dias. Ou está 5 °C ou mais acima da mediana dos pontos vizinhos e subiu pelo menos 1 °C em 24 horas. | Crítico |
| **Temperatura alta** | A leitura passou do limite de atenção do grão (padrão 25 °C) ou do limite crítico (padrão 35 °C). | Atenção ou Crítico |
| **Grão esquentando** | O ponto subiu mais de 2 °C em 24 horas ou em 7 dias, sem passar dos limites. | Atenção |
| **Leitura estranha em um ponto** | O sensor marcou um valor impossível: abaixo de -10 °C ou acima de 80 °C. | Atenção quando é para baixo. Crítico quando é para cima, porque temperatura alta nunca é descartada em silêncio. |
| **Um sensor parou de enviar** ou **N sensores pararam de enviar** | Um ponto dentro do grão está sem leitura há mais de 180 minutos (3 ciclos de 1 hora). | Atenção |
| **Sensor ainda sem leitura** | Um ponto nunca mandou leitura, mas outros pontos do silo estão enviando. | Atenção |
| **Silo ainda sem leitura** | Nenhum ponto do silo mandou leitura até agora. | Atenção |
| **Sem medição do grão** | Nenhum sensor está dentro do grão no nível informado. O sistema não consegue avisar. | Atenção |

Detalhes das regras:

- Pontos acima do nível do grão não contam. Por isso o nível informado do silo muda o que gera aviso.
- Com o silo no estado "movimentando", a subida rápida não gera aviso (nem **Foco de calor** nem **Grão esquentando**). Os limites de temperatura continuam valendo.
- Com o silo em "manutenção", sensor sem sinal e leitura estranha para baixo não geram aviso.
- Os vizinhos de um ponto são o ponto logo acima, o logo abaixo e os da mesma altura nos cabos ao lado, desde que estejam dentro do grão e enviando.

### A frase de detalhe

Embaixo do título vem uma frase com o número e o lugar. Exemplos:

- Temperatura: `31,4 °C no cabo Centro, a 3 m, +7,2 °C em 7 dias.` A parte dos 7 dias só aparece quando a diferença é de pelo menos 0,5 °C.
- Sensor sem sinal: `Sem leitura no cabo Norte, a 5 m, há 22 h.` Com mais de um ponto, termina com "e em outros pontos".
- Leitura estranha: `O cabo Leste, a 3 m marcou 85,0 °C.`

## O cartão de aviso

Cada aviso é um cartão. A faixa colorida na esquerda segue o nível (amarelo ou vermelho). Aviso resolvido fica com a faixa cinza e o ícone de visto verde.

### O que aparece com o cartão fechado

| Parte | O que mostra |
| --- | --- |
| Ícone | Triângulo (Atenção), octógono (Crítico) ou visto (resolvido). |
| Título | O tipo do aviso e o silo. Exemplo: **Foco de calor** no Silo E. |
| Frase de detalhe | O número e o lugar, como explicado acima. |
| Tempo | **Aberto há ...** ou, nos resolvidos, **Resolvido há ...**. O texto vai de "há 5 min" a "há 3 dias". Sensor que nunca enviou mostra "desde a instalação". |
| Selo de situação | **Ninguém cuidando** (aberto), **Visto**, **Você está cuidando** (em tratamento) ou **Ainda acontece** (resolvido, mas o sensor ainda marca o problema). |
| **Agora** | A temperatura atual do ponto, em °C. Só aparece em aviso não resolvido e quando o ponto tem leitura válida. |
| **Grão** | O grão do silo. Aparece no lugar de **Agora** quando o aviso está resolvido ou quando o ponto não tem leitura válida. |
| Selo de nível | **Atenção** ou **Crítico**. Fica mais apagado nos resolvidos. |

O tempo de abertura é uma estimativa nos avisos de temperatura: o sistema não guarda a hora exata em que a regra disparou e mostra 5 dias. Nos avisos de sensor sem sinal, é o tempo desde a última leitura.

### Botões do cartão

| Botão ou controle | O que faz |
| --- | --- |
| Clique no título ou no texto | Abre ou fecha os detalhes do cartão. |
| **Vou cuidar** | Aparece nos avisos abertos e nos vistos. Marca que você assumiu o aviso. Ele passa para a aba **Em tratamento**. Mostra a mensagem **Você está cuidando do Silo X**, com o texto "Quem mais receber o aviso vai ver o seu nome.". |
| **Resolvido** | Aparece no lugar de **Vou cuidar** quando o aviso está em tratamento. Abre a janela **Marcar como resolvido**. |
| **Ver no silo** | Abre a tela do silo já com o ponto do aviso escolhido (`/dashboard/silos/<silo>?ponto=<ponto>`). Veja [Tela do silo](03-silo.md). |
| 3 pontinhos (**Mais ações do Silo X**) | Abre o menu com as ações menos usadas. Veja a tabela abaixo. |
| Setinha para baixo | **Abrir os detalhes** ou **Fechar os detalhes**. Faz o mesmo que clicar no título. |

Aviso resolvido não tem botão principal: só **Ver no silo**, os 3 pontinhos e a setinha.

### Menu de 3 pontinhos

O menu tem o nome do silo no topo. É o mesmo menu do silo usado nas outras telas, com dois itens a mais que dependem do aviso.

| Item | O que faz |
| --- | --- |
| **Marcar aviso como visto** | Só aparece em aviso aberto. Marca que alguém já olhou, sem assumir. O selo vira **Visto** e o aviso continua na aba **Abertos**. Mensagem: **Aviso visto no Silo X**, "Os outros contatos veem que alguém já olhou.". |
| **Reabrir aviso** | Só aparece em aviso resolvido que ainda acontece. Volta o aviso para aberto. Mensagem: **Aviso reaberto no Silo X**. |
| **Atualizar estado e nível** | Abre a janela **Atualizar Silo X**, para mudar o estado (armazenando, movimentando, vazio, expurgo, manutenção), o nível do grão e a aeração. O estado e o nível mudam o que gera aviso. Detalhes em [Tela do silo](03-silo.md). |
| **Marcar aeração ligada** ou **Marcar aeração desligada** | Anota no sistema que a aeração foi ligada ou desligada. É só um registro: a plataforma não liga motor nenhum. Fica no diário do silo. |
| **Aeração bloqueada no expurgo** | Aparece no lugar do item acima, desativado, quando o silo está em expurgo. Aeração e expurgo não andam juntos: o ar espalha o gás e estraga o tratamento. |
| **Planejar carga deste silo** | Abre a [Expedição](06-expedicao.md) com a janela de carga nova já no silo. |
| **Registrar entrada ou saída** | Abre o [Estoque](05-estoque.md) com a janela **Registrar movimento** já no silo. |
| **Copiar aviso** | Copia um texto pronto para colar numa conversa: silo, grão, nível, o aviso, o detalhe e os passos de **O que fazer**. Mensagem: **Aviso copiado**, "Cole na conversa de quem vai cuidar.". Se o navegador bloquear: **O navegador não deixou copiar.** |
| **Baixar leituras** | Baixa uma planilha CSV com todos os pontos do silo: **Cabo**, **Altura (m)**, **Agora (°C)**, **Há 24 h (°C)**, **Há 7 dias (°C)**, **Umidade (%)**, **CO₂ (ppm)** e **Situação**. |

### O que aparece com o cartão aberto

Só um cartão fica aberto por vez. Ao entrar na tela, o primeiro da lista já vem aberto. Clicar no cartão aberto fecha. Abrir outro fecha o anterior.

O cartão aberto mostra até três blocos.

**O que fazer**

- A lista numerada de passos daquele aviso.
- Se o silo está em expurgo, um aviso em destaque no topo: **Em expurgo: NÃO ENTRAR no silo.**
- Em aviso antigo do histórico, no lugar dos passos: **Nada pendente neste aviso.** e a linha **Aberto em** (data e hora), **resolvido em** (data e hora).
- Quando alguém já mexeu no aviso, uma caixa com **Visto**, **Em tratamento** ou **Resolvido**, a data e a hora, e a anotação do que foi feito, se houver.
- Em aviso resolvido que ainda acontece: **O sensor ainda marca o problema. Se precisar, reabra nos 3 pontinhos.**

Os passos mudam conforme o aviso:

| Situação | Passos mostrados |
| --- | --- |
| Temperatura, nível Atenção | 1. Acompanhe este ponto nas próximas 24 h. 2. Ligue a aeração se o ar de fora estiver mais frio que o grão. |
| Temperatura, nível Crítico | 1. Avise o responsável técnico agora. 2. Ligue a aeração se o ar de fora estiver mais frio que o grão. 3. Não entre no silo. |
| Temperatura com o silo em expurgo | 1. Avise o responsável pelo expurgo agora. 2. Não ligue a aeração até ele liberar. 3. Não entre no silo. |
| Sensor parou de enviar, com outros sensores enviando | 1. Chame o suporte: os outros sensores estão enviando. 2. Enquanto isso, este ponto não gera aviso de temperatura. |
| Sensor parou de enviar, sem nenhum sensor enviando | 1. Veja se a central está ligada. 2. Enquanto isso, este ponto não gera aviso de temperatura. |
| Sensor ainda sem leitura | Chame o suporte: os outros sensores estão enviando. |
| Silo ainda sem leitura | 1. Veja se a central está ligada. 2. Confira a chave do silo em Configurações, na aba Conexão. |
| Leitura estranha em um ponto | 1. Confira o grão nesse ponto por outro meio. 2. Chame o suporte. |
| Sem medição do grão | 1. Confira o nível informado. 2. Vistorie o grão por fora, sem entrar no silo. |

Durante o expurgo a aeração nunca é sugerida. A regra é fixa no sistema.

**Onde fica**

O desenho do silo em corte, com os cabos e os pontos, e o ponto do aviso destacado com contorno forte. O título mostra o lugar, por exemplo **Onde fica · cabo Centro, 3 m**. Quando o aviso não é de um ponto, o título é **Onde fica · corte do silo agora**.

**Últimos 14 dias**

O gráfico da temperatura daquele ponto nos últimos 14 dias, com uma leitura a cada 12 horas. As linhas tracejadas marcam os limites do grão (por exemplo **atenção 25°** e **crítico 35°**) quando cabem na escala. Passar o mouse mostra o valor de cada momento.

Este bloco só aparece quando o ponto tem leitura válida. Em aviso de sensor sem sinal ou de leitura estranha ele não aparece e o bloco **Onde fica** ocupa o espaço.

## Como um aviso anda

```
aberto  ->  visto (opcional)  ->  em tratamento  ->  resolvido
```

| De | Para | Como |
| --- | --- | --- |
| Aberto | Visto | 3 pontinhos, **Marcar aviso como visto**. O aviso continua na aba **Abertos**, com o selo **Visto**. |
| Aberto ou visto | Em tratamento | Botão **Vou cuidar**. O aviso vai para a aba **Em tratamento**, com o selo **Você está cuidando**. |
| Em tratamento | Resolvido | Botão **Resolvido** e depois **Resolvido** na janela. O aviso vai para a aba **Resolvidos**. |
| Resolvido | Em tratamento | Botão **Desfazer**, na mensagem que aparece logo depois de resolver. |
| Resolvido | Aberto | 3 pontinhos, **Reabrir aviso**. Só existe enquanto o sensor ainda marca o problema. |

Quando o cartão que você abriu muda de situação, a tela troca de aba junto, para você não perder o aviso de vista.

Cada passo fica no diário do silo, com a hora e quem fez: "Viu o aviso", "Assumiu o aviso", "Aviso resolvido" (com a anotação) e "Aviso reaberto".

### Janela "Marcar como resolvido"

Abre ao apertar **Resolvido** num aviso em tratamento. O texto de cima diz o aviso, o silo e lembra: **O que foi feito fica no diário do silo e no relatório.**

| Campo | O que é | Regras |
| --- | --- | --- |
| **O que foi feito** | Anotação livre do que resolveu o problema. A dica embaixo dá um exemplo de anotação, com as horas de aeração e a temperatura a que o ponto voltou. | Opcional. Texto livre, sem limite de tamanho no formulário. Espaços no começo e no fim são cortados. |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha a janela sem mudar nada. |
| **Resolvido** | Marca o aviso como resolvido e fecha a janela. |

O que acontece ao salvar:

1. O aviso passa para resolvido, com a data, a hora e a anotação.
2. Uma cópia do aviso vai para o histórico de avisos antigos (título, detalhe, nível, ponto, quando abriu, quando resolveu e a anotação). Assim ele não some quando o sensor volta ao normal. O histórico guarda os 200 avisos mais recentes.
3. O diário do silo ganha a linha "Aviso resolvido", com a anotação.
4. Aparece a mensagem **Aviso resolvido no Silo X**, com o botão **Desfazer**. Se o sensor ainda marca o problema, a mensagem avisa: "O sensor ainda marca o problema: se voltar, o aviso reabre em Alertas.".

### Desfazer

O botão **Desfazer** fica na mensagem que aparece depois de resolver, por alguns segundos. Ele devolve o aviso à situação anterior (em tratamento, com a anotação que tinha) e tira a cópia do histórico.

### Resolvido, mas ainda acontece

Marcar como resolvido não muda a leitura do sensor. Enquanto a regra continuar disparando naquele ponto:

- O aviso fica na aba **Resolvidos** com o selo **Ainda acontece**.
- O cartão aberto mostra **O sensor ainda marca o problema. Se precisar, reabra nos 3 pontinhos.**
- O menu de 3 pontinhos ganha **Reabrir aviso**.

No código de hoje o aviso não volta sozinho para **Abertos**: quem reabre é a pessoa, pelo menu. Quando o sensor volta ao normal, o aviso continua em **Resolvidos** como registro do histórico, sem os passos.

## Resolvidos há pouco

Painel no fim da tela, nas abas **Abertos** e **Em tratamento**. Mostra os 3 avisos resolvidos mais recentes (respeitando o filtro de silo), cada um com o título, o silo, a anotação do que foi feito e há quanto tempo foi resolvido.

| Botão ou controle | O que faz |
| --- | --- |
| Clique numa linha | Troca para a aba **Resolvidos**, abre aquele aviso e sobe a tela para o topo. |

O painel some quando não há nenhum resolvido e também quando você já está na aba **Resolvidos**.

## Quem é avisado, nesta ordem

Painel que mostra a lista de contatos da fazenda, numerada na ordem em que são avisados. A ordem é a mesma para todos os silos. Cada linha mostra o nome e os canais daquele contato: **WhatsApp**, **SMS**, **Ligação** ou **E-mail**. Quem só recebe em horário de dia tem a marca **só de dia**.

No rodapé do painel: **Se ninguém marcar "Vi" ou "Vou cuidar", o aviso crítico passa para o próximo da lista.**

| Botão ou controle | O que faz |
| --- | --- |
| **Mudar** | Abre [Configurações](11-configuracoes.md) na aba de avisos (`/dashboard/settings?aba=avisos`), onde se muda a lista, a ordem e os canais. |

Na fazenda de exemplo (Fazenda Santa Luzia) a lista tem três contatos: o dono, o operador e a agrônoma responsável, esta última só de dia.

Como o aviso sai de verdade (WhatsApp, SMS, ligação, e-mail) está em [Servidor e central](16-servidor-e-central.md).

## Paginação

A lista mostra 8 avisos por página. Com 8 ou menos, a paginação não aparece.

| Botão ou controle | O que faz |
| --- | --- |
| Texto à esquerda | Diz quais avisos estão na página e o total (por exemplo, do 1 ao 8 de 20 avisos). |
| Seta para a esquerda | **Página anterior**. Fica apagada na primeira página. |
| Números | Vão direto para a página. Com mais de 7 páginas, aparecem a primeira, a última e as vizinhas da atual, com reticências no meio. |
| Seta para a direita | **Próxima página**. Fica apagada na última página. |

## O endereço com `?aviso=`

O sininho, o Início e a notificação do aparelho abrem um aviso pelo endereço, por exemplo `/dashboard/alerts?aviso=silo-e%2Fsilo-e-c3-p2`.

Ao abrir assim, a tela:

1. Vai para a aba em que o aviso está (aberto, em tratamento ou resolvido).
2. Volta o filtro de silo para **Todos os silos**.
3. Abre o cartão daquele aviso.

Funciona também com a tela já aberta: clicar em outro aviso no sininho troca o cartão aberto. Se a chave não existir mais, a tela abre normal, na aba **Abertos**.

O cartão só abre sozinho se o aviso estiver na primeira página da aba. Se estiver em outra página, a aba certa abre, mas é preciso ir até a página dele.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Aba **Abertos** vazia | **Nenhum aviso aberto**. "Continue com as vistorias de rotina: um foco longe dos cabos pode não aparecer." |
| Aba **Em tratamento** vazia | **Ninguém cuidando de nada agora**. "Quando alguém apertar "Vou cuidar", o aviso vem para cá." |
| Aba **Resolvidos** vazia | **Nada resolvido ainda**. "Os avisos marcados como resolvidos ficam aqui, com o que foi feito." |
| Carregando | Enquanto a tela é baixada, aparece o desenho cinza de uma tela (cabeçalho, números e painéis). |
| Erro | **Algo deu errado nesta tela**, com o botão **Tentar de novo**. O resto da plataforma continua funcionando. |
| Ponto sem leitura | O cartão mostra **Grão** no lugar de **Agora** e o gráfico **Últimos 14 dias** não aparece. Se o gráfico não tiver nenhum valor, mostra **Sem temperatura neste ponto.** |
| Silo ou sensor que nunca enviou | Vira aviso: **Silo ainda sem leitura** ou **Sensor ainda sem leitura**. O tempo mostra "desde a instalação". |
| Fazenda nova, sem silos | As três abas ficam vazias e o filtro de silo só tem **Todos os silos**. |

## Quem pode fazer o quê

A tela mostra os mesmos botões para todos os papéis. A diferença está no banco de dados:

| Papel | O que consegue |
| --- | --- |
| Dono | Vê tudo e muda tudo: marcar como visto, assumir, resolver, reabrir, mudar estado, nível e aeração. |
| Funcionário | O mesmo que o dono nesta tela. |
| Técnico | Só olha. O banco não aceita gravação do técnico nos dados da fazenda. Se ele apertar um botão, a mudança aparece só no navegador dele, não vai para o banco, e o selo do topo passa a mostrar um erro de gravação, como **Sua conta não tem permissão para isso nesta fazenda.** |

No modo de exemplo (sem banco configurado) não há papéis: tudo fica guardado só no navegador.

## No celular e no tablet

![Tela Alertas no celular](img/plataforma-celular-05-alertas.webp)

- O cartão empilha: primeiro o ícone, o título e os selos. Embaixo, **Agora** (ou **Grão**) e o selo de nível, lado a lado. Por último, a linha de botões.
- Os botões **Vou cuidar** e **Ver no silo** ficam um pouco mais estreitos, mas continuam com texto. Os 3 pontinhos e a setinha continuam como ícones.
- No cartão aberto, os blocos **O que fazer**, **Onde fica** e **Últimos 14 dias** ficam um embaixo do outro. No tablet deitado e em telas médias, **O que fazer** e **Onde fica** ficam lado a lado e o gráfico vai para a linha de baixo. Só em tela grande os três ficam na mesma linha.
- As abas de situação rolam de lado se não couberem. O filtro de silo ocupa a largura toda no celular.
- Os painéis **Resolvidos há pouco** e **Quem é avisado, nesta ordem** ficam lado a lado só em tela grande. No celular, um embaixo do outro.
- O menu lateral some: a tela é aberta pelo item **Alertas** da barra de baixo.

## Por dentro

| Assunto | Onde está |
| --- | --- |
| Tela | `src/pages/AlertsPage.tsx` (cartão, detalhe, painéis **Resolvidos há pouco** e **Quem é avisado, nesta ordem**) |
| Botões de etapa e janela de resolver | `src/components/alerts/CareButton.tsx` (`CareButton`, `markSeen`, `reopenAlert`) |
| Menu de 3 pontinhos | `src/components/silo/SiloMenu.tsx`, sobre `src/components/app/MoreMenu.tsx` |
| Desenho do silo e gráfico | `src/components/silo/SiloDiagram.tsx`, `src/components/silo/TrendChart.tsx` |
| Montagem da lista | `src/lib/alerts.ts`: `buildAlerts` junta os avisos que as regras geram agora com os avisos antigos, e `useAlerts` entrega a lista para a tela |
| Regras | `src/lib/siloRules.ts`: `evaluatePoint`, `evaluateSilo`, `describe`, `actionsFor`. Limites padrão em `LIMITS` |
| Avisos antigos | `src/lib/pastAlerts.ts`: store `past-alerts`, no máximo 200 itens |
| Situação de cada aviso | `src/lib/siloStore.ts`: `setCare` grava em `care[chave]` dentro do store `silos`, com `status`, `at` e `note` |
| Diário | `src/lib/journal.ts`: store `journal`, linhas do tipo `alerta` |
| Contatos | `src/lib/settingsStore.ts`: `contacts`, dentro do store `settings` |
| Paginação | `src/components/app/Pager.tsx` |

De onde vêm os dados:

- Os avisos abertos não ficam guardados em lugar nenhum: são recalculados a cada vez, a partir das leituras e do estado de cada silo. O que fica guardado é o que as pessoas fizeram (visto, em tratamento, resolvido) e a cópia dos resolvidos.
- A chave de um aviso é `alertKey(siloId, pointId)`: `silo/ponto` ou `silo/geral`.
- No modo de exemplo, os stores `silos`, `past-alerts`, `journal` e `settings` ficam no `localStorage` do navegador, com o prefixo `agromonitor_demo_`.
- Com o banco ligado, cada store é um documento JSON na tabela `farm_state` do Supabase (uma linha por fazenda e por chave), sincronizado por `src/lib/backend/sync.ts` e recebido em tempo real quando outra pessoa grava. Fazenda nova começa sem avisos antigos.
- As leituras de temperatura vêm da tabela `readings`, gravada só pela função `ingest`. Veja [Banco de dados](15-banco-de-dados.md).

[Voltar ao índice](Home.md)
