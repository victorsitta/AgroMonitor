# Área do motorista

É a página que o motorista abre no celular para acompanhar a carga dele. Ele vê o que vai levar, marca cada etapa com um botão grande e, se quiser, compartilha a posição do caminhão com a fazenda.
O motorista não tem conta, não tem senha e não entra na plataforma: ele usa só o link da carga.

## Como chegar

- Endereço: `/carga/` seguido do código da carga. Exemplo: `/carga/MLIMA1046X`.
- Não há menu que leve a esta página. O motorista chega pelo link que a fazenda manda.
- A página fica fora da plataforma: não tem menu lateral, não tem busca e não pede login.

![Área do motorista no celular](img/plataforma-celular-15-area-do-motorista.webp)

## Como o link é criado e enviado

Cada carga tem um link só dela.

- **Criação**: quando a carga é planejada na [Expedição](06-expedicao.md), o sistema sorteia um código de 10 letras e números. O código não usa 0, O, 1 nem I, para ser fácil de ler e de ditar por telefone. São mais de um quatrilhão de combinações, então não dá para adivinhar.
- **O link**: é o endereço do site, mais `/carga/`, mais o código.
- **Com o banco ligado**: a fazenda publica o link no banco junto com um resumo da carga (só o que o motorista precisa ver). Esse resumo é regravado toda vez que a carga muda: dia, toneladas, motorista, recado ou situação.

A fazenda manda o link por um destes caminhos, todos na Expedição:

| Onde | Item | O que faz |
| --- | --- | --- |
| Menu de 3 pontinhos da carga | **Copiar link do motorista** | Copia o link. Aparece "Link copiado". Depois é só colar onde quiser. |
| Menu de 3 pontinhos da carga | **Mandar link por WhatsApp** | Abre o WhatsApp no número do motorista, com a mensagem pronta e o link. |
| Janela **Editar carga**, caixa **Link do motorista** | Os mesmos dois itens | Mesma coisa, de dentro da janela. |
| Painel **Cargas na estrada** (visualização **Rota**) | Os mesmos dois itens, mais **Ligar para (nome)** | Mesma coisa, para quem já está na estrada. |

A mensagem do WhatsApp é: "Olá, (primeiro nome)! Sua carga C-1046 (Silo E → Cooperativa Vale Verde) está marcada. Abra este link para marcar as etapas e a fazenda acompanhar: (link)".

Os itens de copiar e de mandar ficam desligados quando a carga já foi entregue ou cancelada.

O link funciona como a chave da carga: quem tem o link consegue marcar as etapas. Mande só para o motorista que vai levar.

## Cabeçalho

No topo aparece o nome da fazenda (exemplo: Fazenda Santa Luzia) e, embaixo, "Área do motorista". No rodapé, "AgroMonitor".

## Painel da carga

O primeiro bloco tem o título "Carga" com o código (exemplo: "Carga C-1046") e, à direita, um selo com a etapa atual.

| Linha | O que mostra | De onde vem |
| --- | --- | --- |
| Silo → comprador | De qual silo sai e para quem vai. Exemplo: "Silo E → Cooperativa Vale Verde". | Silo e contrato da carga. |
| **Quanto** | As toneladas planejadas e o grão. Exemplo: "37 t de soja". | Toneladas da carga e grão do silo. |
| **Quando** | O dia e o turno. Exemplo: "Hoje, 29 de dezembro · manhã". Mostra **Hoje**, **Amanhã** ou **Ontem** quando for o caso. | Dia e período da carga. |
| **Destino** | O local de descarga. | O local ou a cidade do contrato. Se não houver, o nome do comprador. |
| **Motorista** | O nome do motorista. | Só aparece se a carga tem motorista definido. |
| **Caminhão** | Tipo e placa. Exemplo: "Bitrem" e a placa. | Só aparece se a carga tem motorista definido. |
| **Recado** | O recado que a fazenda escreveu. Exemplo: "pegar a nota na balança". | O campo **Recado para o motorista** da carga. Só aparece se houver recado. |

O selo do topo mostra a etapa mais adiantada entre o que o motorista marcou e o que a fazenda marcou. Antes da primeira etapa, mostra **Planejada**. Se a fazenda cancelou, mostra **Cancelada**.

## Painel Etapas

### O botão do próximo passo

Embaixo do título "Próximo passo" há um único botão grande. Ele sempre mostra a próxima etapa. Não dá para pular etapa nem voltar por ele: só a próxima.

As etapas, na ordem:

| Ordem | Texto do botão | Como fica depois de marcada | Situação da carga na Expedição |
| --- | --- | --- | --- |
| 1 | **Estou a caminho** | A caminho da fazenda | **Aguardando** |
| 2 | **Comecei a carregar** | Carregando | **Carregando** |
| 3 | **Carreguei, saindo** | Saiu da fazenda | **Em viagem** |
| 4 | **Na estrada** | Na estrada | **Em viagem** |
| 5 | **Chegando, descarregando** | Chegando, descarregando | **Em viagem** |
| 6 | **Entreguei** | Entregue | **Entregue** |

O que acontece a cada toque (etapas 1 a 5):

- A etapa é gravada com a hora. Se o motorista está compartilhando a posição, a posição daquele momento vai junto.
- Aparece na tela o nome da etapa e "A fazenda já foi avisada."
- Na fazenda, a situação da carga muda na Expedição, o caminhão muda de cor no mapa e entra uma linha no diário do silo, como: Carga C-1046: motorista marcou "Estou a caminho" às 06:10.
- A marcação do motorista só avança a carga. Se a fazenda já tinha marcado uma etapa mais adiante, a situação não volta.
- Se a internet falhar, aparece "Não deu para marcar agora", com "Confira a internet e toque de novo."

A etapa 6, **Entreguei**, não grava direto: ela abre a janela **Confirmar entrega**.

Se a fazenda marcar uma etapa pela Expedição (por exemplo **Saiu**), a página do motorista acompanha: as etapas até ali aparecem como feitas e o botão passa para a seguinte.

### A linha do tempo

Embaixo do botão ficam as seis etapas em lista:

- Etapa já feita: bolinha verde com um visto, o nome da etapa e a hora em que foi marcada. Se quem marcou foi a fazenda, aparece "feito" no lugar da hora.
- Próxima etapa: linha destacada, com a palavra "agora".
- Etapas seguintes: número da ordem e o texto do botão, em cinza.

Quando a carga está entregue, o botão dá lugar à frase "Entrega confirmada. Obrigado!". Quando a fazenda cancelou a carga, aparece "A fazenda cancelou esta carga. Se tiver dúvida, ligue para lá."

### Menu de 3 pontinhos das etapas

| Item | O que faz |
| --- | --- |
| **Desfazer último passo** | Tira a última etapa que o motorista marcou, para corrigir um toque errado. A situação da carga na fazenda volta para a de antes. Fica desligado quando não há etapa marcada ou quando a última é a entrega. Aparece "Último passo desfeito". |
| **Ligar para a fazenda** | Abre a ligação para o telefone do primeiro contato cadastrado em [Configurações](11-configuracoes.md). Só aparece se houver esse telefone. |
| **Abrir destino no Google Maps** | Abre o Google Maps com a rota até o destino. Só aparece se o contrato tiver as coordenadas do local de descarga. |
| **Abrir destino no Waze** | Abre o Waze com a navegação até o destino. Só aparece se o contrato tiver as coordenadas. |

A entrega confirmada não se desfaz por aqui. Se o peso ou o ticket ficou errado, o motorista avisa a fazenda.

## Janela Confirmar entrega

Quando abre: ao tocar em **Entreguei**.

No topo: "Confirmar entrega" e "Copie do ticket da balança. Eram 37 t marcadas."

| Campo | O que é | Regras |
| --- | --- | --- |
| **Número do ticket** | O número impresso no ticket da balança. | Obrigatório, com pelo menos 2 caracteres. Senão aparece "Confira o número no ticket." |
| **Peso líquido (t)** | O peso líquido do ticket, em toneladas. Exemplo: 36,8. | Obrigatório. Maior que zero e no máximo 100 t, com até duas casas. Fora disso aparece "Informe um peso entre 0 e 100 t." Se o peso ficar mais de 25% diferente do planejado, aparece o aviso "Bem diferente das 37 t marcadas. Confira antes de confirmar." O aviso não trava. |
| **Observação** | Um texto livre. Exemplo: "fila na balança, desconto por umidade". | Opcional. |

| Botão | O que faz |
| --- | --- |
| **Confirmar entrega** | Grava a entrega. Fica desligado enquanto o número ou o peso não estiverem certos. |
| **Voltar** | Fecha a janela sem entregar. |

O que acontece ao confirmar:

- Na página do motorista aparece "Entrega confirmada", com o peso, o número do ticket e "Boa viagem de volta!". O botão de próximo passo some.
- Na fazenda, a carga passa para **Entregue**, com o número do ticket e o peso líquido informados.
- O estoque do silo baixa com esse peso líquido, e o contrato soma esse peso como entregue. É a mesma baixa descrita em [Expedição](06-expedicao.md), na parte "O que a entrega faz".
- A umidade e a impureza ficam em zero no registro, porque o motorista não informa esses números. A fazenda confere depois pelo ticket de papel.
- No diário do silo entra uma linha como: Carga C-1046: motorista marcou "Entreguei" às 11:42 · ticket 48260 · 36,8 t líquido.
- A mesma carga não baixa o estoque duas vezes, mesmo que a fazenda e o motorista marquem a entrega quase juntos.
- O banco não aceita uma segunda entrega para a mesma carga.
- Se a internet falhar, aparece "Não deu para confirmar agora", com "Confira a internet e toque de novo."

## Painel Minha posição

Serve para a fazenda ver o caminhão no mapa da visualização **Rota** da Expedição. É opcional: a carga pode ser levada e entregue sem compartilhar a posição.

| Botão ou controle | O que faz |
| --- | --- |
| **Compartilhar minha posição** | Liga o envio. Na primeira vez, o celular pergunta se o site pode usar a localização. |
| **Parar de compartilhar** | Desliga o envio na hora. É o mesmo botão, que muda de nome quando o envio está ligado. |

Como funciona:

- **Quando pede permissão**: só quando o motorista toca em **Compartilhar minha posição**. A página nunca pede a localização sozinha ao abrir. A única exceção: se o envio já estava ligado e a página foi recarregada na mesma aba, ele volta a ligar sem novo toque.
- **De quanto em quanto tempo envia**: a primeira posição vai na hora. Depois, uma nova posição é enviada quando passaram 30 segundos desde a última, ou quando o caminhão andou 200 metros, o que vier primeiro. O banco ainda ignora posições que cheguem menos de 15 segundos depois da anterior.
- **O que é enviado**: latitude, longitude, velocidade em km/h e a precisão em metros. Nada mais.
- **Como parar**: tocar em **Parar de compartilhar**, ou fechar a página. O envio só acontece com a página aberta.
- **Depois da entrega ou do cancelamento**: o botão fica desligado e aparece "A carga já foi entregue: não precisa mais compartilhar." Se o envio estava ligado nessa hora, feche a página para ter certeza de que parou.

Os textos que aparecem embaixo do botão:

| Situação | Texto |
| --- | --- |
| Desligado | "Ligue para a fazenda ver o caminhão no mapa." |
| Esperando a permissão | "Pedindo permissão ao celular…" |
| Ligado | "Enviando enquanto esta página estiver aberta." |
| Permissão negada | "O celular bloqueou a localização. Libere nas configurações do navegador e toque de novo." |
| Aparelho sem localização | "Este aparelho não informa a localização." O botão fica desligado. |
| Falha ao pegar ou enviar a posição | "Não deu para pegar a posição agora. Vamos tentar de novo sozinhos." |

Depois do primeiro envio aparece também "Posição enviada agora" (ou "há 40 s", "há 3 min"), com a velocidade quando o caminhão está andando.

No fim do painel fica o aviso de uso: "A fazenda usa sua posição só para acompanhar esta entrega. Ela para de ser enviada quando você fecha a página."

A última linha da página diz como ela está funcionando: "Tudo o que você marca aqui chega na hora para a fazenda." (com o banco ligado) ou "Modo exemplo: funciona neste navegador, junto com a tela da fazenda." (sem banco).

## Validade do link

Com o banco ligado:

- O link vale até o fim do sétimo dia depois do dia da carga. Uma carga marcada para o dia 10 abre até as 23:59 do dia 17.
- Se a fazenda mudar o dia da carga, a validade acompanha o dia novo.
- Quando o motorista confirma a entrega, o banco encurta a validade para no máximo 2 dias a partir daquele momento. Ele ainda consegue consultar a carga nesse tempo, mas o link não dura para sempre.
- Depois de vencido, o link não abre a carga e não aceita etapa nem posição.

No modo exemplo (sem banco) não há validade. O link abre enquanto a carga existir neste navegador. Uma carga criada no modo exemplo só abre no mesmo navegador em que foi criada.

## Link errado ou vencido

Se o código não existe, foi digitado errado ou venceu, a página mostra:

- Título: "Carga não encontrada".
- Bloco: "Link não encontrado ou vencido".
- Texto: "Este link não abre mais nenhuma carga. Pode ter vencido ou ter sido digitado errado."
- Orientação: "Fale com a fazenda e peça um link novo pelo WhatsApp."

A página dá a mesma resposta para link que nunca existiu e para link vencido. Assim, quem tenta adivinhar um código não descobre se chegou perto.

Letras minúsculas e espaços sobrando não atrapalham: o sistema passa o código para maiúsculas antes de procurar.

## O que o motorista não consegue ver nem fazer

O motorista é um visitante sem conta. O banco foi montado para ele alcançar só a carga do link dele, e nada mais.

O que ele **não vê**:

- Outras cargas, de qualquer motorista.
- O estoque, os silos, as temperaturas, os avisos e os relatórios.
- Os contratos (totais vendidos, prazos, saldos) e os outros compradores.
- Os outros motoristas, a equipe da fazenda e as configurações.
- O trajeto de outros caminhões.

O que ele vê é só o resumo que a fazenda publicou para aquela carga: nome da fazenda, telefone de contato da fazenda, silo, grão, comprador, local de descarga, toneladas, dia, turno, nome dele, caminhão, situação e recado. Mais as etapas e a última posição daquela mesma carga.

O que ele **não faz**:

- Não muda toneladas, dia, silo, comprador nem motorista da carga.
- Não cancela a carga.
- Não desfaz uma entrega confirmada.
- Não confirma a entrega duas vezes.
- Não pula etapa nem volta etapa pelo botão: a página só oferece a próxima.
- Não cria carga, não mexe no estoque direto e não entra em nenhuma tela da plataforma.

### As regras do banco, em palavras simples

As tabelas do banco são trancadas. Um visitante sem conta não lê nem grava em nenhuma delas. Para o motorista existem só quatro portas, e cada uma faz uma coisa só. Todas pedem o código do link, que vale como a senha da carga.

| Função do banco | O que faz | O que confere antes |
| --- | --- | --- |
| `driver_load` | Devolve o resumo da carga, as etapas e a última posição. | Se o link existe e não venceu. Se não, não devolve nada. |
| `driver_event` | Grava uma etapa. | Se o link existe e não venceu. Se o nome da etapa é um dos seis aceitos. Se a entrega já não foi confirmada antes. Na entrega, encurta a validade do link para no máximo 2 dias. |
| `driver_undo` | Apaga a última etapa da carga. | Se o link existe e não venceu. Se a última etapa não é a entrega (a entrega não se apaga). |
| `driver_position` | Grava uma posição do caminhão. | Se o link existe e não venceu. Se a latitude e a longitude são números válidos. Se já passaram 15 segundos desde a última posição. |

Por que isso é seguro:

- Cada função descobre sozinha, pelo código, de qual fazenda e de qual carga se trata. O motorista não consegue apontar para outra carga nem para outra fazenda.
- As funções não devolvem nada além do que está na tabela acima. Não existe função de motorista que leia estoque, contrato ou silo.
- A página do motorista lê uma cópia resumida da carga, gravada pela fazenda. Ela não lê os dados completos da fazenda.
- Quem enxerga as etapas e as posições é só a equipe da fazenda, com login: todo membro lê, e só dono e funcionário gravam ou apagam.

## Estados da tela

| Situação | O que aparece |
| --- | --- |
| Abrindo | "Abrindo a carga…", com um giro de espera. |
| Link errado ou vencido | "Carga não encontrada" e "Link não encontrado ou vencido", com os textos descritos acima. |
| Sem internet ao abrir | "Carga não encontrada", bloco "Sem conexão", com "Não deu para abrir a carga agora. Confira a internet e tente de novo." e "Fale com a fazenda e peça um link novo pelo WhatsApp." |
| Carga planejada, sem etapa | Selo **Planejada** e o botão **Estou a caminho**. |
| Enquanto grava uma etapa | O botão mostra um giro e fica desligado até terminar. |
| Carga entregue | Selo **Entregue**, a frase "Entrega confirmada. Obrigado!" e o botão de posição desligado. |
| Carga cancelada pela fazenda | Selo **Cancelada**, a frase "A fazenda cancelou esta carga. Se tiver dúvida, ligue para lá." e o botão de posição desligado. |
| Falha ao marcar, confirmar ou desfazer | "Não deu para marcar agora", "Não deu para confirmar agora" ou "Não deu para desfazer agora". |

A página busca os dados ao abrir e de novo sempre que volta a ficar visível (por exemplo, quando o motorista volta do WhatsApp para o navegador). Uma mudança feita pela fazenda aparece nessa hora.

## Quem pode fazer o quê

| Quem | O que consegue |
| --- | --- |
| Motorista (qualquer pessoa com o link) | Ver a carga do link, marcar as etapas, desfazer a última etapa, confirmar a entrega e compartilhar a posição. Sem conta e sem senha. |
| Dono e funcionário | Criam a carga, mandam o link e acompanham tudo pela [Expedição](06-expedicao.md). No banco, só eles gravam o link. |
| Técnico | A plataforma não esconde os botões dele, mas no banco ele só lê: não grava carga nem link. |

## No celular e no tablet

A página foi feita primeiro para o celular. A letra é maior e o contraste é alto, porque ela é lida na estrada, com sol.

- Os botões principais são grandes e ocupam a largura toda: o do próximo passo, o de posição e o **Confirmar entrega**.
- No tablet e no computador a página é a mesma: uma coluna só, estreita, no centro da tela. Nada muda de lugar nem some.
- A janela **Confirmar entrega** ocupa quase a tela toda no celular e abre o teclado de números nos campos de ticket e de peso.

## Por dentro

Arquivos principais:

| Arquivo | Para que serve |
| --- | --- |
| `src/App.tsx` | A rota `/carga/:token`, pública, fora da casca da plataforma e sem proteção de login. |
| `src/pages/DriverPage.tsx` | A página: cabeçalho, painel da carga, etapas, posição e os avisos. |
| `src/components/driver/useDriverLoad.ts` | Busca a carga do link e faz as ações (avançar, desfazer, enviar posição) nos dois modos: exemplo e ao vivo. |
| `src/components/driver/StageTimeline.tsx` | O botão do próximo passo e a linha do tempo. |
| `src/components/driver/DeliverDialog.tsx` | A janela **Confirmar entrega**. |
| `src/components/driver/PositionSharing.tsx` | O compartilhar posição: 30 segundos (`SEND_EVERY_MS`) ou 200 metros (`SEND_EVERY_M`). |
| `src/components/driver/links.ts`, `driverMenu.ts` | Montagem do link, mensagem do WhatsApp, links do Google Maps e do Waze, itens de menu da Expedição. |
| `src/lib/driverStore.ts` | A lista de etapas (`STAGES`), os textos, a ligação entre etapa e situação da carga (`STAGE_STATUS`), `addEvent`, `undoEvent`, `addPosition`. |
| `src/lib/logisticsStore.ts` | O sorteio do código (`newToken`) e `ensureLoadToken`, que dá um código a cargas antigas que ainda não tinham. |
| `src/lib/backend/driver.ts` | O lado do banco: `publishLoadLink`, `fetchDriverLoad`, `sendDriverEvent`, `sendDriverUndo`, `sendDriverPosition` e a escuta ao vivo da fazenda (`subscribeRoute`). A validade de 7 dias está em `LINK_DAYS`. |
| `supabase/03_motorista.sql` | As três tabelas, as quatro funções e as regras de acesso. |

De onde vêm os dados e onde são salvos:

- **Tabela `load_links`**: uma linha por carga, com o código, a fazenda, o código da carga, o resumo (`summary`) e a validade (`expires_at`). O banco só aceita código com 8 a 16 letras maiúsculas e números.
- **Tabela `load_events`**: uma linha por etapa marcada, com hora, posição do momento, observação, número do ticket e peso líquido.
- **Tabela `load_positions`**: uma linha por posição, com hora, latitude, longitude, velocidade e precisão.
- As três tabelas têm RLS ligada. O visitante sem conta (`anon`) não tem permissão em nenhuma delas: ele só pode executar as quatro funções `driver_*`, que rodam como `security definer`.
- As tabelas `load_events` e `load_positions` estão no Realtime. A Expedição, quando aberta, recebe cada etapa e cada posição nova e atualiza a carga, o diário, o estoque (na entrega) e o mapa.
- **Modo exemplo** (sem banco): não há tabela. A página lê e grava nos guarda-dados deste navegador (`logistics` e `driver`, no localStorage). Por isso a tela da fazenda, aberta no mesmo navegador, vê tudo na hora.
- O navegador do motorista guarda só uma marca de que o envio de posição estava ligado (`agromonitor_share_` mais o código, no sessionStorage). Ela some ao fechar a aba.

Limites que vale conhecer:

- A ordem das etapas é garantida pela página, que só oferece o próximo passo. O banco confere o nome da etapa e impede a segunda entrega, mas não confere a ordem.
- A validade é regravada como "dia da carga mais 7 dias" toda vez que a fazenda salva a carga. Isso inclui o momento em que a Expedição registra a entrega marcada pelo motorista. Na prática, o prazo de 2 dias depois da entrega pode voltar a ser o de 7 dias depois do dia da carga.
- A situação da carga e a baixa no estoque são aplicadas pela tela Expedição ao receber a etapa ao vivo. Se nenhum aparelho da fazenda estiver com a Expedição aberta, a etapa fica guardada no banco, mas a carga não muda sozinha. Veja a parte "Por dentro" de [Expedição](06-expedicao.md).
- A página do motorista não recebe novidades ao vivo. Ela relê a carga quando volta a ficar visível.
- Não há botão na plataforma para invalidar um link antes do prazo.

[Voltar ao índice](Home.md)
