# Expedição

A tela Expedição organiza a saída do grão: o que sai hoje, com quem vai e quanto ainda falta entregar em cada venda.
Ela junta três coisas: os **contratos** dizem o que falta, as **cargas** dizem quando sai e os **motoristas** dizem quem leva.

## Como chegar

- Menu lateral, grupo **Operação**, item **Expedição**. Veja [Navegação](01-navegacao.md).
- Endereço: `/dashboard/shipping`.
- Busca geral: digite "Expedição" para abrir a tela, "Rota das cargas" para abrir direto no mapa, ou o código de uma carga (por exemplo C-1046) para ir até ela. O nome de um motorista ou de um comprador também leva para esta tela.
- De outras telas:
  - No [Silo](03-silo.md), menu de 3 pontinhos, item **Planejar carga deste silo**: abre a Expedição já com a janela **Nova carga** e o silo escolhido.
  - No [Calendário](08-calendario.md), cada carga da agenda leva para a Expedição. O menu da página tem **Ver cargas na expedição**.
  - No [Estoque](05-estoque.md), cada saída feita por carga tem um link para a carga. O menu da página tem **Ir para a expedição**.
  - No [Início](02-inicio.md), as cargas do dia levam para a Expedição.

Atalhos pelo endereço (a tela lê e depois limpa o endereço):

| Endereço | O que acontece |
| --- | --- |
| `/dashboard/shipping?novo=1` | Abre a janela **Nova carga**. |
| `/dashboard/shipping?novo=1&silo=silo-e` | Abre **Nova carga** com o silo já escolhido. Se houver contrato aberto do mesmo grão, ele também vem escolhido. |
| `/dashboard/shipping?carga=C-1046` | Troca o período para **Todas**, rola até a carga e deixa a linha destacada por 6 segundos. Se a carga for de um dia que já passou, abre na visualização **Lista**. |
| `/dashboard/shipping?ver=rota` | Abre na visualização **Rota** (o mapa). |
| `/dashboard/shipping?ver=rota&carga=C-1046` | Abre o mapa já centrado no caminhão dessa carga. |

![Tela Expedição no computador](img/plataforma-computador-07-expedicao.webp)

## Cabeçalho da página

Mostra o título **Expedição** e uma linha de resumo: quantas cargas há hoje e quantas toneladas ainda faltam carregar nos contratos. O formato é "N cargas hoje · X t ainda a carregar nos contratos".

| Botão ou controle | O que faz |
| --- | --- |
| **Nova carga** | Abre a janela **Nova carga** em branco. É a ação principal da tela. |
| **Novo motorista** | Abre a janela **Novo motorista**. |
| 3 pontinhos, **Novo contrato** | Abre a janela **Novo contrato**. |
| 3 pontinhos, **Ver no calendário** | Vai para o [Calendário](08-calendario.md). |
| 3 pontinhos, **Ver estoque** | Vai para o [Estoque](05-estoque.md). |
| 3 pontinhos, **Baixar planilha de cargas** | Baixa o arquivo `cargas-AAAA-MM-DD.csv` com todas as cargas. Veja "Planilha de cargas" mais abaixo. |

## Cartões de resumo

São cinco cartões, logo abaixo do título. Eles não mudam com os filtros: sempre olham para todas as cargas.

| Cartão | Número | Como é calculado | Linha de baixo |
| --- | --- | --- | --- |
| **Cargas hoje** | Quantidade de cargas | Cargas com o dia de hoje, menos as canceladas. As já entregues hoje entram na conta. | Soma das toneladas planejadas dessas cargas, com "t marcadas". Sem carga: "nenhuma marcada". |
| **Em viagem agora** | Quantidade de cargas | Cargas com a situação **Em viagem**, de qualquer dia. | "N com posição ao vivo": cargas carregando ou em viagem que mandaram posição nos últimos 30 minutos. Sem viagem: "ninguém na estrada". |
| **A carregar** | Toneladas | Soma do que falta entregar em todos os contratos. Em cada contrato: total vendido menos o que já foi entregue (nunca abaixo de zero). | "em N contratos abertos": contratos em que ainda falta entregar. |
| **Motoristas livres hoje** | "N de M" | N é quem pode carregar hoje. M é o total de motoristas cadastrados. Veja a regra de "livre" abaixo. | "X t possíveis no dia": soma do que os livres ainda conseguem levar hoje. Sem ninguém: "ninguém disponível". |
| **Próximo prazo** | Dias | Entre os contratos em que ainda falta entregar, o de prazo mais próximo. Mostra os dias que faltam, "hoje" no dia do prazo, ou "venceu há N d" se já passou. Sem contrato aberto, mostra um traço. | Nome do comprador e "falta X t". Sem contrato: "nenhum contrato aberto". |

O cartão **Próximo prazo** ganha um filete colorido quando pede atenção: amarelo se faltam menos de 7 dias e ainda há toneladas sem carga marcada, vermelho se o prazo já venceu e ainda há toneladas sem carga marcada.

### Quando um motorista está "livre"

A mesma regra vale para o cartão, para o painel **Motoristas** e para a sugestão "Quem leva mais" das janelas. Um motorista está livre num dia quando as três coisas são verdade:

1. Ele não está fora: o campo **Fora até** do cadastro está vazio ou é anterior ao dia.
2. A CNH não está vencida (comparada com a data de hoje).
3. Ainda cabe viagem no dia. A conta: um dia de trabalho tem 12 horas. Viagens que cabem = 12 dividido pelo **Ciclo de uma viagem (h)** do motorista, arredondado para baixo, com mínimo de 1. Desse número saem as cargas abertas que ele já tem naquele dia.

Toneladas que ele ainda leva no dia = viagens que sobram × capacidade do caminhão.

Exemplo: um Truck de 14 t com ciclo de 4 h faz 3 viagens por dia. Com uma carga já marcada, sobram 2 viagens, ou 28 t.

## Barra de filtros

Fica acima da lista de cargas. Os filtros valem para as três visualizações (**Por dia**, **Lista** e **Rota**).

| Botão ou controle | O que faz |
| --- | --- |
| **Hoje** | Mostra só as cargas de hoje. |
| **Amanhã** | Mostra só as cargas de amanhã. |
| **7 dias** | Mostra as cargas de hoje até daqui a 6 dias. É o que vem marcado ao abrir a tela. |
| **Todas** | Mostra todas as cargas, inclusive as antigas e as de depois de 7 dias. |
| Caixa de silo | **Todos os silos** ou um silo. Cada opção mostra o nome e o grão (exemplo: "Silo E · Soja"). |
| Caixa de motorista | **Todos os motoristas**, **Sem motorista** (cargas sem ninguém definido) ou um motorista pelo nome. |
| **Por dia** | Visualização em blocos, um por dia. É a que vem marcada. |
| **Lista** | Visualização em tabela, com todas as cargas do filtro. |
| **Rota** | Visualização com o mapa e as cargas na estrada. |

## Visualização Por dia

Mostra um bloco para cada dia, de hoje até daqui a 6 dias. Só aparecem os dias que têm carga. O bloco de hoje aparece sempre.

Em cada bloco:

- Título: **Hoje**, **Amanhã** ou o dia da semana com a data.
- À direita: quantas cargas e quantas toneladas planejadas (sem contar as canceladas), ou "sem carga". No computador aparece também "N sem motorista" quando há carga aberta sem motorista.
- Dentro do bloco, as cargas da manhã vêm antes das da tarde.

Se o filtro traz cargas de fora desses 7 dias (por exemplo com **Todas**), aparece no fim um aviso: "N cargas fora destes 7 dias." com o link **Ver na lista**, que troca para a visualização **Lista**.

### A linha de uma carga

| Parte | O que mostra |
| --- | --- |
| Turno | **Manhã** ou **Tarde**. |
| Código | O número da carga, no formato C-1046. É dado pelo sistema, em sequência. |
| Silo → comprador | De qual silo sai e para qual comprador vai (o comprador é o do contrato). |
| Toneladas | As toneladas planejadas. Depois de entregue, mostra o peso líquido do ticket, com a palavra "líquido". |
| Ticket | Depois de entregue, "ticket" e o número. |
| Motorista e veículo | Nome do motorista, tipo do caminhão e placa. |
| Selo **Sem motorista** | Aparece em amarelo quando a carga aberta não tem motorista. |
| Recado | O recado para o motorista, se houver. Some depois da entrega. |
| Aviso | Um selo amarelo com o motivo pelo qual a carga pede atenção. Veja "Avisos da carga". |
| Situação | Selo colorido com a situação atual. |
| Botão de avançar | Leva a carga para a próxima etapa. Some quando a carga está entregue ou cancelada. |
| 3 pontinhos | Menu **Mais ações** da carga. |

Uma carga cancelada fica apagada e com o texto riscado.

### As etapas da carga e o botão de avançar

A carga anda sempre nesta ordem. O botão muda de nome conforme a etapa.

| Situação atual | Cor do selo | Botão que aparece | O que o botão faz |
| --- | --- | --- | --- |
| **Planejada** | Cinza azulado | **Chegou** | O caminhão chegou à fazenda. A carga passa para **Aguardando**. |
| **Aguardando** | Azul | **Carregar** | Começou o carregamento. A carga passa para **Carregando**. |
| **Carregando** | Amarelo | **Saiu** | O caminhão saiu carregado. A carga passa para **Em viagem**. |
| **Em viagem** | Verde-água | **Entregue** | Abre a janela **Entregar carga**, para digitar o ticket da balança. Ao confirmar, a carga passa para **Entregue**. |
| **Entregue** | Verde | Nenhum | A carga está fechada. |
| **Cancelada** | Cinza | Nenhum | A carga saiu da conta dos contratos. |

O que cada passo muda no sistema:

- A situação da carga muda na hora, em todas as visualizações.
- Aparece um aviso na tela, como "Carga C-1048: carregando", com as toneladas, o silo e o comprador.
- Entra uma linha no diário do silo, do tipo **Carga** (exemplo: "Carga C-1048: carregando").
- Com o banco ligado, o link do motorista é regravado, e a página dele passa a mostrar a etapa nova. Veja [Área do motorista](07-area-do-motorista.md).
- Só o passo **Entregue** mexe no estoque e no saldo do contrato. Veja "O que a entrega faz".

O motorista também pode avançar a carga pelo link dele. Cada toque dele muda a situação aqui:

| O motorista marcou | A carga na Expedição fica |
| --- | --- |
| "Estou a caminho" | **Aguardando** |
| "Comecei a carregar" | **Carregando** |
| "Carreguei, saindo", "Na estrada" ou "Chegando, descarregando" | **Em viagem** |
| "Entreguei" | **Entregue** (com o número do ticket e o peso líquido que ele informou) |

A marcação do motorista só avança a carga. Se a fazenda já marcou uma etapa mais adiante, o toque do motorista não volta a situação.

### Menu de 3 pontinhos da carga

Na visualização **Por dia**, o menu tem estes itens:

| Item | O que faz |
| --- | --- |
| **Editar carga** | Abre a janela **Editar carga** com os dados atuais. |
| **Definir motorista** ou **Trocar motorista** | Abre a janela para escolher quem leva. O nome é **Definir motorista** quando a carga está sem motorista. Fica desligado em carga entregue ou cancelada. |
| **Ver silo** | Vai para a tela do [Silo](03-silo.md) de onde a carga sai. |
| **Copiar link do motorista** | Copia o endereço da página do motorista dessa carga. Aparece o aviso "Link copiado". Se o navegador não deixar copiar, abre uma caixinha com o link para copiar à mão. Desligado em carga entregue ou cancelada. |
| **Mandar link por WhatsApp** | Abre o WhatsApp com uma mensagem pronta para o telefone do motorista, com o link. Se a carga não tem motorista, abre o WhatsApp para você escolher o contato. Desligado em carga entregue ou cancelada. |
| **Ver rota** | Troca para a visualização **Rota**, com o período em **Todas** e o mapa centrado nessa carga. |
| **Cancelar carga** (em vermelho) | Cancela a carga na hora, sem pedir confirmação. Só aparece em carga que não foi entregue nem cancelada. |

A mensagem do WhatsApp é esta: "Olá, (primeiro nome)! Sua carga C-1046 (Silo E → Cooperativa Vale Verde) está marcada. Abra este link para marcar as etapas e a fazenda acompanhar: (link)".

Ao cancelar:

- A carga fica com a situação **Cancelada**, apagada e riscada.
- Aparece o aviso "Carga C-1046 cancelada", com o texto "O saldo do contrato volta a aparecer como falta marcar."
- As toneladas dela voltam para a parte **Sem carga** do contrato.
- Entra a linha "Carga C-1046 cancelada" no diário do silo.
- A carga some do calendário.
- Não há botão para reativar uma carga cancelada. Se foi engano, planeje outra carga.

O menu não tem um item separado para o ticket da balança. O ticket é digitado na janela **Entregar carga**, que abre pelo botão **Entregue**.

### Avisos da carga

O selo amarelo de aviso aparece em cargas abertas (nem entregues, nem canceladas). O sistema mostra só o primeiro motivo que valer, nesta ordem:

| Aviso | Quando aparece |
| --- | --- |
| "Silo E em carência de expurgo até 02/01: não expedir" | Existe no calendário um evento de expurgo desse silo, ainda não concluído, e o dia da carga cai dentro do período de carência. |
| "48 t passam da capacidade do Carreta (30 t)" | As toneladas planejadas são maiores que a capacidade do caminhão do motorista. |
| "CNH de (nome) vencida" | A CNH do motorista vence antes do dia da carga. |
| **Sem motorista** | A carga está aberta e sem motorista. |
| "Mais do que o silo comporta" | As toneladas planejadas são maiores que a capacidade total do silo. |

### O aviso de carência de expurgo

Depois de um expurgo, o grão fica em carência: não pode sair até o fim do prazo. A Expedição lê isso do [Calendário](08-calendario.md): vale o evento do tipo expurgo, do mesmo silo, que ainda não foi marcado como concluído, do dia do evento até a data final da carência.

- Na janela **Nova carga** (e ao editar), escolher um silo em carência naquele dia mostra em vermelho "Em carência de expurgo até dd/mm: não expedir." e o botão de salvar fica desligado. Não dá para planejar a carga nesse dia.
- Numa carga que já existia, o aviso aparece como selo amarelo na linha. O aviso não trava os botões de etapa: quem decide não carregar é a pessoa. Respeite o aviso.

## Visualização Lista

![Visualização Lista da Expedição](img/extra-expedicao-lista.webp)

Mostra todas as cargas do filtro numa tabela, da mais recente para a mais antiga (no mesmo dia, a da tarde vem antes). São 10 cargas por página.

| Coluna | O que mostra |
| --- | --- |
| **Dia** | **Hoje**, **Amanhã**, **Ontem** ou a data, e embaixo o turno. |
| **Silo** | O silo de onde sai. |
| **Destino** | O comprador e, embaixo, o código da carga. |
| **Toneladas** | As toneladas planejadas, ou o peso líquido do ticket ("t líq.") depois de entregue. |
| **Motorista** | Nome e, embaixo, caminhão e placa. Um triângulo amarelo aparece antes do nome quando a carga tem aviso. Sem motorista, mostra "Sem motorista". |
| **Situação** | O selo colorido da situação. |
| **Ticket** | O número do ticket da balança, ou um traço se ainda não foi entregue. |
| Ações | Menu de 3 pontinhos e uma seta. |

| Botão ou controle | O que faz |
| --- | --- |
| Clicar na linha | Abre a janela **Editar carga**. |
| 3 pontinhos, **Editar carga** | Abre a janela **Editar carga**. |
| 3 pontinhos, **Ver silo** | Vai para a tela do silo. |
| 3 pontinhos, **Copiar link do motorista** | Copia o link do motorista. Desligado em carga entregue ou cancelada. |
| 3 pontinhos, **Mandar link por WhatsApp** | Abre o WhatsApp com a mensagem pronta. Desligado em carga entregue ou cancelada. |
| 3 pontinhos, **Ver rota** | Abre o mapa centrado na carga. |
| Paginação | Setas e números no rodapé, com "1–10 de N cargas". Só aparece com mais de 10 cargas. |

Na **Lista** não há botão de avançar etapa nem **Cancelar carga**. Para isso, use a visualização **Por dia**.

## Visualização Rota

![Visualização Rota, com o mapa e as cargas na estrada](img/plataforma-computador-08-expedicao-rota.webp)

Mostra um mapa com a fazenda, os destinos e os caminhões, e ao lado o painel **Cargas na estrada**. Entram aqui só as cargas com a situação **Carregando** ou **Em viagem** que passam pelos filtros da barra. Se uma carga na estrada não aparece, confira o período (use **Todas**).

### O mapa "Onde está cada carga"

De onde vem a posição: do celular do motorista. Ele abre o link da carga, toca em **Compartilhar minha posição** e, enquanto a página fica aberta, o celular envia a posição a cada 30 segundos ou a cada 200 metros. Veja [Área do motorista](07-area-do-motorista.md). O AgroMonitor não usa rastreador no caminhão.

| Marcador | O que é |
| --- | --- |
| Círculo verde com uma casa | A fazenda. A posição vem de [Configurações](11-configuracoes.md), na parte da fazenda. Se ainda não foi marcada, o mapa usa um ponto padrão. |
| Círculo cinza com um ponto | Um destino: o local de descarga de um contrato que tem carga na estrada. Só aparece se o contrato tiver coordenadas. |
| Círculo com um caminhão | Um caminhão, na última posição recebida. A cor segue a etapa: amarelo carregando, verde-água em viagem. |
| Linha colorida | O trajeto já feito por aquele caminhão, ligando as posições recebidas. |

Clicar num marcador abre um balão. No balão do caminhão aparecem: nome do motorista, código da carga, toneladas, silo e comprador, a etapa, "Última posição há X" e, quando dá para calcular, "Faltam N km · chega ~HH:MM".

Como a previsão de chegada é calculada:

- Distância: em linha reta da última posição até o destino. Não segue a estrada, então a distância real costuma ser maior.
- Velocidade: 60 km/h. Se o caminhão mandou pelo menos duas posições nos últimos 10 minutos e a média delas deu 15 km/h ou mais, usa essa média (com teto de 110 km/h).
- Sem posição ou sem coordenadas do destino, não há previsão.

| Botão ou controle | O que faz |
| --- | --- |
| Botões + e − do mapa | Aproximam e afastam. A rodinha do mouse não dá zoom, para não atrapalhar a rolagem da página. |
| Arrastar o mapa | Move o mapa. |
| Clicar num marcador | Abre o balão com os dados. |
| "atualizado há X" | Mostra há quanto tempo chegou a última novidade (posição ou etapa). O texto se refaz a cada 10 segundos. |
| Legenda | **Fazenda**, **Destino**, **Caminhão em viagem**, **Caminhão carregando**. À direita: "Ao vivo pelo link do motorista" ou "Modo exemplo". |

O mapa se ajusta sozinho para caber a fazenda, os destinos e os caminhões. Ele só refaz esse ajuste quando muda o conjunto de pontos.

### Painel "Cargas na estrada"

Uma linha por carga carregando ou em viagem. No cabeçalho, quantas são. São 6 por página.

Em cada linha:

- Círculo com caminhão na cor da etapa.
- Nome do motorista (ou "Sem motorista") e o selo da etapa. A etapa aqui é a mais detalhada, a do motorista: **Carregando**, **Saiu da fazenda**, **Na estrada**, **Chegando, descarregando**.
- Silo → comprador e as toneladas.
- "etapa às HH:MM": a hora da última etapa marcada pelo motorista.
- "posição há X", ou "sem posição ainda" se o motorista não compartilhou.
- "faltam N km · chega ~HH:MM", quando há previsão.

| Botão ou controle | O que faz |
| --- | --- |
| Clicar na linha | Centraliza o mapa nesse caminhão e aumenta o marcador dele. Só funciona se a carga já tem posição. |
| 3 pontinhos, **Copiar link do motorista** | Copia o link da carga. |
| 3 pontinhos, **Mandar link por WhatsApp** | Abre o WhatsApp com a mensagem pronta. |
| 3 pontinhos, **Ligar para (nome)** | Abre a ligação para o telefone do motorista. Só aparece se a carga tem motorista. |
| Paginação | Aparece com mais de 6 cargas. |

## Painel Motoristas

![Painel Motoristas](img/plataforma-computador-10-motoristas.webp)

Fica abaixo das cargas. Mostra a frota: um cartão por motorista. No cabeçalho, "N de M livres hoje". Os livres vêm primeiro. Depois, quem mais levou toneladas na safra. São 6 cartões por página.

Em cada cartão:

| Parte | O que mostra |
| --- | --- |
| Iniciais, nome e telefone | Os dados do cadastro. |
| Selo de hoje | **Livre** (verde), **Com carga** (azul) ou **Fora** (cinza). |
| Caminhão | Tipo, placa e "leva N t" (a capacidade). |
| CNH | "CNH até dd/mm/aaaa". Vira selo amarelo "CNH vence em N dias" quando faltam menos de 30 dias, e vermelho "CNH vencida há N dias" quando já venceu. |
| **na safra** | Toneladas levadas na safra. |
| **viagens** | Número de viagens na safra. |
| **por viagem** | Horas do ciclo de uma viagem (ida, descarga e volta). |
| Texto do rodapé | Explica a situação de hoje. |

O que significa cada selo:

| Selo | Quando aparece | Texto do rodapé |
| --- | --- | --- |
| **Livre** | O motorista pode carregar hoje (regra de "livre" explicada acima). | "N viagens cabem hoje", ou "Já tem N cargas hoje e ainda cabe outra". |
| **Com carga** | Ele tem carga hoje e não cabe mais nenhuma viagem. | "N cargas marcadas para hoje". |
| **Fora** | Ele não pode hoje: está fora ou com a CNH vencida. | O motivo: "CNH vencida", a observação do cadastro (exemplo: "Caminhão na oficina") ou "Fora até dd/mm". |

Os números **na safra** e **viagens** são valores guardados no cadastro do motorista. Um motorista novo começa com zero. A tela não soma as entregas nesses números sozinha.

| Botão ou controle | O que faz |
| --- | --- |
| **Planejar carga** | Aparece no cartão de quem está livre. Abre **Nova carga** com esse motorista escolhido e as toneladas já preenchidas com a capacidade do caminhão. |
| **WhatsApp** | Aparece no cartão de quem não está livre. Abre uma conversa no WhatsApp com o telefone do motorista. |
| 3 pontinhos, **Editar motorista** | Abre a janela **Editar (nome)**. |
| 3 pontinhos, **Planejar carga** | Só aparece para quem não está livre hoje. Serve para planejar uma carga para outro dia. |
| 3 pontinhos, **Ligar** | Abre a ligação para o telefone do motorista. |
| 3 pontinhos, **Mandar WhatsApp** | Abre uma conversa no WhatsApp. |
| Paginação | Aparece com mais de 6 motoristas, com "1–6 de N motoristas". |

Não há botão para apagar um motorista.

## Painel Contratos de venda

![Painel Contratos de venda](img/plataforma-computador-09-contratos.webp)

Fica à direita das cargas no computador de tela larga, e abaixo dos motoristas nas telas menores. Mostra a venda: um cartão por contrato. No cabeçalho, quantos estão abertos. Os contratos abertos vêm primeiro, pelo prazo mais próximo. Os já entregues ficam no fim. São 4 cartões por página.

Em cada cartão:

| Parte | O que mostra | Como é calculado |
| --- | --- | --- |
| Grão, comprador, cidade | Os dados do contrato. | |
| Anel de % | O quanto do contrato já foi entregue. A parte forte do anel é o entregue. A parte clara é o que já tem carga marcada. | Entregue ÷ total vendido × 100, até o máximo de 100%. |
| **Falta entregar** | As toneladas que faltam, e embaixo "de N t vendidas". | Total vendido menos o entregue, nunca abaixo de zero. |
| **Entregue** | Toneladas já entregues. | Soma do peso líquido do ticket das cargas entregues desse contrato. Sem ticket, vale o planejado. |
| **Marcado** | Toneladas com carga marcada e ainda não entregue. | Soma das toneladas planejadas das cargas abertas (planejada, aguardando, carregando, em viagem). |
| **Sem carga** | O que ainda não tem carga marcada. | Falta entregar menos o marcado, nunca abaixo de zero. Fica amarelo quando é maior que zero e faltam menos de 7 dias para o prazo. |
| Prazo | "Vence em N dias", "Vence hoje" ou "Venceu há N dias", e a data. | Vira selo amarelo quando faltam menos de 7 dias e ainda há toneladas sem carga. Vira selo vermelho quando o prazo já passou. |

Quando não falta mais nada, o cartão mostra o selo verde **Contrato entregue** e some a parte de baixo (as três toneladas, o prazo e o botão).

| Botão ou controle | O que faz |
| --- | --- |
| **Planejar carga** | Abre **Nova carga** com esse contrato já escolhido. |
| 3 pontinhos, **Editar contrato** | Abre a janela **Editar contrato**. |
| 3 pontinhos, **Planejar carga** | Só aparece no contrato já entregue (que não tem mais o botão no cartão). |
| Paginação | Aparece com mais de 4 contratos, com "1–4 de N contratos". |

Não há botão para apagar um contrato.

## Janela Nova carga e Editar carga

![Janela Nova carga](img/extra-expedicao-nova-carga.webp)

Quando abre:

- **Nova carga**: pelo botão **Nova carga**, pelo botão **Planejar carga** de um contrato ou de um motorista, pelo bloco vazio de hoje, ou pelo item **Planejar carga deste silo** na tela do silo.
- **Editar carga C-1046**: pelo item **Editar carga** do menu, ou clicando na linha na visualização **Lista**.

A janela tem dois lados: à esquerda os campos, à direita a lista "Quem leva mais".

| Campo | O que é | Regras |
| --- | --- | --- |
| **Contrato** | Para quem vai. Cada opção mostra comprador, grão e "falta X t". | Obrigatório. Ao trocar o contrato, se o silo escolhido for de outro grão, o campo **Silo** é limpo. |
| **Silo** | De onde sai. Cada opção mostra o silo, o grão e as toneladas que ele tem hoje. | Obrigatório. Depois de escolher o contrato, só aparecem silos com o mesmo grão. Se não houver, aparece "Nenhum silo com (grão)." Silo em carência de expurgo no dia escolhido mostra o erro em vermelho e trava o salvar. |
| **Dia** | O dia da carga. | Obrigatório. Vem com a data de hoje. |
| **Período** | **Manhã** ou **Tarde**. | Vem em **Manhã**. |
| **Toneladas** | Quanto vai na carga. | Obrigatório, maior que zero. Aceita de 0,5 em 0,5 t. Ao escolher o motorista, o campo se preenche com a capacidade do caminhão, a não ser que você já tenha digitado um valor. |
| **Recado para o motorista** | Um texto livre. Exemplo: "pegar a nota na balança". | Opcional. Aparece na página do motorista e na linha da carga. |
| Motorista (lista "Quem leva mais") | Quem leva a carga. | Opcional. A carga pode ficar sem motorista. |

A lista **Quem leva mais (dia)**:

- Mostra todos os motoristas, ordenados para o dia escolhido: primeiro quem está livre, do que leva mais toneladas no dia para o que leva menos.
- Cada linha livre tem a posição (1, 2, 3...), o nome, o motivo ("Bitrem de 37 t · 1 viagem cabe no dia") e, à direita, as toneladas que ele ainda leva no dia. Embaixo, "no dia" ou "N já marcadas".
- Avisos em amarelo na linha: "CNH vence em N dias" (menos de 30 dias) ou "X t não cabem numa viagem" (as toneladas digitadas passam da capacidade).
- Embaixo, separados pelo título "Não podem nesse dia", ficam os que não podem, apagados, com o motivo e "não pode". Não dá para escolher esses.
- Clicar num motorista escolhe. Clicar de novo no mesmo desfaz a escolha.
- O link **Deixar sem motorista** tira o motorista escolhido. Sem ninguém escolhido, aparece a palavra "opcional".
- Sem motorista cadastrado: "Nenhum motorista cadastrado." Sem ninguém livre: "Ninguém livre nesse dia."
- A regra está escrita embaixo da lista: "Ordem: quem está livre e leva mais toneladas no dia (capacidade do caminhão × viagens que cabem em 12 h)."

Ao editar uma carga que não está cancelada, aparece também a caixa **Link do motorista**, com o caminho do link e um menu de 3 pontinhos com **Copiar link do motorista**, **Mandar link por WhatsApp** e **Ver rota**.

O rodapé da janela mostra uma mensagem, a primeira que valer:

| Mensagem | Cor | Trava o salvar? |
| --- | --- | --- |
| "Silo em carência de expurgo até dd/mm: não expedir" | Vermelho | Sim |
| "X t passam da capacidade do (tipo) (N t)" | Amarelo | Não |
| "O Silo E tem só N t hoje" (as toneladas passam do que o silo tem) | Amarelo | Não |
| "Falta marcar X t para (comprador)" ou "(comprador): tudo já marcado" | Cinza | Não |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem salvar. |
| **Planejar carga** (nova) ou **Salvar carga** (edição) | Salva. Fica desligado enquanto faltar contrato, silo, toneladas ou dia, ou enquanto o silo estiver em carência. |

O que acontece ao salvar uma carga nova:

- A carga nasce com a situação **Planejada** e o próximo código da sequência (exemplo: C-1065).
- Ela ganha o código do link do motorista: 10 letras e números, sem 0, O, 1 e I, para ser fácil de ditar.
- Aparece o aviso "Carga C-1065 planejada", com as toneladas, o silo, o comprador, o dia, o turno e o motorista.
- Entra a linha "Carga C-1065 planejada: 37 t para (comprador)" no diário do silo.
- A carga passa a aparecer no [Calendário](08-calendario.md), no dia dela, como um item do tipo **Carga**.
- As toneladas entram na parte **Marcado** do contrato.
- Com o banco ligado, o link do motorista é publicado.
- O estoque não muda. Ele só muda na entrega.

O que acontece ao salvar uma edição:

- Mudam o contrato, o silo, o dia, o turno, as toneladas, o motorista e o recado.
- A situação da carga não muda por aqui.
- Aparece o aviso "Carga C-1046 atualizada".
- Com o banco ligado, o link do motorista é regravado com os dados novos.
- Como diz a própria janela: "Mudar dia, silo ou motorista não altera o que já foi entregue." A saída de estoque de uma carga entregue não é refeita.

## Janela Quem leva a carga (definir ou trocar motorista)

Quando abre: pelo item **Definir motorista** ou **Trocar motorista** do menu da carga.

Mostra o título "Quem leva a carga C-1051", a linha "37 t do Silo E, (dia). Quem está livre vem primeiro." e a mesma lista "Quem leva mais", calculada para o dia da carga.

| Campo | O que é | Regras |
| --- | --- | --- |
| Motorista | Lista de motoristas do dia. | Clique para escolher. Clique de novo no escolhido para deixar a carga sem motorista. Quem não pode no dia não dá para escolher. |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem mudar. |
| **Definir motorista** ou **Trocar motorista** | Salva a escolha. Fica desligado enquanto a escolha for igual à atual. |

Se você tirar o motorista de uma carga que tinha, o rodapé avisa: "Sem motorista: a carga continua marcada, mas ninguém leva."

Ao salvar: só o motorista muda. As toneladas ficam como estavam. Aparece o aviso "Carga C-1051: (nome)" ou "Carga C-1051: sem motorista". Com o banco ligado, o link do motorista é regravado com o nome e o caminhão novos.

## Janela Entregar carga (ticket da balança)

Quando abre: pelo botão **Entregue** de uma carga **Em viagem**.

Mostra o título "Entregar carga C-1046" e a linha "Silo E → Cooperativa Vale Verde · planejado 37 t".

| Campo | O que é | Regras |
| --- | --- | --- |
| **Número do ticket** | O número impresso no ticket da balança. | Obrigatório. |
| **Peso bruto (kg)** | O caminhão carregado. | Obrigatório. Aceita de 10 em 10 kg. |
| **Tara (kg)** | O caminhão vazio. | Obrigatório. Aceita de 10 em 10 kg. Tem de ser menor que o bruto, senão aparece "A tara tem de ser menor que o bruto." |
| **Umidade (%)** | A umidade medida na balança. | Obrigatório. De 0 a 40, com uma casa decimal. |
| **Impureza (%)** | A impureza medida na balança. | Obrigatório. De 0 a 20, com uma casa decimal. |

O rodapé calcula sozinho: "Líquido 36,92 t". O peso líquido é o bruto menos a tara, em toneladas, com duas casas. Se ele for diferente do planejado em 0,05 t ou mais, aparece a diferença: "+0,5 t do planejado" ou "−0,5 t do planejado".

Se a umidade passar do valor de referência do grão, aparece um aviso amarelo: "Umidade acima do seguro para (grão) (N %): pode haver desconto no pagamento." O aviso não trava a entrega. Os valores de referência usados são: Soja 14%, Milho 14%, Trigo 13%, Feijão 14%, Arroz 13%, Café 12%. Esses limites são uma proposta e ainda serão validados por agrônomo. Vale sempre o que está no seu contrato de venda.

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem entregar. A carga continua **Em viagem**. |
| **Confirmar entrega** | Fecha a carga. Fica desligado enquanto faltar o número, o peso líquido não for maior que zero, ou faltar umidade ou impureza. |

### O que a entrega faz

Ao confirmar a entrega:

1. **Na carga**: a situação vira **Entregue** e o ticket fica guardado (número, bruto, tara, umidade e impureza). A linha passa a mostrar o peso líquido e o número do ticket.
2. **No estoque**: entra uma **saída** no silo de origem, com o peso líquido do ticket, a umidade, a impureza, o número do ticket e a anotação "Carga C-1046 para (comprador)". O silo fica com essas toneladas a menos. A saída aparece na tela de [Estoque](05-estoque.md), com link de volta para a carga.
3. **No contrato**: o peso líquido entra na parte **Entregue**. O anel de % sobe, o **Falta entregar** desce, e as toneladas saem da parte **Marcado**. Vale o líquido da balança, não o planejado.
4. **No diário do silo**: entram duas linhas. Uma do tipo **Carga** ("Carga C-1046 entregue: 36,92 t para (comprador)") e uma de estoque ("Saída de 36,92 t: Carga C-1046 para (comprador)").
5. **No calendário**: a carga passa a aparecer como concluída.
6. **Na tela**: aparece o aviso "Carga C-1046 entregue", com "36,92 t baixados do Silo E".

A mesma carga nunca baixa o estoque duas vezes. Se o motorista e a fazenda marcarem a entrega quase juntos, o sistema vê que já existe uma saída daquela carga e não cria outra.

Quando é o motorista que marca "Entreguei" pelo link, ele informa só o número do ticket e o peso líquido. A baixa no estoque usa esse peso. A umidade e a impureza ficam em zero no registro, até a fazenda conferir o ticket de papel. Veja [Área do motorista](07-area-do-motorista.md).

Depois de entregue, a carga não volta atrás por esta tela.

## Janela Novo motorista e Editar motorista

![Janela Novo motorista](img/extra-expedicao-novo-motorista.webp)

Quando abre: pelo botão **Novo motorista**, pelo painel vazio de motoristas, ou pelo item **Editar motorista** do cartão.

| Campo | O que é | Regras |
| --- | --- | --- |
| **Nome** | Nome do motorista. | Obrigatório. |
| **Telefone** | Usado nos botões de ligar e de WhatsApp. | Opcional. Para o WhatsApp funcionar, digite com DDD. O sistema põe o código do Brasil (55) sozinho. |
| **Validade da CNH** | Até quando a CNH vale. | Obrigatório. Vem com a data de daqui a um ano. |
| **Placa** | Placa do caminhão. | Obrigatório. Até 8 caracteres. É gravada em maiúsculas. |
| **Tipo de caminhão** | **Truck**, **Carreta**, **Bitrem** ou **Rodotrem**. | Vem em **Carreta**. Cada tipo sugere uma capacidade comum: Truck 14 t, Carreta 30 t, Bitrem 37 t, Rodotrem 48 t. |
| **Capacidade (t)** | Quanto o caminhão leva por viagem. | Obrigatório, maior que zero. A partir de 1 t, de 0,5 em 0,5. Ao trocar o tipo, o campo muda para a capacidade comum do tipo novo, a não ser que você tenha digitado outro valor. |
| **Ciclo de uma viagem (h)** | Horas de uma viagem completa: ida, descarga e volta. | Obrigatório, maior que zero. Vem com 8. A partir de 1 h, de 0,5 em 0,5. A dica mostra quantas viagens cabem num dia de 12 h. |
| **Fora até** | Até que dia ele não pode (viagem longa, folga, oficina). | Opcional. Enquanto a data não passar, ele aparece como **Fora**. |
| **Observação** | Um texto livre. Exemplo: "volta hoje à noite". | Opcional. Quando ele está fora, esse texto aparece como motivo. |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem salvar. |
| **Cadastrar motorista** (novo) ou **Salvar motorista** (edição) | Salva. Fica desligado enquanto faltar nome, placa, capacidade, ciclo ou validade da CNH. |

Ao salvar: aparece o aviso "Motorista cadastrado" ou "Motorista atualizado", com o nome, o tipo e a capacidade. O motorista entra no painel, nos filtros e nas sugestões. Um motorista novo começa com zero toneladas e zero viagens na safra. A capacidade e o ciclo mudam na hora a conta de quem leva mais.

## Janela Novo contrato e Editar contrato

![Janela Novo contrato](img/extra-expedicao-novo-contrato.webp)

Quando abre: pelo item **Novo contrato** do menu da página, pelo painel vazio de contratos, ou pelo item **Editar contrato** do cartão.

| Campo | O que é | Regras |
| --- | --- | --- |
| **Comprador** | Quem compra: cooperativa, cerealista, moinho. | Obrigatório. |
| **Cidade** | Cidade do comprador. Exemplo: "Uberaba, MG". | Opcional. |
| **Grão** | O grão vendido. | Escolha na lista: Soja, Milho, Trigo, Feijão, Arroz ou Café. Vem em Soja. Define quais silos aparecem na janela **Nova carga**. |
| **Total vendido (t)** | As toneladas do contrato. | Obrigatório, maior que zero. Número inteiro, a partir de 1. |
| **Prazo de entrega** | Até quando entregar. | Obrigatório. Vem com a data de daqui a 30 dias. |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem salvar. |
| **Registrar contrato** (novo) ou **Salvar contrato** (edição) | Salva. Fica desligado enquanto faltar comprador, total ou prazo. |

Ao salvar: aparece o aviso "Contrato registrado" ou "Contrato atualizado", com as toneladas, o grão e o comprador. O contrato entra no painel **Contratos de venda**, nos cartões de resumo e na lista de contratos da **Nova carga**.

A janela não tem campo para o ponto de descarga no mapa. Um contrato criado ou salvo por aqui fica sem coordenadas, e por isso o destino dele não aparece no mapa da **Rota** nem há previsão de chegada. Os contratos da fazenda de exemplo já vêm com coordenadas.

## Planilha de cargas

O item **Baixar planilha de cargas** gera um arquivo CSV que o Excel em português abre direto (colunas separadas por ponto e vírgula). O nome é `cargas-` mais a data de hoje.

- Entram todas as cargas, de todos os dias e situações, sem olhar os filtros da tela.
- A ordem é pelo dia, da mais antiga para a mais nova.
- Colunas: Carga, Dia, Período, Silo, Grão, Destino, Planejado (t), Líquido (t), Motorista, Veículo, Placa, Situação, Ticket, Umidade (%), Impureza (%), Observação.
- **Líquido (t)**, **Ticket**, **Umidade (%)** e **Impureza (%)** só vêm preenchidos nas cargas entregues com ticket.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Abrindo a tela | O esqueleto cinza da página, enquanto ela carrega. |
| Hoje sem carga (visualização **Por dia**) | No bloco de hoje: "Nenhuma carga hoje", "Aproveite para marcar o que sai nos próximos dias." e o botão **Nova carga**. No cabeçalho do bloco: "sem carga". |
| Nenhuma carga no filtro (visualização **Lista**) | "Nenhuma carga com esses filtros", "Mude o período, o silo ou o motorista." |
| Ninguém na estrada (visualização **Rota**) | No painel: "Ninguém na estrada agora", "O caminhão aparece aqui assim que o motorista abrir o link da carga e marcar a primeira etapa." O mapa mostra só a fazenda. |
| Carga na estrada sem posição | Na linha: "sem posição ainda". Embaixo do mapa: "Nenhum motorista mandou posição ainda." |
| Mapa carregando | "Carregando o mapa…" |
| Nenhum motorista | No painel: "Nenhum motorista", "Cadastre quem leva as cargas." e o botão **Novo motorista**. Nas janelas: "Nenhum motorista cadastrado." |
| Nenhum contrato | No painel: "Nenhum contrato", "Registre a venda para acompanhar o saldo a carregar." e o botão **Novo contrato**. No cartão **Próximo prazo**: um traço e "nenhum contrato aberto". |
| Modo exemplo (sem banco) | Embaixo do mapa: "Funciona neste navegador: abra o link de uma carga aqui mesmo para ver o caminhão andar." Na legenda: "Modo exemplo". |
| Ao vivo (com banco) | Embaixo do mapa: "O mapa anda conforme o motorista marca as etapas e compartilha a posição pelo link da carga." Na legenda: "Ao vivo pelo link do motorista". |
| Falha ao salvar no banco | O aviso aparece na barra de cima da plataforma, não nesta tela. As mudanças ficam guardadas neste navegador. |

No rodapé da tela há sempre a frase: "Marcar "Entregue" com o ticket da balança baixa o estoque do silo. Cargas, contratos e motoristas de exemplo."

## Quem pode fazer o quê

A tela mostra os mesmos botões para todos. Quem decide o que é aceito é o banco, quando ele está ligado.

| Papel | O que consegue |
| --- | --- |
| Dono | Tudo: cargas, etapas, entregas, motoristas, contratos e links do motorista. |
| Funcionário | O mesmo que o dono nesta tela. |
| Técnico | Só olhar. O banco aceita gravação apenas de dono e funcionário, tanto nas cargas, contratos e motoristas quanto nos links do motorista. O que o técnico mudar na tela não é gravado no banco e não chega aos outros. |
| Motorista | Não entra nesta tela. Ele usa só o link da carga dele. Veja [Área do motorista](07-area-do-motorista.md). |

Sem banco (modo exemplo), não há papéis: tudo fica neste navegador.

## No celular e no tablet

![Expedição no celular](img/plataforma-celular-07-expedicao.webp)

- **Botões do cabeçalho**: ficam mais apertados. O botão **Novo motorista** perde o desenho e fica só com o texto, para caber na mesma linha dos 3 pontinhos.
- **Cartões de resumo**: no celular ficam em 2 colunas, e o **Próximo prazo** ocupa a linha inteira. A partir do tablet ficam os 5 lado a lado.
- **Barra de filtros**: as caixas de silo e de motorista ocupam a largura toda, uma embaixo da outra. Os botões de período rolam para o lado se não couberem.
- **Linha da carga**: no celular vira duas linhas. Em cima, turno, código, silo, comprador e os detalhes. Embaixo, o selo da situação à esquerda, e o botão de etapa com os 3 pontinhos à direita. O texto "N sem motorista" do cabeçalho do dia some.
- **Lista**: a coluna **Ticket** some em telas menores que a do computador. A tabela rola para o lado quando não cabe.
- **Rota**: o mapa fica mais baixo (260 px de altura no celular, 340 no tablet, 440 no computador). O painel **Cargas na estrada** vai para baixo do mapa. O texto "Ao vivo pelo link do motorista" da legenda some no celular.
- **Motoristas**: 1 cartão por linha no celular, 2 no tablet e no computador, 3 em tela muito larga.
- **Contratos**: o painel só fica na coluna da direita em tela larga (1280 px ou mais). Antes disso ele vai para baixo dos motoristas, com 1 cartão por linha no celular e 2 no tablet.
- **Janelas**: ocupam quase a tela toda e rolam por dentro. A **Nova carga** deixa de ter dois lados: os campos vêm primeiro e a lista "Quem leva mais" vem embaixo.

![Contratos de venda no celular](img/plataforma-celular-09-contratos.webp)

## Por dentro

Arquivos principais:

| Arquivo | Para que serve |
| --- | --- |
| `src/pages/ShippingPage.tsx` | A tela: cabeçalho, cartões de resumo, filtros, troca de visualização, planilha e as janelas. |
| `src/components/shipping/LoadsByDay.tsx`, `LoadRow.tsx` | Visualização **Por dia** e a linha da carga (botão de etapa, menu, avisos). |
| `src/components/shipping/LoadsTable.tsx` | Visualização **Lista**. |
| `src/components/driver/RouteView.tsx`, `RouteMap.tsx`, `RoadPanel.tsx` | Visualização **Rota**: mapa (Leaflet com OpenStreetMap) e painel **Cargas na estrada**. |
| `src/components/shipping/ContractsPanel.tsx`, `DriversPanel.tsx` | Os dois painéis. |
| `src/components/shipping/LoadDialog.tsx`, `SwapDriverDialog.tsx`, `TicketDialog.tsx`, `DriverDialog.tsx`, `ContractDialog.tsx` | As janelas. `FormDialog.tsx` é o molde comum e `DriverSuggestions.tsx` é a lista "Quem leva mais". |
| `src/components/shipping/shared.ts` | Cores das situações, o próximo passo de cada situação (`NEXT_STEP`), formatos. |
| `src/components/driver/driverMenu.ts`, `links.ts` | Itens do menu ligados ao link do motorista, texto do WhatsApp, cores do mapa. |
| `src/lib/logisticsStore.ts` | Regras e dados: `addLoad`, `updateLoad`, `setLoadStatus`, `saveDriver`, `saveContract`, `contractProgress`, `suggestDrivers`, `loadWarning`, `newToken`. |
| `src/lib/driverStore.ts` | Etapas e posições do motorista, previsão de chegada (`etaFor`), contagem de posição ao vivo (`liveCount`). |
| `src/lib/backend/driver.ts` | Publicação do link no banco e escuta ao vivo das etapas e posições (`useLiveRoute`). |
| `src/data/farm.ts` | Tipos (`Load`, `Driver`, `Contract`, `Ticket`), a conta do líquido (`netTons`) e os dados de exemplo. |

De onde vêm os dados e onde são salvos:

- Motoristas, contratos e cargas moram juntos num guarda-dados chamado `logistics`. Sem banco, ele fica no navegador (localStorage), começando pelos dados de exemplo da Fazenda Santa Luzia. Com banco, ele é um documento JSON na tabela `farm_state` (chave `logistics`), sincronizado entre os aparelhos da fazenda. Veja [Banco de dados](15-banco-de-dados.md).
- A saída de estoque da entrega é gravada pelo `stockStore` (`addMovement`, com `loadId`), e as linhas de diário pelo `journal`.
- O bloqueio por expurgo vem do `calendarStore` (`blockingEvent`). O calendário lê as cargas direto do `logistics` (`useAgenda`), por isso não há evento de carga gravado à parte.
- Com banco, cada mudança de carga regrava a linha dela na tabela `load_links` (o link do motorista). Ao abrir a tela, os links de todas as cargas abertas são publicados de novo.
- As etapas marcadas pelo motorista ficam na tabela `load_events` e as posições em `load_positions`. Com a Expedição aberta, a tela lê todas as etapas e as posições dos últimos 3 dias, e depois recebe as novas ao vivo (Realtime). No navegador ficam as últimas 500 posições de cada carga.

Limites que vale conhecer:

- A situação da carga e a baixa no estoque moram no documento da fazenda, que o motorista não alcança. Quem aplica a etapa do motorista na carga é a tela Expedição, quando recebe a etapa ao vivo. Se o motorista marcar etapas com a Expedição fechada em todos os aparelhos da fazenda, as etapas ficam guardadas no banco, mas a situação da carga e o estoque não mudam sozinhos. Nesse caso, avance a carga pelos botões da tela.
- A previsão de chegada usa linha reta, não a estrada.
- Os avisos da carga não travam os botões de etapa. Só a janela **Nova carga** trava, e só para a carência de expurgo.

[Voltar ao índice](Home.md)
