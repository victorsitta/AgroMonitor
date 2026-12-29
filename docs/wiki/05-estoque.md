# Estoque

A tela Estoque mostra quanto grão tem em cada silo e de cada grão, o que entrou e saiu na safra, a quebra estimada e o caderno de movimentos. Registrar um movimento aqui ajusta o nível do silo em toda a plataforma.

## Como chegar

| Caminho | Onde fica |
| --- | --- |
| Menu lateral | Grupo **Operação**, item **Estoque**. |
| Barra de baixo (celular e tablet) | Botão **Mais**, item **Estoque**. |
| Endereço | `/dashboard/stock`. O endereço antigo `/dashboard/grains` cai aqui. |
| Início | Painel **Estoque**, link **Ver estoque**. |
| Expedição | Menu de 3 pontinhos, item **Ver estoque**. |
| Menu de 3 pontinhos de um silo | Item **Registrar entrada ou saída**. Abre esta tela já com a janela de movimento naquele silo. |
| Configurações, lista de silos | Menu de 3 pontinhos do silo, item **Registrar movimento de grão**. |
| Busca | Digitar "Estoque", "toneladas", "lotes", "movimentos" ou "quebra". |

Atalho pelo endereço: `/dashboard/stock?novo=1&silo=<silo>` abre a tela com a janela **Registrar movimento** já aberta e o silo escolhido, por exemplo `?novo=1&silo=silo-a`. Ao fechar a janela, o endereço volta a ser só `/dashboard/stock`.

![Tela Estoque no computador](img/plataforma-computador-06-estoque.webp)

## De onde vem o número do estoque

Vale entender isto antes de ler a tela:

- O estoque de um silo não é uma soma dos movimentos. Ele vem do **nível informado** do silo: toneladas = capacidade do silo x altura do grão / altura do silo, arredondado para tonelada inteira. Silo no estado "vazio" conta zero.
- Os movimentos (entradas, saídas e ajustes) dizem quanto **deveria** ter.
- A diferença entre os dois é a **quebra estimada**.

Por isso, se alguém corrigir o nível do silo na janela **Atualizar estado e nível** (veja [Tela do silo](03-silo.md)), o estoque muda e a quebra muda junto.

O rodapé da tela resume a mesma ideia: o estoque vem do nível informado de cada silo, a quebra é a diferença entre o que entrou e o que o nível mostra, e os lotes e movimentos da demonstração são de exemplo.

## Cabeçalho

Mostra o título **Estoque** e o resumo: **X t armazenadas em N silos · Y t de capacidade**.

| Botão ou controle | O que faz |
| --- | --- |
| **Registrar movimento** | Abre a janela **Registrar movimento**, sem silo travado: começa no primeiro silo da lista. |
| **Baixar planilha** | Baixa um arquivo CSV com os movimentos que estão aparecendo no caderno, já com os filtros de tipo, silo e período aplicados. Veja "A planilha" abaixo. |
| 3 pontinhos (**Mais ações**), **Ver os silos** | Vai para o [Início](02-inicio.md). |
| 3 pontinhos, **Ir para a expedição** | Vai para a [Expedição](06-expedicao.md). |
| 3 pontinhos, **Ver relatório** | Vai para [Relatórios](09-relatorios.md). |

### A planilha

- Nome do arquivo: `movimentos-AAAA-MM-DD.csv`, com a data do dia.
- Colunas: **Data e hora**, **Tipo**, **Silo**, **Toneladas**, **Umidade (%)**, **Impureza (%)**, **Placa**, **Ticket**, **Carga**, **Observação**.
- As colunas são separadas por ponto e vírgula e os números usam vírgula decimal, para o Excel em português abrir direto.
- A coluna **Toneladas** vai sem sinal. O sentido está na coluna **Tipo**. No ajuste, o número negativo sai com o sinal de menos.

## Cartões de resumo

Cinco números, somando todos os silos. Eles não seguem os filtros do caderno.

| Cartão | A conta | Texto de apoio |
| --- | --- | --- |
| **Armazenado** | Soma do estoque de cada silo, pelo nível informado. | **N% da capacidade**: armazenado dividido pela capacidade total, arredondado. |
| **Espaço livre** | Capacidade total menos o armazenado. Nunca fica negativo. | **de X t no total**: a capacidade somada dos silos. |
| **Entradas na safra** | Soma de todos os movimentos do tipo entrada que estão no caderno. | **colheita que entrou nos silos** |
| **Saídas na safra** | Soma de todos os movimentos do tipo saída que estão no caderno. | **cargas que saíram** |
| **Quebra estimada** | Soma da quebra de cada silo. A quebra de um silo é o esperado menos o estoque. O esperado é entradas menos saídas mais ajustes. | **X % do que entrou**: a quebra total dividida pelo esperado total. |

Quando a quebra passa de 0,8 % do esperado, o cartão ganha um filete amarelo e o texto **acima do comum**.

"Na safra" quer dizer tudo o que está no caderno. Os cartões não têm filtro de data.

## Por grão

Um painel com uma linha por grão, do que tem mais para o que tem menos.

| Parte | O que mostra |
| --- | --- |
| Selo e nome do grão | O grão e, ao lado, os silos que guardam esse grão (exemplo: Soja, Silo A, Silo E). |
| Barra | O trilho é a capacidade somada dos silos daquele grão. A parte cheia é o estoque. O trilho do grão com mais capacidade ocupa a largura toda e os outros são proporcionais a ele. |
| Porcentagem | Estoque do grão dividido pela capacidade dos silos dele. |
| Toneladas | **X de Y t**: o estoque e a capacidade. |

O texto no canto do painel lembra: **barra cheia = capacidade dos silos**.

Este painel não tem botões.

## Por silo

Uma tabela com um silo por linha. O texto no canto explica a conta: **quebra = o que entrou menos o que o nível mostra**.

| Coluna | O que mostra |
| --- | --- |
| **Silo** | O selo do grão, o nome do silo (é um link para a [Tela do silo](03-silo.md)) e o grão. |
| **Lote** | O nome do lote e a safra (exemplo: Lote A-01 · safra 2025/26). Embaixo, o dia da primeira entrada e há quantos dias foi. Sem lote cadastrado, mostra **sem lote**. |
| **Umidade** | A umidade de entrada do lote, em %. Um triângulo amarelo aparece quando ela está acima da umidade segura do grão. |
| **Impureza** | A impureza de entrada do lote, em %. |
| **Em estoque** | As toneladas pelo nível informado, uma barrinha e a porcentagem da capacidade do silo. |
| **Esperado** | O que deveria ter pelos movimentos: entradas menos saídas mais ajustes daquele silo. |
| **Quebra** | Esperado menos em estoque, em toneladas (uma casa decimal) e em % do esperado. Um triângulo amarelo aparece quando passa de 0,8 %. O aviso completo diz para conferir o nível informado ou procurar perda. |
| **Último movimento** | Há quanto tempo foi o movimento mais recente daquele silo, ou **nenhum**. |
| Ações | O botão **Registrar** e o menu de 3 pontinhos. |

Umidade segura usada na comparação (valor de referência por grão): soja 14 %, milho 14 %, trigo 13 %, feijão 14 %, arroz 13 %, café 12 %. Para outro grão, 14 %.

Os lotes vêm prontos nos dados de exemplo (um por silo da Fazenda Santa Luzia). Esta tela não tem botão para criar nem editar lote.

| Botão ou controle | O que faz |
| --- | --- |
| Nome do silo | Abre a [Tela do silo](03-silo.md). |
| **Registrar** | Abre a janela **Registrar movimento** já com aquele silo escolhido. |
| 3 pontinhos, **Ver silo** | Abre a tela do silo. |
| 3 pontinhos, **Ver movimentos do silo** | Filtra o caderno de movimentos por aquele silo, volta o tipo para **Todos** e rola a tela até o caderno. |
| Paginação | Aparece com mais de 10 silos. Mostra 10 por página. |

## Caderno de movimentos

É o histórico de entradas, saídas e ajustes, do mais novo para o mais velho. Fica embaixo da tabela **Por silo** e tem a sua própria barra de filtros.

### Filtros

| Botão ou controle | O que faz |
| --- | --- |
| **Todos**, **Entradas**, **Saídas**, **Ajustes** | Escolhe o tipo de movimento. O número ao lado de cada um conta os movimentos daquele tipo dentro do silo e do período escolhidos. |
| Filtro de silo | **Todos os silos** ou um silo (exemplo: **Silo A · Soja**). |
| Filtro de período | **Últimos 30 dias**, **Últimos 90 dias** (é o que vem escolhido) ou **Safra toda**. |

Os filtros valem para o caderno, para o **Saldo no filtro** e para a planilha do botão **Baixar planilha**. Não mudam os cartões de resumo nem as tabelas de cima.

### Tabela

No canto do painel **Movimentos** aparece **N de T**: quantos movimentos passaram nos filtros e quantos existem no total.

| Coluna | O que mostra |
| --- | --- |
| **Data e hora** | Quando o movimento foi registrado (dia, mês, hora e minuto). |
| **Tipo** | Selo **Entrada** (verde), **Saída** (azul) ou **Ajuste** (cinza). |
| **Silo** | O nome do silo, com link para a tela dele. |
| **Toneladas** | Com sinal: entrada com mais, saída com menos, ajuste com o sinal que foi digitado. |
| **Umidade** | A umidade anotada no movimento, em %. Um traço quando não foi informada. |
| **Impureza** | A impureza anotada, em %. Um traço quando não foi informada. |
| **Placa ou ticket** | A placa do caminhão e, se houver, o número do ticket. Sem placa, mostra só **Ticket N**. Sem os dois, um traço. |
| **Observação** | A observação do movimento. Quando o movimento veio de uma carga, começa com o link **Carga C-1044**. |

| Botão ou controle | O que faz |
| --- | --- |
| Nome do silo | Abre a [Tela do silo](03-silo.md). |
| **Carga C-...** | Abre a [Expedição](06-expedicao.md) naquela carga (`/dashboard/shipping?carga=<número>`). A tela rola até a carga e a destaca. |
| Paginação | Aparece com mais de 10 movimentos. Mostra 10 por página. |

No pé do painel: **Saldo no filtro: +X t**. É a soma das entradas e dos ajustes menos as saídas, só dos movimentos que estão aparecendo.

O caderno não tem botão para editar nem apagar um movimento. Para corrigir um lançamento errado, registre um **Ajuste** com a diferença.

## Janela "Registrar movimento"

![Janela Registrar movimento](img/extra-estoque-movimento.webp)

Abre pelo botão **Registrar movimento** do cabeçalho, pelo **Registrar** de uma linha, pelo botão do caderno vazio, pelo item **Registrar entrada ou saída** do menu de um silo ou pelo endereço com `?novo=1`.

O texto de cima diz: **Entrada, saída ou acerto de estoque. O nível do silo acompanha.**

O formulário sempre abre limpo. A data do movimento é a hora em que ele é salvo: não há campo de data.

| Campo | O que é | Regras |
| --- | --- | --- |
| **Tipo** | **Entrada**, **Saída** ou **Ajuste**. | Obrigatório. Começa em **Entrada**. |
| **Silo** | O silo do movimento, com o grão. Embaixo aparece a situação dele: **X t de Y t · cabem mais Z t**. | Obrigatório. Vem escolhido quando a janela foi aberta a partir de um silo. Sem silo: **Escolha o silo.** |
| **Toneladas** | O peso do movimento. A dica muda com o tipo: **Peso líquido da carga que entrou** (entrada), **Peso líquido do ticket da balança** (saída) ou **Positivo soma, negativo tira** (ajuste). | Obrigatório. Aceita vírgula ou ponto. O campo anda de 0,1 em 0,1, e o navegador pode recusar um valor com mais de uma casa decimal. Veja as mensagens de erro abaixo. |
| **Umidade (%)** | A umidade do grão no movimento. A dica mostra o limite do grão: **Seguro para Soja: até 14 %**. | Não é obrigatório. De 0 a 40. |
| **Impureza (%)** | A impureza do grão no movimento. | Opcional. De 0 a 20. |
| **Placa** | A placa do caminhão. | Opcional. Até 8 caracteres. Fica em maiúsculas sozinha. |
| **Ticket da balança** | O número do ticket. | Opcional. Texto livre. |
| **Observação** | Texto livre: talhão, motorista, motivo do ajuste. | Opcional. |

### Regras e mensagens das toneladas

A mensagem aparece embaixo do campo **Toneladas** depois da primeira tentativa de salvar.

| Situação | Mensagem |
| --- | --- |
| Campo vazio | **Informe as toneladas.** |
| Entrada ou saída com zero ou número negativo | **As toneladas precisam ser maiores que zero.** |
| Ajuste igual a zero | **Um ajuste de zero não muda nada.** |
| Saída maior que o estoque do silo | **Só tem X t no Silo A: a saída não pode passar disso.** |
| Entrada maior que o espaço livre do silo | **Só cabem mais X t no Silo A.** |
| Ajuste negativo maior que o estoque | **O ajuste tira mais do que tem (X t).** |
| Ajuste positivo que passa da capacidade | **O ajuste passa da capacidade (X t).** |

O estoque e o espaço livre usados nessas contas são os do nível informado do silo naquele momento.

### Aviso de umidade

Se a umidade digitada passa da umidade segura do grão daquele silo, aparece uma faixa amarela: **Umidade acima do seguro para Soja: secar ou aerar antes de guardar.** É só um aviso: não impede de salvar.

### Rodapé da janela

- Com tudo certo, mostra a prévia: **Depois: X t no Silo A**.
- Enquanto falta algo, mostra: **Fica no diário do silo.**

| Botão | O que faz |
| --- | --- |
| **Cancelar** | Fecha a janela sem salvar. |
| **Registrar entrada**, **Registrar saída** ou **Registrar ajuste** | Salva o movimento. O nome do botão acompanha o tipo. A tecla Enter faz o mesmo. |

### O que acontece ao salvar

1. O movimento entra no topo do caderno, com a data e a hora de agora e um código que começa com E (entrada), S (saída) ou A (ajuste). As toneladas são guardadas com até duas casas decimais.
2. O nível do silo é recalculado: o estoque de antes, mais ou menos o movimento, vira altura de grão (arredondada para 0,1 m). O número **Em estoque** muda nesta tela, no Início e na tela do silo.
3. O estado do silo acompanha: se o estoque chega a zero, o silo passa para "vazio". Se estava "vazio" e recebeu grão, passa para "armazenando". Nos outros casos o estado não muda.
4. O diário do silo ganha uma linha do tipo Estoque: "Entrada de X t", "Saída de X t" ou "Ajuste de X t", seguida da observação.
5. Aparece a mensagem **Entrada registrada no Silo A** (ou **Saída registrada**, **Ajuste registrado**), com o resumo: as toneladas com sinal e o nível novo em metros e toneladas.
6. A janela fecha.

Como o estoque vem do nível, e o nível é arredondado para 0,1 m, o número **Em estoque** pode não bater tonelada por tonelada com o movimento. A diferença aparece na coluna **Quebra**.

Mudar o nível também muda os avisos: sensores que ficam acima do grão deixam de contar. Veja [Alertas](04-alertas.md).

## Ligação com as cargas da Expedição

Quando uma carga é marcada como **entregue**, o estoque baixa sozinho. Isso vale para a entrega marcada na [Expedição](06-expedicao.md) e para a marcada pelo motorista na [Área do motorista](07-area-do-motorista.md).

O que o sistema faz na entrega:

1. Cria no caderno um movimento do tipo **Saída** no silo da carga.
2. As toneladas são o peso líquido do ticket da balança (peso bruto menos a tara). Se a carga não tem ticket, vale o peso planejado.
3. A umidade, a impureza e o número do ticket vão junto. A observação fica "Carga C-... para" e o nome do comprador.
4. O movimento guarda o número da carga. É por isso que o caderno mostra o link **Carga C-...**.
5. O nível do silo baixa, como em qualquer saída.
6. O diário do silo ganha duas linhas: a saída do estoque e a carga entregue.

A mesma carga nunca baixa o estoque duas vezes, mesmo que a fazenda e o motorista marquem a entrega quase ao mesmo tempo.

Não achamos no código nada que apague a saída quando uma entrega é desfeita ou a carga é cancelada depois. Nesse caso o acerto é manual, com um **Ajuste**.

No sentido contrário, o menu de 3 pontinhos do cabeçalho leva à Expedição (**Ir para a expedição**), e o menu de qualquer silo tem **Planejar carga deste silo**.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Caderno vazio com os filtros atuais | **Nenhum movimento com esses filtros**. "Mude o período ou o silo, ou registre a primeira entrada." e o botão **Registrar movimento**, que abre a janela já no silo do filtro. |
| Silo sem lote | **sem lote** na coluna **Lote** e um traço em **Umidade** e **Impureza**. |
| Silo sem movimento | **nenhum** na coluna **Último movimento**. O esperado e a quebra ficam em zero ou negativos, porque nada entrou no caderno. |
| Fazenda sem silos | O resumo mostra zero, os painéis **Por grão** e **Por silo** ficam sem linhas e a janela de movimento responde **Escolha o silo.** |
| Carregando | Enquanto a tela é baixada, aparece o desenho cinza de uma tela (cabeçalho, cinco números e painéis). |
| Erro | **Algo deu errado nesta tela**, com o botão **Tentar de novo**. |

## Quem pode fazer o quê

A tela mostra os mesmos botões para todos os papéis. A diferença está no banco de dados:

| Papel | O que consegue |
| --- | --- |
| Dono | Vê tudo, registra movimentos e baixa a planilha. |
| Funcionário | O mesmo que o dono nesta tela. |
| Técnico | Só olha e baixa a planilha. O banco não aceita gravação do técnico nos dados da fazenda: um movimento registrado por ele aparece só no navegador dele e o selo do topo passa a mostrar um erro de gravação. |

No modo de exemplo (sem banco configurado) não há papéis: tudo fica guardado só no navegador.

## No celular e no tablet

![Tela Estoque no celular](img/plataforma-celular-06-estoque.webp)

- Os cartões de resumo ficam em duas colunas. **Quebra estimada** ocupa a linha inteira embaixo.
- No cabeçalho, os botões ficam mais apertados e **Baixar planilha** perde o ícone, para os 3 pontinhos caberem na mesma linha.
- **Por grão**: a barra desce para uma linha própria embaixo do nome.
- **Por silo** vira uma lista de cartões, sem rolar de lado. Cada cartão mostra o silo (link), as toneladas e a porcentagem, o grão, o lote com a data de entrada, a quebra (com o selo **alta** quando passa de 0,8 %), a umidade de entrada (com o selo **acima do seguro** quando for o caso) e o último movimento. A coluna **Esperado** e a impureza não aparecem no cartão.
- O botão **Registrar** de cada silo vira só o ícone de mais no celular. O texto volta em telas maiores.
- O texto explicativo no canto do painel **Por silo** some no celular.
- **Movimentos** também vira lista de cartões: selo do tipo, silo, toneladas com sinal, e embaixo a data, a placa, o ticket, a umidade e a impureza. A carga e a observação ficam numa terceira linha.
- No tablet (tabela, mas tela média), as colunas **Impureza**, **Esperado** e **Último movimento** da tabela **Por silo** se escondem, e as colunas **Umidade**, **Impureza** e **Observação** do caderno também. O link da carga passa para a coluna **Placa ou ticket**.
- Os filtros de silo e de período dividem a largura da tela no celular.
- A janela **Registrar movimento** ocupa quase a tela toda e os campos ficam em uma coluna só.

## Por dentro

| Assunto | Onde está |
| --- | --- |
| Tela | `src/pages/StockPage.tsx` |
| Cartões de resumo | `src/components/stock/StockStats.tsx` |
| Por grão | `src/components/stock/GrainBars.tsx` |
| Por silo | `src/components/stock/SiloStockTable.tsx` |
| Caderno de movimentos | `src/components/stock/MovementsTable.tsx` |
| Janela de movimento | `src/components/stock/MovementDialog.tsx` |
| Filtros, formatação e planilha | `src/components/stock/stockUtils.ts`, `src/lib/csv.ts` |
| Regras do estoque | `src/lib/stockStore.ts`: `addMovement`, `stockBySilo`, `stockByGrain` |
| Nível e estado do silo | `src/lib/siloStore.ts`: `tonsAt`, `levelFor`, `moveTons` |
| Baixa pela Expedição | `src/lib/logisticsStore.ts`: `setLoadStatus` |
| Umidade segura por grão | `src/data/grains.ts`: `safeMoisture` |
| Dados de exemplo | `src/data/farm.ts`: `seedStock` |

De onde vêm os dados e o que é salvo:

- Lotes e movimentos ficam no store `stock`, com duas listas: `lots` e `movements`. Cada movimento tem `id`, `at`, `type`, `siloId`, `tons` e, se houver, `moisture`, `impurity`, `plate`, `ticket`, `note` e `loadId`.
- O nível e o estado de cada silo ficam no store `silos`. `addMovement` grava o movimento, chama `moveTons` para ajustar o nível e escreve no diário (store `journal`, tipo `estoque`).
- As contas da tela são feitas na hora, por `stockBySilo`: `expectedT = entradas - saídas + ajustes` e `shrinkT = expectedT - toneladas pelo nível`.
- No modo de exemplo, os stores ficam no `localStorage` do navegador, com o prefixo `agromonitor_demo_`.
- Com o banco ligado, cada store é um documento JSON na tabela `farm_state` do Supabase, sincronizado por `src/lib/backend/sync.ts`. Fazenda nova começa com o caderno vazio e sem lotes. Veja [Banco de dados](15-banco-de-dados.md).

[Voltar ao índice](Home.md)
