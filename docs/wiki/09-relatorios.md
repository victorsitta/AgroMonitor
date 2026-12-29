# Relatórios

O resumo do mês, o registro semanal de segunda-feira às 7 h e o registro de atividades. É o que o produtor manda para o agrônomo, em PDF, em papel, em planilha ou em texto.

A tela só lê e calcula. Nada do que se faz aqui muda os silos, o estoque ou a agenda.

## Como chegar

- Menu lateral, grupo **Gestão**, item **Relatórios**.
- No celular e no tablet (tela com menos de 1024 px de largura), barra de baixo, botão **Mais**, item **Relatórios**.
- Endereço: `/dashboard/reports`.
- Na tela [Estoque](05-estoque.md), menu de 3 pontinhos, item **Ver relatório**.
- Pela busca (Ctrl+K, ou Cmd+K no Mac): digite "Relatórios", "pdf", "csv" ou "imprimir".

![Relatórios no computador, visualização Mensal](img/plataforma-computador-12-relatorios.webp)

## Cabeçalho da tela

O texto embaixo do título mostra o nome da fazenda, o período que está na tela e a frase "O que o agrônomo pede, pronto para mandar.". O período muda com a visualização:

| Visualização | Texto do período |
| --- | --- |
| **Mensal** | O mês por extenso (ex.: "dezembro de 2026"). |
| **Semanal** | A primeira e a última segunda-feira da tabela (ex.: "12/10 a 28/12, segundas às 7 h"). |
| **Atividades** | "últimos 30 dias" (ou 7, ou 90) ou "todo o diário". |

| Botão ou controle | O que faz |
| --- | --- |
| **Baixar PDF** | Gera e baixa o relatório mensal em PDF, do mês e do silo escolhidos. Veja a seção sobre o PDF. |
| **Imprimir** | Abre a janela de impressão do navegador com a visualização que está na tela. Veja a seção sobre impressão. |
| Mais ações (3 pontinhos) | Abre o menu abaixo. |

Menu de 3 pontinhos da página:

| Item | O que faz |
| --- | --- |
| **Baixar planilha (CSV)** | Aparece nas visualizações Mensal e Semanal. Baixa a planilha do que está na tela. |
| **Baixar CSV das atividades** | Aparece no lugar do item acima, na visualização Atividades. Baixa todos os registros que passam nos filtros, não só os da página mostrada. |
| **Copiar resumo** | Copia um texto pronto para colar numa conversa. O conteúdo muda com a visualização. |

Detalhes de cada item estão nas seções **Planilhas** e **Copiar resumo**, mais abaixo.

## Barra de filtros

| Botão ou controle | Onde aparece | O que faz |
| --- | --- | --- |
| **Mês** | Só na Mensal | Três botões com os três últimos meses, do mais antigo ao atual (ex.: "out/26", "nov/26", "dez/26"). A tela abre no mês atual. |
| **Período** | Só na Atividades | **7 dias**, **30 dias**, **90 dias** ou **Tudo**. A tela abre em **30 dias**. |
| **Silo** | Nas três | **Todos os silos** ou um silo (ex.: "Silo D · Café"). Vale para o resumo, as tabelas, o gráfico, o PDF, as planilhas e o texto copiado. |
| **Tipo** | Só na Atividades | **Todos os tipos** ou um tipo de registro do diário: Estado, Nível, Aeração, Aviso, Carga, Estoque, Agenda, Equipamento ou Nota. |
| **Tipo de relatório** | Nas três | Troca entre **Mensal**, **Semanal** e **Atividades**. A tela abre em **Mensal**. |

O mês escolhido fica guardado ao trocar de visualização. Por isso o botão **Baixar PDF** sempre usa o mês que estava escolhido na Mensal.

## De onde vem a temperatura dos relatórios

Estas regras valem para a máxima, a média, o registro semanal e o gráfico.

- **Só contam os sensores dentro do grão.** São os sensores com altura igual ou abaixo do nível atual do silo. Silo marcado como vazio não tem sensor dentro do grão. A conta usa o nível de hoje também para os dias passados.
- **Uma leitura só vale se foi medida perto da hora pedida.** Se a leitura mais próxima está a mais de 12 horas do instante procurado, o ponto fica sem dado.
- **O mês vai do dia 1, à meia-noite, até o fim do mês.** No mês atual, a conta para em agora.
- **O histórico tem fim.** Veja a seção **Até onde vai o histórico**.

Os limites de atenção e de crítico usados na tela são os de cada grão, definidos em [Configurações](11-configuracoes.md). O padrão é 25 °C para atenção e 35 °C para crítico. Esses limites são uma proposta e ainda precisam ser validados por um agrônomo. Veja [Regras de aviso](17-regras-de-aviso.md).

Um mês sem aviso não quer dizer grão seguro. O relatório mostra o que os sensores mediram nos pontos onde estão. A vistoria e a amostragem continuam necessárias.

## Visualização Mensal

### Resumo do mês

O painel **Resumo do mês** traz sete números. O título leva o mês (ex.: "Resumo do mês · dezembro de 2026").

| Número | A conta exata | Texto embaixo |
| --- | --- | --- |
| **Máxima do mês** | A temperatura mais alta do mês entre os silos do filtro. Para cada silo, a tela pega uma amostra por dia (à meia-noite de cada dia do mês) de todos os sensores dentro do grão. Se o mês é o atual, soma a leitura de agora. A máxima do silo é o maior valor. O número do resumo é a maior máxima entre os silos. | O nome do silo e "dentro do limite do grão" (filete verde) ou "passou do limite de atenção" (filete amarelo). Passa do limite quando a máxima é maior que o limite de atenção do grão desse silo. Sem nenhuma amostra, aparece "sem dado" e "nenhum sensor dentro do grão no período". |
| **Silos monitorados** | Quantos silos do filtro têm, agora, pelo menos um sensor dentro do grão com leitura válida. Não depende do mês escolhido. | "com sensores no grão" |
| **Avisos no mês** | Quantos avisos abriram dentro do mês, nos silos do filtro. Entram os avisos em aberto e os já resolvidos. Cada problema conta uma vez, na data em que abriu. | "abertos ou resolvidos", com filete amarelo, ou "nenhum no período", com filete verde. |
| **Aeração** | Horas de ventilador ligado dentro do mês, somando os silos do filtro. A conta vem do diário: cada registro "Aeração ligada" abre um período, que fecha no registro seguinte de aeração do mesmo silo. Se o ventilador ainda está ligado, o período vai até agora. Só conta a parte que cai dentro do mês. | "ventilador ligado" |
| **Entradas** | Soma das toneladas dos movimentos de entrada do [Estoque](05-estoque.md) com data dentro do mês, nos silos do filtro. | "colheita que entrou" |
| **Saídas** | Soma das toneladas dos movimentos de saída do Estoque com data dentro do mês, nos silos do filtro. Movimento de ajuste não entra em Entradas nem em Saídas. | "cargas que saíram" |
| **Cargas entregues** | Quantas cargas da [Expedição](06-expedicao.md) estão com a situação Entregue e têm o dia marcado dentro do mês, nos silos do filtro. Vale o dia da carga, não a hora em que foi dada como entregue. | "com ticket de balança" |

Os números aparecem com vírgula e no máximo uma casa decimal. A temperatura sempre tem uma casa.

### Por silo

Uma linha por silo do filtro, em ordem alfabética. O texto ao lado do título lembra: "média e máxima dos sensores dentro do grão".

| Coluna | O que mostra |
| --- | --- |
| **Silo** | A etiqueta do grão, o nome do silo e o grão. |
| **Armazenado** | Toneladas no silo agora: a capacidade vezes o nível atual dividido pela altura, arredondado. Silo vazio dá 0. É o valor de hoje, não o do fim do mês. |
| **Média** | A média de todas as amostras do mês (as mesmas da máxima). Sem amostra, "sem dado". |
| **Máxima** | A maior amostra do mês. Quando passa do limite de atenção do grão, fica em negrito com o sinal de atenção ao lado. Sem amostra, "sem dado". |
| **Avisos** | Quantos avisos desse silo abriram no mês. Em negrito quando é maior que zero. |
| **Aeração** | Horas de ventilador ligado desse silo dentro do mês. |
| **Saídas** | Toneladas que saíram desse silo no mês, pelos movimentos de saída do Estoque. |
| Seta | Indica que a linha abre o silo. |

| Botão ou controle | O que faz |
| --- | --- |
| Clique na linha | Abre a tela do [silo](03-silo.md). |

Com mais de um silo na tabela, a última linha é o total: "Total · N silos", com a soma de Armazenado, Avisos, Aeração e Saídas. Média e Máxima não têm total.

### Temperatura máxima por semana

Um gráfico de área com a temperatura mais alta de cada semana, nas últimas 13 semanas, de um silo só.

- Com um silo no filtro, o gráfico é desse silo, e o texto ao lado do título mostra o grão e "13 semanas".
- Com **Todos os silos**, o gráfico mostra o silo mais quente agora (o que tem o sensor dentro do grão com a leitura atual mais alta). O texto ao lado diz "o silo mais quente agora · 13 semanas".
- O nome do silo vai no título (ex.: "Temperatura máxima por semana · Silo D").

Como cada ponto é calculado: as semanas são contadas para trás a partir de agora, de 7 em 7 dias. Em cada semana a tela pega sete amostras, uma por dia, e fica com a maior. Semana sem nenhuma leitura não entra no gráfico.

| Elemento | O que mostra |
| --- | --- |
| Linha laranja com pontos | A máxima de cada semana. Passar o mouse mostra o valor. |
| Linhas tracejadas | Os limites do grão: "atenção" e "crítico", com o valor. Cada linha só aparece se couber na escala do gráfico. |
| Rodapé | A legenda "máxima da semana", os limites do grão ("atenção 25 °C, crítico 35 °C", por exemplo) e, à direita, "última semana:" com o valor. |

## Visualização Semanal

![Relatórios na visualização Semanal](img/extra-relatorios-semanal.webp)

O painel **Registro semanal · segunda-feira às 7 h** é a tabela que o agrônomo costuma pedir: uma leitura por semana, sempre no mesmo dia e na mesma hora.

| Parte | O que mostra |
| --- | --- |
| Linhas | As últimas 12 segundas-feiras às 7 h, da mais antiga (em cima) à mais recente (embaixo). Se hoje é segunda e ainda não deu 7 h, a mais recente é a da semana passada. |
| Coluna **Semana** | A data da segunda-feira (ex.: "28/12"). Fica presa à esquerda ao rolar a tabela de lado. |
| Uma coluna por silo | O nome do silo e o grão no cabeçalho. Cada célula traz a temperatura mais alta entre os sensores dentro do grão, na leitura mais próxima daquela segunda às 7 h. |
| Cor da célula | Uma escala de um só tom, do claro ao escuro: quanto mais escuro, mais quente. Vai de 18 °C a 35 °C ou mais. A cor é só da escala de calor, não segue os limites de cada grão. |
| Traço | Semana sem leitura. |
| Rodapé | A régua de cores, de "18 °C" a "35 °C ou mais", e a explicação do traço: "sem leitura nessa semana". |

O filtro **Silo** deixa a tabela com uma coluna só. Não há filtro de mês nesta visualização.

## Visualização Atividades

![Relatórios na visualização Atividades](img/extra-relatorios-atividades.webp)

O painel **Atividades** mostra o diário: tudo o que ficou registrado nos silos e na fazenda. O texto ao lado do título mostra quantos registros passam nos filtros (ex.: "48 de 132 registros") ou o total, quando não há filtro cortando nada.

Os registros vêm do mais recente para o mais antigo, agrupados por dia. Cada grupo tem uma faixa com o dia (ex.: "Hoje · ter., 29/12").

| Coluna | O que mostra |
| --- | --- |
| **Hora** | A hora do registro. |
| **Silo** | O nome do silo ou **Fazenda toda**. |
| **Tipo** | Uma etiqueta com ícone e cor. Veja a tabela abaixo. |
| **Quem** | Quem fez: o e-mail da conta que estava usando a plataforma, ou "Você" quando não há conta identificada. |
| **O que aconteceu** | O texto do registro (ex.: "Aeração ligada", "Feito: Vistoria semanal"). |

Tipos de registro:

| Tipo | Cor | O que registra |
| --- | --- | --- |
| Estado | Cinza-azulado | Mudança de estado do silo, e silo criado, alterado ou removido. |
| Nível | Cinza-azulado | Ajuste do nível do grão. |
| Aeração | Verde | Ventilador ligado ou desligado. |
| Aviso | Amarelo | O que foi feito com um aviso na tela [Alertas](04-alertas.md). |
| Carga | Azul | Carga planejada, mudanças de situação, entrega, cancelamento e o que o motorista marcou na [área do motorista](07-area-do-motorista.md). |
| Estoque | Verde-azulado | Entradas, saídas e ajustes. |
| Agenda | Verde-azulado | Evento agendado, feito, reaberto ou cancelado no [Calendário](08-calendario.md). |
| Equipamento | Vermelho | Calibração de sensor, feita em [Equipamentos](10-equipamentos.md). |
| Nota | Cinza-azulado | Anotação livre feita na tela do silo, e o registro de cada e-mail enviado ou simulado. |

Como os filtros agem:

- **Período**: mostra os registros dos últimos 7, 30 ou 90 dias contados a partir de agora, ou tudo.
- **Silo**: mostra só os registros daquele silo. Os registros da fazenda toda ficam de fora.
- **Tipo**: mostra só os registros daquele tipo.

A lista mostra 15 registros por página. Com mais de 15, aparece o rodapé de páginas:

| Botão ou controle | O que faz |
| --- | --- |
| Texto à esquerda | O intervalo mostrado e o total (ex.: do 1 ao 15, de 48 registros). |
| Seta para a esquerda | **Página anterior**. Desligada na primeira página. |
| Números | Vão para a página. Com muitas páginas, aparecem a primeira, a última e as vizinhas da atual, com reticências no meio. |
| Seta para a direita | **Próxima página**. Desligada na última. |

Ao mudar um filtro, a lista volta para a primeira página.

## Baixar PDF

O botão **Baixar PDF** gera um arquivo de verdade, em folha A4, e baixa na hora. O gerador de PDF só é carregado no primeiro clique, então a primeira vez pode demorar um instante.

O PDF é sempre o relatório mensal, mesmo com a tela em Semanal ou Atividades. Ele usa o mês escolhido na Mensal e o silo do filtro.

O que o PDF contém, nesta ordem:

1. **Cabeçalho**: o nome da fazenda, a cidade e o estado, "Relatório mensal" e o mês. À direita, "Gerado em", a data e a hora, e "AgroMonitor". Embaixo, uma linha verde.
2. **Resumo do mês**: os mesmos sete números da tela. A máxima vem primeiro, com o nome do silo e "(acima do limite de atenção)" quando passou do limite.
3. **Por silo**: tabela com as colunas Silo, Grão, Armazenado (t), Média (°C), Máxima (°C), Avisos, Aeração (h) e Saídas (t). A máxima acima do limite de atenção fica em negrito. Aqui aparecem todas as colunas, inclusive as que somem no celular.
4. **Registro semanal · segunda-feira às 7 h · máxima do grão (°C)**: a tabela das 12 segundas-feiras, com uma coluna por silo. Se não couber na primeira página, vai para a seguinte.
5. **Rodapé em todas as páginas**: o aviso sobre os limites e o número da página (ex.: "1 / 2"). No modo de exemplo o aviso é "Dados de exemplo, a validar com agrônomo. Limites por grão são proposta.". Com o banco ligado é "Limites por grão a validar com agrônomo.".

O que não entra no PDF: o gráfico de temperatura máxima por semana, a linha de total da tabela por silo, as cores do registro semanal e o registro de atividades.

O nome do arquivo é `relatorio-`, o nome da fazenda em minúsculas, sem acento e com hífens, e o mês. Exemplo: `relatorio-fazenda-santa-luzia-2026-12.pdf`.

Depois de baixar, aparece o aviso **PDF pronto**, com o texto "Mande para o agrônomo pelo WhatsApp ou por e-mail.". A plataforma não envia o PDF sozinha: quem manda é a pessoa.

## Imprimir

O botão **Imprimir** abre a janela de impressão do navegador. Vai para o papel a visualização que está na tela, com os filtros aplicados.

O que muda no papel:

- Somem o menu lateral, a barra de cima, a barra de baixo, os botões do cabeçalho e a barra de filtros.
- Aparece uma linha de cabeçalho só para o papel: o nome da fazenda, a cidade e o estado, o período, "Gerado em" com a data e a hora, "AgroMonitor" e "dados de exemplo". Esse último texto é fixo no código e aparece também com o banco ligado.
- Na tabela por silo, somem a etiqueta colorida do grão e a seta do fim da linha.
- A letra fica menor e os espaços encolhem, para caber mais numa folha.

Na Atividades, o papel leva só a página de registros que está na tela (até 15). Para o diário inteiro, use **Baixar CSV das atividades**.

Na mesma janela do navegador dá para escolher "Salvar como PDF". Esse PDF é uma foto da tela. O do botão **Baixar PDF** é montado à parte e traz o mês e o registro semanal juntos.

## Planilhas

O item do menu de 3 pontinhos baixa um arquivo CSV com ponto e vírgula como separador, que abre direto no Excel em português.

| Visualização | Nome do arquivo | Colunas | Linhas |
| --- | --- | --- | --- |
| Mensal | `relatorio-AAAA-MM.csv` (o mês escolhido) | Silo, Grão, Armazenado (t), Média (°C), Máxima (°C), Avisos, Aeração (h), Saídas (t) | Uma por silo do filtro. Média e aeração com uma casa. Sem amostra, "sem dado". |
| Semanal | `registro-semanal-AAAA-MM-DD.csv` (a data de hoje) | Segunda-feira 7 h e uma coluna por silo, em °C | Uma por segunda-feira. Semana sem leitura leva um traço. |
| Atividades | `atividades-AAAA-MM-DD.csv` (a data de hoje) | Quando, Silo, Tipo, Quem, O que aconteceu | Uma por registro que passa nos filtros. |

## Copiar resumo

O item **Copiar resumo** põe um texto na área de transferência, pronto para colar no WhatsApp ou no e-mail.

| Visualização | O que o texto traz |
| --- | --- |
| Mensal | Linha 1: a fazenda e o mês. Linha 2: "Máxima do mês:" com o valor e o silo, ou "sem dado". Linha 3: silos monitorados, avisos e horas de aeração. Linha 4: entradas, saídas e cargas entregues. Depois, uma linha por silo, com o grão, as toneladas, a máxima, os avisos e as horas de aeração. |
| Semanal | Linha 1: a fazenda e "registro semanal (segunda-feira às 7 h), máxima em °C". Linha 2: os nomes das colunas. Depois, uma linha por segunda-feira, com os valores separados por ponto e vírgula. |
| Atividades | Linha 1: a fazenda e o período. Depois, uma linha por registro que passa nos filtros, com quando, silo, tipo, quem e o que aconteceu. |

No modo de exemplo, o texto termina com a linha "(dados de exemplo)".

Avisos que aparecem:

| Situação | Aviso |
| --- | --- |
| Copiou | **Resumo copiado**, com "Cole na conversa com o agrônomo." |
| O navegador não deixou copiar | **Não deu para copiar**, com "Selecione o texto na tela e copie à mão." |

## Até onde vai o histórico

| O quê | Até onde vai |
| --- | --- |
| Meses que dá para escolher | Três: o atual e os dois anteriores. |
| Temperatura, no modo de exemplo | 90 dias para trás. Antes disso aparece "sem dado". |
| Temperatura, com o banco ligado | A plataforma busca os últimos 30 dias, em blocos de 6 horas (a média de cada bloco). O que é mais antigo que isso aparece como "sem dado" na Mensal e com um traço na Semanal. |
| Registro semanal | 12 segundas-feiras, cerca de 12 semanas. |
| Gráfico de máxima por semana | 13 semanas. |
| Atividades | O diário guarda os últimos 500 registros. Quando passa disso, os mais antigos saem. |
| Aeração | Depende do diário. Se os registros de "Aeração ligada" de um mês antigo já saíram dos 500, as horas daquele mês deixam de aparecer. |
| Avisos | Os avisos de agora e os já resolvidos que a plataforma guarda (até 200). |

Com um mês que começou há mais de 90 dias, a máxima e a média usam só os dias que ainda estão dentro do histórico.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Filtro sem silo (Mensal) | Em **Por silo**: "Nenhum silo neste filtro" e "Escolha outro silo ou volte para todos." O gráfico some. |
| Filtro sem silo (Semanal) | "Nenhum silo neste filtro" e "Escolha outro silo ou volte para todos." |
| Sem leitura no período | "sem dado" na Máxima do mês, na Média e na Máxima da tabela. Um traço nas células do registro semanal. |
| Gráfico sem leitura | "Sem leitura dentro do grão" e "Este silo está vazio ou os sensores ficaram acima do grão no período." |
| Atividades sem registro | "Nada neste filtro" e "Mude o silo, o tipo ou o período para ver mais." |
| Tela carregando | Um esqueleto cinza no lugar da tela, enquanto ela é baixada. |
| Banco ligado, antes da primeira leitura | O mesmo esqueleto. Se o banco não responder: "Não deu para abrir a fazenda", o motivo e o botão **Tentar de novo**. |
| Erro na tela | "Algo deu errado nesta tela", com os botões **Tentar de novo** e **Ir para o Início** e a área **Detalhes técnicos**. |
| Sem permissão | Não existe. Qualquer pessoa da fazenda vê os relatórios. |

No pé da tela fica uma nota que muda com a visualização:

- **Mensal**: explica que a média e a máxima são dos sensores dentro do grão, com uma amostra por dia, que o histórico guarda 90 dias e que o PDF traz o mês e o registro semanal juntos.
- **Semanal**: explica que vale a leitura mais próxima de segunda-feira às 7 h e que semana sem leitura aparece com um traço.
- **Atividades**: lista o que entra no diário e avisa que ele guarda os últimos 500 registros.

As três terminam com "Limites por grão são proposta, a validar com um agrônomo.". No modo de exemplo vem também "Dados de exemplo.".

Os números são calculados no momento em que a tela abre. Para atualizar com leituras novas, saia da tela e volte, ou recarregue a página.

## Quem pode fazer o quê

A tela não distingue papéis. Dono, funcionário e técnico veem os mesmos relatórios e podem baixar o PDF, imprimir, baixar a planilha e copiar o resumo. Nada é gravado por esta tela.

Com o banco ligado, cada pessoa só enxerga as fazendas em que é membro.

## No celular e no tablet

- Os sete números do resumo ficam em duas colunas, com a **Máxima do mês** ocupando a linha inteira. No computador são quatro colunas, com a máxima ocupando duas.
- Na tabela **Por silo**, as colunas **Média** e **Saídas** somem abaixo de 768 px de largura. A coluna **Aeração** some abaixo de 640 px. Ficam Silo, Armazenado, Máxima e Avisos. O PDF e a planilha trazem todas.
- O texto "média e máxima dos sensores dentro do grão" e o texto "máxima do grão em °C" somem no celular.
- O registro semanal rola de lado, com a coluna **Semana** presa à esquerda.
- Abaixo de 768 px, a Atividades troca a tabela por cartões: um por registro, com a hora, o silo, o tipo, quem fez e o texto, agrupados por dia.
- Na barra de filtros, os campos **Silo** e **Tipo** dividem a largura. Os botões de mês e de período rolam de lado se não couberem.
- No cabeçalho, os botões ficam mais apertados e o botão **Imprimir** perde o ícone, para os 3 pontinhos caberem na mesma linha.

![Relatórios no celular](img/plataforma-celular-12-relatorios.webp)

## Por dentro

| O quê | Onde |
| --- | --- |
| Tela, filtros, totais, planilhas e texto copiado | `src/pages/ReportsPage.tsx` (rota `reports` em `src/App.tsx`) |
| Contas de mês, amostras, aeração, avisos, semanas e segundas-feiras | `src/components/reports/reportUtils.ts` |
| Resumo do mês | `src/components/reports/MonthSummary.tsx` |
| Tabela por silo | `src/components/reports/MonthBySilo.tsx` |
| Gráfico de máxima por semana (Recharts) | `src/components/reports/WeeklyMaxChart.tsx` |
| Registro semanal | `src/components/reports/WeeklyLog.tsx` |
| Atividades | `src/components/reports/ActivityLog.tsx` |
| Cabeçalho que só sai no papel | `src/components/reports/PrintHeader.tsx` |
| PDF (jsPDF e jspdf-autotable, carregados sob demanda) | `src/components/reports/pdf.ts` |
| Planilha CSV | `src/lib/csv.ts` |
| Paginação | `src/components/app/Pager.tsx` |

De onde vêm os dados:

| Dado | Fonte |
| --- | --- |
| Silos, nível, estado e situação atual | `useSiloItems` em `src/lib/siloStore.ts` |
| Leituras de temperatura no passado | `measuredReading` em `src/data/siloData.ts`. No modo de exemplo são geradas no código, com 90 dias (`HISTORY_HOURS`). Com o banco ligado vêm de `src/lib/backend/readings.ts`, pela função `readings_history` do banco (30 dias, blocos de 6 h). |
| Avisos | `useAlerts` em `src/lib/alerts.ts`, com os resolvidos de `src/lib/pastAlerts.ts` |
| Horas de aeração | `aerationRuns` em `src/lib/journal.ts`, a partir do diário |
| Entradas e saídas | Movimentos do store `stock` (`src/lib/stockStore.ts`) |
| Cargas entregues | Cargas do store `logistics` (`src/lib/logisticsStore.ts`) |
| Atividades | Store `journal` (`src/lib/journal.ts`), limitado a 500 registros |
| Nome, cidade e estado da fazenda | Store `settings` (`src/lib/settingsStore.ts`) |
| Limites por grão | `limitsFor` em `src/lib/siloStore.ts`, com o padrão de `src/lib/siloRules.ts` |

A tela não salva nada. O mês, o silo, a visualização, o período e o tipo escolhidos ficam só na memória e voltam ao padrão ao sair da tela. Os arquivos (PDF e CSV) são gerados no navegador, sem passar pelo servidor.

[Voltar ao índice](Home.md)
