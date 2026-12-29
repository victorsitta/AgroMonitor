# Calendário

A agenda da fazenda num lugar só: vistorias, expurgo, manutenção, aeração, amostragem e as cargas da Expedição. O mês e a semana servem para enxergar, a lista serve para fazer, e o painel do dia tem os botões.

## Como chegar

- Menu lateral, grupo **Operação**, item **Calendário**.
- No celular e no tablet (tela com menos de 1024 px de largura), barra de baixo, item **Calendário**.
- Endereço: `/dashboard/calendar`.
- Endereço com dia: `/dashboard/calendar?dia=2026-12-29` abre o calendário já nesse dia, com o mês e a semana dele. O valor precisa estar no formato `AAAA-MM-DD`. Se não estiver, a tela abre em hoje.
- Na tela [Início](02-inicio.md), painel **Hoje**: o link **Agenda** abre o calendário, e cada linha de evento abre o calendário no dia do evento. As linhas de carga abrem a Expedição.
- Na tela [Expedição](06-expedicao.md), menu de 3 pontinhos, item **Ver no calendário**.
- Pela busca (Ctrl+K, ou Cmd+K no Mac): digite "Calendário", "agenda", "vistoria", "expurgo" ou "manutenção" para achar a tela, ou o título de um evento para abrir o calendário no dia dele.

![Calendário no computador, visualização Mês, com o painel do dia à direita](img/plataforma-computador-11-calendario.webp)

## O que entra no calendário

O calendário junta duas fontes:

1. **Eventos marcados** por quem usa a plataforma. São seis tipos: Vistoria, Expurgo, Manutenção, Aeração, Amostragem e Outro.
2. **Cargas** da [Expedição](06-expedicao.md). Toda carga que não está cancelada aparece no dia marcado para ela. Carga não se cria nem se edita aqui: o calendário só mostra e leva para a Expedição.

Cada tipo tem uma cor e um ícone, os mesmos na grade, na semana, na lista, no painel do dia e na legenda.

| Tipo | Cor | Ícone | De onde vem |
| --- | --- | --- | --- |
| Carga | Azul (`#257de0`) | Caminhão | Expedição |
| Vistoria | Verde-azulado (`#0d9488`) | Prancheta com visto | Marcada aqui |
| Expurgo | Vermelho (`#dc3c3d`) | Escudo com alerta | Marcado aqui |
| Manutenção | Amarelo (`#fbb315`) | Chave de boca | Marcada aqui |
| Aeração | Verde (`#0aac23`) | Vento | Marcada aqui |
| Amostragem | Cinza-azulado (`#64748b`) | Frasco de laboratório | Marcada aqui |
| Outro | Cinza-azulado (`#64748b`) | Calendário | Marcado aqui |

Como cada item aparece:

| Parte | Evento marcado | Carga |
| --- | --- | --- |
| Título | O título digitado (ex.: "Vistoria semanal") | "28 t para" e o nome do comprador do contrato |
| Hora | A hora do evento (ex.: "07:30") ou **Dia todo** | **Manhã** ou **Tarde**, o período da carga |
| Lugar | O nome do silo ou **Fazenda toda** | O silo de onde sai a carga |
| Etiqueta | O nome do tipo | A situação da carga: **Planejada**, **Aguardando**, **Carregando**, **Em viagem** ou **Entregue** |
| Feito | Quando alguém marca **Feito** | Quando a carga está **Entregue** |

Dentro de um mesmo dia, os itens com hora vêm antes dos itens sem hora, em ordem de hora.

## Cabeçalho da tela

O texto embaixo do título resume a agenda inteira, sem considerar os filtros:

- **N por fazer daqui em diante**: itens não feitos com dia igual a hoje ou depois. Conta eventos e cargas.
- **N atrasado** ou **N atrasados**: itens não feitos com dia anterior a hoje. Expurgo nunca conta como atrasado. Se não há atraso, esse trecho some.
- No fim vem a lista fixa: "vistorias, expurgo, manutenção, aeração, amostragem e cargas".

| Botão ou controle | O que faz |
| --- | --- |
| **Novo evento** | Abre a janela **Novo evento** com o campo **Dia** já no dia escolhido na grade. |
| **Hoje** | Volta o mês, a semana e o dia escolhido para hoje. Fica desligado quando a tela já está no período de hoje com o dia de hoje escolhido. |
| Mais ações (3 pontinhos) | Abre o menu abaixo. |

Menu de 3 pontinhos da página:

| Item | O que faz |
| --- | --- |
| **Ver cargas na expedição** | Abre a tela [Expedição](06-expedicao.md). |
| **Baixar agenda (planilha)** | Baixa o arquivo `agenda-AAAA-MM-DD.csv` (a data é a de hoje). Leva todos os itens que passam nos filtros de tipo e de silo, de qualquer data, não só do mês na tela. |

Colunas da planilha: Dia, Hora, Tipo, Título, Silo, Situação, Carência até, Observação. A **Situação** de um evento é "Feito" ou "Pendente". A de uma carga é a situação dela na Expedição. O arquivo usa ponto e vírgula como separador e abre direto no Excel em português.

## Barra de filtros

| Botão ou controle | O que faz |
| --- | --- |
| Seta para a esquerda | **Mês anterior** na visualização Mês, **Semana anterior** na visualização Semana. Não aparece na Lista. |
| Texto do período | Mostra o mês ("Dezembro de 2026") ou a semana ("29/12 a 04/01"). |
| Seta para a direita | **Próximo mês** ou **Próxima semana**. Não aparece na Lista. |
| **Tipo** | **Todos os tipos**, Carga, Vistoria, Expurgo, Manutenção, Aeração, Amostragem ou Outro. Mostra só os itens desse tipo. |
| **Silo** | **Todos os silos** ou um silo (ex.: "Silo B · Trigo"). Mostra os itens desse silo e também os eventos da **Fazenda toda**, que valem para qualquer silo. |
| **Visualização** | Troca entre **Mês**, **Semana** e **Lista**. A tela abre em **Mês**. |

Ao trocar de mês com as setas, o dia escolhido vai para hoje (se for o mês atual) ou para o dia 1 do mês. Ao trocar de semana, vai para hoje (se for a semana atual) ou para a segunda-feira da semana.

Os filtros valem para a grade, a semana, a lista, o painel do dia, a legenda e a planilha. Não mudam os números do cabeçalho.

## Visualização Mês

A grade tem sete colunas, de segunda a domingo, e mostra semanas inteiras. Por isso aparecem alguns dias do mês anterior e do seguinte, com fundo mais apagado. Sábado e domingo têm um fundo levemente diferente.

O que cada dia mostra:

| Elemento | Quando aparece | O que quer dizer |
| --- | --- | --- |
| Número do dia | Sempre | O dia do mês. Hoje tem o número num círculo verde cheio e a palavra **Hoje** ao lado (só no computador). |
| Borda verde | No dia escolhido | É o dia que o painel do dia está mostrando. |
| Faixa vermelha **Carência: não expedir** | Nos dias de carência de um expurgo ainda não marcado como feito | O silo do expurgo está travado para expedição. Passar o mouse mostra o título do expurgo e "carência até" com a data. |
| Até 3 etiquetas pequenas | Quando há itens no dia | Cada uma tem o ícone e a cor do tipo e o título do item. Passar o mouse mostra hora, título, silo e "feito". Item feito fica cinza, com um visto no lugar do ícone. |
| **mais N** | Quando o dia tem mais de 3 itens | Quantos itens ficaram de fora. Clique no dia para ver todos no painel do dia. |

Clicar num dia escolhe esse dia. Clicar num dia de outro mês muda a grade para aquele mês.

A faixa de carência começa no dia seguinte ao do expurgo e vai até o **Fim da carência**, inclusive. No próprio dia do expurgo aparece a etiqueta do evento.

### Legenda com contagens

Embaixo da grade fica a legenda do mês. Ela lista só os tipos que têm item no mês mostrado, cada um com o ícone, o nome e a quantidade (ex.: "Carga 6", "Vistoria 4", "Expurgo 1"). A conta usa o dia de início de cada item e respeita os filtros. Se o mês não tem nada, a legenda some.

## Painel do dia

Mostra tudo do dia escolhido, com os botões que a grade não tem espaço para mostrar. Aparece nas visualizações Mês e Semana.

Cabeçalho do painel:

- Uma folhinha com o mês abreviado e o número do dia.
- O dia da semana por extenso (ex.: "Terça-feira").
- A distância até hoje: **Hoje**, **Amanhã**, **Ontem**, "Daqui a N dias" ou "Há N dias".
- O resumo: "N por fazer", "tudo feito" ou "nada marcado". Dia de carência não conta como coisa por fazer.

| Botão ou controle | O que faz |
| --- | --- |
| **Marcar** | Abre a janela **Novo evento** com o campo **Dia** já nesse dia. |

A lista traz os itens do dia e também os expurgos cuja carência cobre esse dia.

### Cada linha

| Parte | O que mostra |
| --- | --- |
| Quadrado com ícone | O ícone e a cor do tipo. |
| Título | O título do item. Num dia que é só carência, o título vira **Carência: não expedir**. Item feito aparece riscado e mais apagado. |
| Quando | **Atrasado** em vermelho (item não feito de dia anterior a hoje, menos expurgo), **Carência** (dia de carência), a hora ou o período, ou **Dia todo**. |
| Lugar | O silo ou **Fazenda toda**. |
| Linha extra | A observação do evento. Num expurgo sem observação: "Carência até 03/01: não expedir nem entrar". Num dia de carência: "Expurgo de 29/12 · liberado depois de 03/01". |
| Etiqueta | O tipo do evento ou a situação da carga. Ganha um visto quando o item está feito. |
| Botão principal | Muda conforme o item. Veja a tabela abaixo. |
| 3 pontinhos | Só em eventos. Carga não tem menu. |

Botão principal de cada linha:

| Botão | Quando aparece | O que faz |
| --- | --- | --- |
| **Feito** | Evento ainda não feito, no dia dele | Vistoria: abre a janela de conclusão, que pergunta o que foi visto. Os outros tipos: marca como feito na hora. |
| **Reabrir** | Evento já feito | Desfaz o feito. O evento volta para a lista do que falta. Aparece o aviso "reaberto", com o texto "Voltou para a lista do que falta fazer.". |
| **Abrir** | Dia de carência de um expurgo ainda não feito | Abre a janela **Editar evento** do expurgo. |
| **Ver carga** | Cargas | Abre a [Expedição](06-expedicao.md) já na carga (`/dashboard/shipping?carga=` e o código dela). |

Menu de 3 pontinhos da linha (o título do evento aparece no topo do menu):

| Item | O que faz |
| --- | --- |
| **Editar evento** | Abre a janela **Editar evento**. |
| **Ver silo** | Abre a tela do [silo](03-silo.md). Só aparece em evento ligado a um silo. |
| **Cancelar evento** | Apaga o evento na hora, sem pedir confirmação. Aparece o aviso "cancelado", com o texto "Saiu da agenda de" e a data. O diário ganha a linha "Cancelado:" e o título. |

## Visualização Semana

![Calendário na visualização Semana](img/extra-calendario-semana.webp)

Sete colunas, de segunda a domingo. No celular viram sete blocos, um embaixo do outro. A semana sempre começa na segunda-feira.

| Elemento | O que mostra |
| --- | --- |
| Cabeçalho do dia | O dia da semana abreviado, "· hoje" quando é hoje, e a data (ex.: "29/12"). Clicar escolhe o dia. Hoje tem fundo verde claro e a data em destaque. |
| Faixa vermelha | "Carência: não expedir ·" e o nome do silo, nos dias de carência de um expurgo ainda não feito. |
| Cada item | Uma barrinha na cor do tipo, a etiqueta com o tipo (ou a situação da carga), um visto se está feito, a hora, o título (riscado quando feito) e o silo. Clicar escolhe o dia. |
| **Nada marcado** | Dia sem item e sem carência. |

A semana mostra todos os itens de cada dia, sem o limite de 3 da grade do mês. O painel do dia fica embaixo da semana, com os mesmos botões.

## Visualização Lista

![Calendário na visualização Lista](img/extra-calendario-lista.webp)

A agenda agrupada por dia, de hoje em diante. Cada dia é um painel com as suas linhas. É a visualização feita para trabalhar: cada linha já tem o botão principal e o menu, iguais aos do painel do dia.

| Elemento | O que mostra |
| --- | --- |
| Título do painel | **Hoje**, **Amanhã**, **Ontem** ou a data curta, seguido da data por extenso (ex.: "Hoje · Terça-feira, 29 de dezembro"). |
| Lado direito do painel | "N itens" e o selo **Hoje** no dia de hoje. Num dia passado com item não feito (menos expurgo), aparece **Atrasado** em vermelho. |
| Linhas | Uma por item, numa linha só no computador: ícone, hora, título, silo e observação, etiqueta, botão principal e 3 pontinhos. |

| Botão ou controle | O que faz |
| --- | --- |
| **Mostrar o que já passou (N)** | Inclui os dias anteriores a hoje na lista. N é a quantidade de itens passados dentro dos filtros. Só aparece se há item passado. |
| **Esconder o que já passou** | Volta a mostrar só de hoje em diante. |

Na lista não há setas de período nem painel do dia. O expurgo aparece só no dia em que começa, com o aviso de carência na linha.

## Novo evento

![Janela Novo evento](img/extra-calendario-novo-evento.webp)

Abre pelo botão **Novo evento** do cabeçalho, pelo botão **Marcar** do painel do dia ou pelo botão **Novo evento** da lista vazia. O texto da janela avisa: "Entra na agenda e no diário. Expurgo trava a expedição do silo durante a carência."

| Campo | O que é | Regras |
| --- | --- | --- |
| **Tipo** | O tipo do evento, em botões lado a lado: Vistoria, Expurgo, Manutenção, Aeração, Amostragem, Outro. | Começa em Vistoria. Carga não está na lista: carga se cria na Expedição. |
| **Título** | O que vai ser feito. | Obrigatório: não pode ficar vazio nem só com espaços. Enquanto ninguém digita nele, o título se escreve sozinho pelo tipo e pelo silo, e a dica embaixo do campo avisa disso e que ele pode ser mudado. Depois de digitado, não muda mais sozinho. |
| **Silo** | A que silo o evento se refere. | **Fazenda toda** (o padrão) ou um dos silos, mostrado como "Silo B · Trigo". |
| **Dia** | A data do evento. | Obrigatório. Vem com o dia escolhido na grade, ou hoje quando aberto pela lista vazia. Aceita data passada. |
| **Hora** | A hora do evento. | Opcional. Sem hora, o item aparece como **Dia todo**. |
| **Fim da carência** | Até que dia não se expede nem se entra no silo. | Só aparece no tipo Expurgo, e aí é obrigatório. Vem com 5 dias depois do **Dia**. Não pode ser antes do **Dia**: se for, aparece o erro "A carência termina depois do expurgo." e o botão de salvar fica desligado. Pode ser igual ao **Dia**. |
| **Observação** | Um texto livre. | Opcional. Exemplo sugerido no campo: "Ex.: todos os silos: cheiro, crosta, insetos". |

Títulos que se escrevem sozinhos:

| Tipo | Com Fazenda toda | Com um silo |
| --- | --- | --- |
| Vistoria | "Vistoria semanal" | "Vistoria do Silo B" |
| Expurgo | "Expurgo" | "Expurgo do Silo B" |
| Manutenção | "Manutenção" | "Manutenção do Silo B" |
| Aeração | "Aeração" | "Aeração do Silo B" |
| Amostragem | "Amostragem de umidade" | "Amostragem de umidade do Silo B" |
| Outro | Fica vazio: é preciso digitar | Fica vazio: é preciso digitar |

Outras regras da janela:

- No tipo Expurgo, o rodapé mostra em vermelho: "Até 03/01 não se expede nem se entra no silo.", com a data do **Fim da carência**.
- No tipo Expurgo, se o **Dia** for mudado para depois do **Fim da carência**, o fim pula sozinho para 5 dias depois do novo dia.
- Não há repetição. Evento que se repete, como a vistoria semanal, é marcado um por um.
- O botão **Marcar na agenda** só liga quando o título e o dia estão preenchidos e, no expurgo, quando o fim da carência é válido.

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem salvar. |
| **Marcar na agenda** | Salva o evento. A tecla Enter faz o mesmo. |

O que acontece ao salvar:

1. O evento entra na agenda e aparece na grade, na semana, na lista e no painel **Hoje** do Início.
2. O diário ganha a linha "Agendado:" e o título, no silo escolhido ou na fazenda toda. Ela aparece em [Relatórios](09-relatorios.md), na visualização **Atividades**, com o tipo **Agenda**.
3. Aparece o aviso com o título e "marcado", mais o dia, a hora e o lugar (ex.: "Amanhã às 07:30 · Silo B"). No expurgo, o aviso termina com "carência até" e a data.
4. Se for um expurgo de um silo, a Expedição passa a travar cargas desse silo nos dias da carência. Veja a seção sobre a carência.
5. O evento passa a aparecer na busca.

## Editar evento

Abre pelo item **Editar evento** do menu da linha, ou pelo botão **Abrir** num dia de carência. A janela é a mesma do novo evento, com o título **Editar evento** e o botão **Salvar evento**.

- Todos os campos vêm preenchidos com o que está salvo.
- O título não se reescreve mais sozinho ao trocar o tipo ou o silo.
- Ao salvar, o evento continua feito ou pendente como estava.
- Se o tipo deixar de ser Expurgo, a carência é apagada.
- Aparece o aviso com o título e "atualizado". A edição não gera linha no diário.

## Concluir um evento

O botão **Feito** tem dois comportamentos:

- **Vistoria**: abre a janela de conclusão, descrita abaixo.
- **Expurgo, Manutenção, Aeração, Amostragem e Outro**: marca como feito na hora. Aparece o aviso com o título e "feito", mais o lugar e "fica no diário.". O diário ganha a linha "Feito:" e o título.

Janela de conclusão da vistoria (o título é o nome do evento seguido de ": feita"):

| Campo | O que é | Regras |
| --- | --- | --- |
| **O que viu** | O que a pessoa encontrou na vistoria. | Opcional. Dica: "Ex.: sem cheiro, sem crosta, sem inseto na superfície.". |

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha sem marcar. |
| **Marcar como feita** | Marca a vistoria como feita. |

Ao marcar como feita:

- Se algo foi escrito em **O que viu**, esse texto passa a ser a observação do evento.
- O diário ganha a linha "Feito:", o título e, entre parênteses, o que foi visto.
- Aparece o aviso com o título e "feita", mais o texto digitado ou o lugar seguido de "sem observação".

Para desfazer, use **Reabrir**. O diário ganha a linha "Reaberto:" e o título.

Carga não se conclui aqui. Ela fica feita quando chega a **Entregue** na Expedição.

## Apagar um evento

Use o item **Cancelar evento** do menu da linha. O evento some na hora, sem pergunta de confirmação e sem botão de desfazer. O diário guarda a linha "Cancelado:" e o título. Se o evento era um expurgo, a trava da Expedição acaba junto.

## A carência do expurgo

O expurgo é o único tipo que dura mais de um dia. Ele vale do **Dia** até o **Fim da carência**, com os dois dias incluídos. Nesse período ninguém deve expedir grão do silo nem entrar nele.

O que a plataforma faz enquanto o expurgo não está marcado como feito:

| Onde | O que acontece |
| --- | --- |
| Grade do mês | Faixa vermelha **Carência: não expedir** em cada dia de carência. |
| Semana | Faixa vermelha "Carência: não expedir ·" e o nome do silo em cada dia de carência. |
| Painel do dia | Linha **Carência: não expedir** com "Expurgo de" e a data, "liberado depois de" e a data do fim. O botão é **Abrir**. |
| Janela de carga da [Expedição](06-expedicao.md) | Trava. Ao escolher o silo em expurgo com o dia da carga dentro do período, o campo **Silo** mostra o erro "Em carência de expurgo até" e a data, com "não expedir.", o rodapé repete o aviso, e o botão de salvar a carga fica desligado. |
| Cargas já marcadas na Expedição | Avisa. A carga ganha o aviso com o nome do silo, "em carência de expurgo até" e a data, com "não expedir". |
| Painel **Hoje** do [Início](02-inicio.md) | O expurgo aparece todos os dias, do início ao fim da carência. |

Pontos de atenção:

- A trava e os avisos valem só para expurgo ligado a um silo. Um expurgo marcado como **Fazenda toda** aparece na agenda, mas não trava nenhum silo na Expedição.
- A trava vale enquanto o expurgo está pendente. Marcar o expurgo como **Feito** ou cancelar o evento tira a faixa vermelha e libera a Expedição, mesmo antes do **Fim da carência**. Por isso, só marque **Feito** quando a carência tiver acabado e o silo estiver liberado.
- Expurgo nunca aparece como **Atrasado**.
- A plataforma não liga nem desliga a aeração por conta do expurgo. A regra de segurança é de quem opera: não ligue a aeração durante o expurgo, porque ela espalha o gás.
- O prazo de 5 dias que vem preenchido é só um ponto de partida. Confira o prazo certo com o responsável técnico pelo expurgo e ajuste o campo **Fim da carência**.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Dia sem nada (painel do dia) | "Nada marcado neste dia" e "Use o botão Marcar para vistoria, expurgo, manutenção, aeração ou amostragem." |
| Dia sem nada (semana) | **Nada marcado** na coluna do dia. |
| Lista sem nada de hoje em diante | Painel **Agenda** com "Nada marcado daqui em diante", "Marque a próxima vistoria para não perder o ritmo." e o botão **Novo evento**. |
| Mês sem nada | A grade aparece vazia e a legenda some. |
| Tela carregando | Um esqueleto cinza no lugar da tela, enquanto ela é baixada. |
| Banco ligado, antes da primeira leitura | O mesmo esqueleto. Se o banco não responder: "Não deu para abrir a fazenda", o motivo e o botão **Tentar de novo**. |
| Erro na tela | "Algo deu errado nesta tela", com os botões **Tentar de novo** e **Ir para o Início** e a área **Detalhes técnicos**. |
| Banco ligado e fazenda nova | A agenda começa vazia. Nenhum evento de exemplo aparece. |
| Sem permissão | A tela não tem aviso próprio. Veja a próxima seção. |

No pé da tela fica sempre uma nota fixa. Ela lembra que as cargas vêm da Expedição e que o expurgo trava a saída do silo até o fim da carência, e termina com "Agenda de exemplo.". Esse texto aparece também com o banco ligado.

## Quem pode fazer o quê

A tela não esconde nenhum botão por papel. A diferença está no banco, quando ele está ligado.

| Ação | Dono | Funcionário | Técnico |
| --- | --- | --- | --- |
| Ver a agenda, filtrar, trocar de visualização, baixar a planilha | Sim | Sim | Sim |
| Marcar, editar, concluir, reabrir e cancelar evento | Sim | Sim | A tela deixa, mas o banco recusa a gravação |

No caso do técnico, a mudança fica só no navegador dele e não chega aos outros. A barra de cima mostra o erro de sincronização (a mensagem prevista é "Sua conta não tem permissão para isso nesta fazenda.").

No modo de exemplo, sem banco, não há papéis: tudo fica no navegador de quem usa.

## No celular e no tablet

- A grade do mês troca as etiquetas por bolinhas na cor de cada tipo, até 6 por dia. Passou de 6, aparece "+N". Bolinha de item feito fica mais apagada.
- A palavra **Hoje** ao lado do número some. O dia de hoje continua com o círculo verde.
- A faixa de carência mostra só o ícone de proibido, sem o texto.
- O painel do dia fica embaixo da grade. Em tela muito larga (1280 px ou mais) ele fica à direita da grade. Entre 1024 e 1280 px fica embaixo, na largura toda, com uma linha por item.
- Na semana, as sete colunas viram sete blocos empilhados (abaixo de 768 px).
- Na lista e no painel do dia, cada item ocupa duas linhas: a de cima com título, hora e silo, a de baixo com a etiqueta e o botão.
- Na barra de filtros, os campos **Tipo** e **Silo** ocupam a largura toda.
- No cabeçalho, os botões ficam mais apertados e o botão **Hoje** perde o ícone, para os 3 pontinhos caberem na mesma linha.
- A janela **Novo evento** empilha os campos numa coluna só.

![Calendário no celular, com bolinhas na grade e o painel do dia embaixo](img/plataforma-celular-11-calendario.webp)

## Por dentro

| O quê | Onde |
| --- | --- |
| Tela | `src/pages/CalendarPage.tsx` (rota `calendar` em `src/App.tsx`) |
| Grade do mês e legenda | `src/components/calendar/MonthGrid.tsx` |
| Semana | `src/components/calendar/WeekView.tsx` |
| Lista | `src/components/calendar/AgendaList.tsx` |
| Painel do dia | `src/components/calendar/DayDetail.tsx` |
| Linha de item, botão principal e menu | `src/components/calendar/AgendaRow.tsx` |
| Janela de novo evento e edição | `src/components/calendar/EventDialog.tsx` |
| Janela de conclusão da vistoria | `src/components/calendar/DoneDialog.tsx` |
| Contas de semana, grade, carência, ícones e títulos automáticos | `src/components/calendar/shared.ts` |
| Cores por tipo (`KIND_TONE`) | `src/components/home/Today.tsx` |
| Agenda que junta eventos e cargas | `src/lib/useAgenda.ts` |
| Eventos: criar, editar, apagar, concluir e a trava do expurgo (`blockingEvent`) | `src/lib/calendarStore.ts` |
| Tipo `CalEvent` e eventos de exemplo (`seedEvents`) | `src/data/farm.ts` |
| Trava e aviso nas cargas | `src/components/shipping/LoadDialog.tsx` e `loadWarning` em `src/lib/logisticsStore.ts` |

- Os eventos ficam no store `calendar`, uma lista de `CalEvent` com `id`, `day`, `time`, `kind`, `siloId`, `title`, `note`, `done` e `untilDay`.
- As cargas vêm do store `logistics` e não são copiadas para o calendário: a agenda é montada a cada leitura.
- No modo de exemplo, o store fica no `localStorage` do navegador (chave `agromonitor_demo_calendar`) e começa com os eventos da Fazenda Santa Luzia, com datas relativas a hoje.
- Com o banco ligado, o store é um documento JSON na tabela `farm_state` (chave `calendar`), gravado 600 ms depois de cada mudança, com controle de versão. O que outra pessoa grava chega pelo Realtime.
- Cada ação escreve no diário (store `journal`, tipo `evento`): "Agendado", "Feito", "Reaberto" e "Cancelado".
- As datas são dias no formato `AAAA-MM-DD`, no fuso do navegador.

[Voltar ao índice](Home.md)
