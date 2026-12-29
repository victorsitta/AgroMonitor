# Navegação e moldura da plataforma

A moldura é tudo o que fica em volta das telas e não muda quando você troca de tela: o menu, a barra de cima, a busca, o sininho, o menu da conta e os avisos de conexão. Esta página explica cada peça dela.

## Como chegar

- A moldura aparece em todo endereço que começa com `/dashboard`, depois de entrar com a sua conta (veja [Entrar e criar conta](12-entrar-e-criar-conta.md)).
- Quem não entrou e tenta abrir um endereço da plataforma é levado para `/login`.
- A central de admin (`/admin`) tem uma moldura própria, com o mesmo desenho. Ela está em [Central de admin](13-central-de-admin.md).
- A página do motorista (`/carga/:token`) não usa a moldura: é pública e abre sozinha. Veja [Área do motorista](07-area-do-motorista.md).

![A plataforma no computador, com o menu lateral e a barra de cima](img/plataforma-computador-01-inicio.webp)

## Visão geral

| Peça | Onde fica no computador | Onde fica no celular e no tablet |
| --- | --- | --- |
| Menu das telas | Barra lateral verde-escura, à esquerda | Barra de baixo, com cinco itens |
| Marca AgroMonitor | No alto do menu lateral, com o nome da fazenda | No começo da barra de cima |
| Nome da fazenda e data | Barra de cima, à esquerda | Não aparece |
| Busca | Campo na barra de cima | Lupa na barra de cima, ou **Mais** e depois **Buscar** |
| Selo de conexão | Barra de cima | Barra de cima, mais curto |
| Sininho | Barra de cima | Barra de cima |
| Menu da conta | Círculo com duas letras, no canto direito | Igual |
| Suporte | Rodapé do menu lateral e menu da conta | Menu da conta, ou **Mais** e depois **Suporte** |
| Situação da central | Rodapé do menu lateral | Não aparece (veja o cartão **Central** no [Início](02-inicio.md)) |

"Computador" aqui quer dizer tela com 1024 px de largura ou mais. Abaixo disso vale o desenho de celular e tablet.

## Menu lateral

O menu lateral fica fixo à esquerda. No alto está a marca (a folha, o nome **AgroMonitor** e, embaixo, o nome da fazenda). Clicar na marca leva ao Início.

Os itens ficam em três grupos:

| Grupo | Item | Endereço | Página da wiki |
| --- | --- | --- | --- |
| **Monitoramento** | **Início** | `/dashboard` | [Início](02-inicio.md) |
| **Monitoramento** | **Alertas** | `/dashboard/alerts` | [Alertas](04-alertas.md) |
| **Operação** | **Estoque** | `/dashboard/stock` | [Estoque](05-estoque.md) |
| **Operação** | **Expedição** | `/dashboard/shipping` | [Expedição](06-expedicao.md) |
| **Operação** | **Calendário** | `/dashboard/calendar` | [Calendário](08-calendario.md) |
| **Gestão** | **Relatórios** | `/dashboard/reports` | [Relatórios](09-relatorios.md) |
| **Gestão** | **Equipamentos** | `/dashboard/equipment` | [Equipamentos](10-equipamentos.md) |
| **Gestão** | **Configurações** | `/dashboard/settings` | [Configurações](11-configuracoes.md) |

Regras do menu:

- O item da tela aberta fica com fundo verde cheio.
- **Início** também fica marcado quando você está na tela de um silo (`/dashboard/silos/...`), porque o silo é aberto a partir do Início. Veja [Tela do silo](03-silo.md).
- **Alertas** mostra uma bolinha vermelha com um número. É a quantidade de avisos que ainda estão **abertos**, ou seja, que ninguém marcou como visto, assumiu ou resolveu. Sem aviso aberto, a bolinha some.

No rodapé do menu:

| Botão ou controle | O que faz |
| --- | --- |
| **Suporte** | Abre a gaveta de suporte (veja a seção "Suporte" abaixo). |
| Linha **Central em contato** ou **Central sem contato** | Mostra se a central está falando. O ícone de antena fica verde quando está em contato e amarelo quando não está. Embaixo vem **Última leitura há X**. |
| **Recolher** | Encolhe o menu para uma faixa estreita só com os ícones. Com o menu recolhido o botão vira uma seta e o nome passa a ser **Abrir o menu**. |

Como a linha da central é calculada:

- Com dados de exemplo: a central conta como **em contato** e a última leitura é sempre de 12 minutos atrás.
- Com o banco ligado: a linha diz **em contato** enquanto o banco responde sem erro. O tempo mostrado é o da última vez em que a plataforma conversou com o banco.

Menu recolhido:

- Os nomes dos itens somem e ficam só os ícones. Passar o mouse mostra o nome.
- Os títulos dos grupos viram um risco fino entre os grupos.
- A bolinha de **Alertas** continua, menor, no canto do ícone.
- A linha da central vira só a antena. Passar o mouse mostra o texto completo.
- A escolha (aberto ou recolhido) fica guardada no navegador e vale na próxima visita.

## Barra de cima

A barra de cima acompanha a rolagem: fica sempre visível no topo.

| Botão ou controle | O que faz |
| --- | --- |
| Marca **AgroMonitor** (só celular e tablet) | Leva ao Início. Em telas muito estreitas (até 360 px) aparece só a folha. |
| Nome da fazenda (só computador) | Só informa. Em telas com 1280 px ou mais vem junto o dia de hoje, por exemplo "ter., 29/12". |
| Campo de busca (só computador) | Busca ali mesmo, com os resultados numa caixa embaixo do campo. Veja "Busca na barra de cima". |
| Selo de conexão | Diz se os dados são de exemplo, ao vivo ou se há erro. Veja "Selo de conexão". |
| Lupa (só celular e tablet) | Abre a janela de busca. |
| Sininho | Abre o resumo dos avisos. Veja "Sininho". |
| Círculo com duas letras | Abre o menu da conta. As letras são as duas primeiras do seu e-mail. |

### Selo de conexão

O selo tem três formas:

| Selo | Quando aparece | O que quer dizer |
| --- | --- | --- |
| **Dados de exemplo** (cinza) | O banco não está configurado | Tudo o que a plataforma mostra é da fazenda de exemplo (Fazenda Santa Luzia, Silo A a F). |
| **Ao vivo · sync há X min** (verde, com um ponto) | O banco está ligado e respondeu | Os dados vêm do banco. "sync" é há quanto tempo a plataforma falou com o banco pela última vez. O texto se atualiza sozinho a cada minuto. No celular aparece só **Ao vivo**. |
| Texto de erro (amarelo, com triângulo) | Uma leitura ou gravação no banco falhou | Mostra a mensagem do erro. Se o texto for cortado, passe o mouse para ler inteiro. |

Com o banco ligado, a plataforma relê as leituras a cada 1 minuto e também na hora em que a central manda dados novos. Cada resposta boa do banco zera o contador do "sync" e apaga o erro.

Mensagens de erro que o selo pode mostrar:

| Mensagem | Causa |
| --- | --- |
| **Sem conexão com o banco. Confira a internet (ou se o banco local está de pé: npm run db:start).** | A rede caiu ou o banco não respondeu. |
| **Sua sessão venceu. Entre de novo.** | O acesso expirou. Saia e entre de novo. |
| **Sua conta não tem permissão para isso nesta fazenda.** | A regra do banco recusou a leitura ou a gravação. |
| **As tabelas ainda não existem neste banco. Rode supabase/01_schema.sql (ou npm run db:reset).** | O banco está vazio (recado para quem instala). |
| **Não deu para ler as leituras do banco.** | Falha ao reler as leituras. Fica na tela a última leitura boa. |
| **Não deu para salvar no banco. Suas mudanças ficam neste navegador.** | Falha ao gravar uma mudança sua. |
| **Não deu para ler a fazenda no banco.** e **Não deu para reler a fazenda no banco.** | Falha ao buscar os dados da fazenda. |

Mais sobre o banco em [Banco de dados](15-banco-de-dados.md) e [Servidor e central](16-servidor-e-central.md).

## Busca

A plataforma tem dois jeitos de buscar, que usam a mesma lista de coisas:

1. O campo na barra de cima (só no computador).
2. A janela de busca, que abre com **Ctrl K** em qualquer tela (⌘ K no Mac), pela lupa no celular ou por **Mais** e depois **Buscar**.

![A busca aberta, com os filtros por tipo e os resultados](img/extra-busca.webp)

### O que a busca procura

| Tipo | O que entra na lista | O que aparece em cada linha | Para onde leva |
| --- | --- | --- | --- |
| **Silos** | Todos os silos da fazenda | Nome, grão, situação (Normal, Atenção, Crítico, Vazio ou Sem medição) e toneladas | A tela do silo |
| **Avisos** | Os avisos que não foram resolvidos | Título, silo, nível e, se for o caso, "visto" ou "alguém cuidando" | Alertas, com o aviso já aberto |
| **Cargas** | As cargas que não foram canceladas | Código e dia, silo, comprador, motorista e situação da carga | Expedição, com a carga aberta |
| **Motoristas** | Todos os motoristas cadastrados | Nome, tipo e placa do veículo e telefone | Expedição |
| **Contratos** | Todos os contratos | Comprador, grão, toneladas, cidade e prazo | Expedição |
| **Agenda** | Os eventos do calendário | Título, tipo, dia e hora, silo (ou "Fazenda toda") e "feito" quando já foi concluído | Calendário, no dia do evento |
| **Telas** | As telas da plataforma e as abas de Configurações | Nome da tela | A tela ou a aba |

As telas que a busca conhece: **Início**, **Alertas**, **Estoque**, **Expedição**, **Rota das cargas**, **Calendário**, **Relatórios**, **Equipamentos**, **Configurações**, **Configurações › Fazenda e silos**, **Configurações › Avisos e contatos**, **Configurações › Limites por grão**, **Configurações › Conexão** e **Configurações › Conta**.

Como a busca compara:

- Não liga para acento nem para letra maiúscula: "expedicao" acha **Expedição**.
- Se você digita mais de uma palavra, todas precisam aparecer na linha, em qualquer ordem. Exemplo: "silo milho" acha o Silo C.
- Além do que está escrito na linha, cada tipo tem palavras de apoio. Exemplos: "caminhão" acha cargas e a Expedição, "placa" acha motoristas, "comprador" acha contratos, "pdf" acha Relatórios, "bateria" acha Equipamentos, "senha" acha Configurações › Conta, "whatsapp" acha Configurações › Avisos e contatos.
- Sem nada digitado, a lista mostra um pouco de cada tipo.

### Filtros por tipo

Em cima dos resultados há uma fila de botões: **Tudo**, **Silos**, **Avisos**, **Cargas**, **Motoristas**, **Contratos**, **Agenda** e **Telas**. Cada um mostra um número com a quantidade de resultados daquele tipo para o que foi digitado. Um filtro sem resultado fica apagado, mas ainda pode ser clicado.

### Busca na barra de cima

O campo mostra o texto "Buscar silo, aviso, carga, motorista, evento ou tela…". Clicar nele já abre a caixa de resultados.

| Botão ou controle | O que faz |
| --- | --- |
| Campo de texto | Cada letra digitada refaz a lista. |
| X dentro do campo (**Limpar busca**) | Aparece quando há texto. Apaga o texto e mantém o cursor no campo. |
| Marca **Ctrl K** dentro do campo | Aparece quando o campo está vazio. Lembra o atalho da janela de busca. |
| Filtros por tipo | Mostram só um tipo de resultado. |
| Linha de resultado | Clique para abrir. A caixa fecha e o campo é limpo. |
| Clicar fora da caixa | Fecha a caixa. |

Teclas no campo:

| Tecla | O que faz |
| --- | --- |
| Seta para baixo e seta para cima | Escolhem a linha. A linha escolhida fica destacada e mostra o símbolo do Enter. |
| Enter | Abre a linha escolhida. Com a caixa fechada, abre a caixa. |
| Tab | Passa para o próximo filtro sem sair do campo. Shift + Tab volta um filtro. |
| Esc | Com texto: apaga o texto e fecha a caixa. Sem texto: sai do campo. |
| Ctrl K | Abre a janela de busca. |

Quantos resultados aparecem: com **Tudo**, até 5 de cada tipo. Com um filtro escolhido, até 30 daquele tipo.

### Janela de busca (Ctrl K)

A janela abre no alto da tela, por cima de tudo. Ela tem o mesmo campo, os mesmos filtros e a mesma lista.

| Botão ou controle | O que faz |
| --- | --- |
| Campo de texto | Refaz a lista a cada letra. |
| Filtros por tipo | Mostram só um tipo. Ao abrir a janela, o filtro volta para **Tudo**. |
| Linha de resultado | Clique para abrir. A janela fecha. |
| X da janela ou clicar fora | Fecha a janela. |

Teclas na janela:

| Tecla | O que faz |
| --- | --- |
| Seta para cima e seta para baixo | Escolhem a linha. |
| Enter | Abre a linha escolhida. |
| Esc | Fecha a janela. |
| Ctrl K (ou ⌘ K) | Abre a janela de qualquer tela. Com a janela aberta, fecha. |

Quantos resultados aparecem: sem nada digitado, até 4 de cada tipo. Com texto, até 12 de cada tipo. Com um filtro escolhido, até 40.

Quando nada combina, os dois jeitos de buscar mostram **Nada encontrado** e a dica "Tente o nome do silo, do motorista ou da tela."

## Sininho

O sininho fica na barra de cima. A bolinha vermelha mostra quantos avisos estão **abertos**, isto é, sem ninguém cuidando. Acima de nove a bolinha mostra "9+". Clicar abre um resumo no canto direito.

![O resumo de avisos que abre no canto ao clicar no sininho](img/extra-sininho.webp)

O que o resumo mostra:

- **Cabeçalho**: o título **Avisos** e a contagem, por exemplo "3 abertos · 2 sem ninguém". "Abertos" aqui são todos os avisos que ainda não foram resolvidos. "Sem ninguém" são os que ninguém marcou como visto nem assumiu. Sem aviso pendente aparece "nenhum aberto".
- **Lista**: até 8 avisos pendentes. Eles vêm nesta ordem: primeiro os sem ninguém, depois os vistos, depois os que já têm alguém cuidando. Dentro de cada grupo, os críticos vêm antes e, entre iguais, o mais novo vem antes.
- **Cada linha**: uma barrinha e um ícone na cor do nível, o título do aviso e o nome do silo, o nível (**Atenção** ou **Crítico**), há quanto tempo foi aberto e, se for o caso, o selo **Visto** ou **Alguém cuidando**.
- **Rodapé**: quantos avisos foram resolvidos (ou o texto "Avisos de exemplo" quando não há nenhum resolvido) e o link para a tela de Alertas.

| Botão ou controle | O que faz |
| --- | --- |
| Linha de um aviso | Fecha o resumo e abre a tela de [Alertas](04-alertas.md) já com aquele aviso aberto. |
| **Avisar neste aparelho** | Pede ao navegador a permissão de notificação e liga o aviso neste aparelho. Só aparece se o navegador tem notificação. Fica apagado se o navegador bloqueou. |
| **Desligar** | Aparece no lugar do botão acima quando o aviso está ligado, ao lado do selo **Avisando neste aparelho**. Desliga o aviso neste aparelho. |
| **Ver todos os avisos** | Abre a tela de Alertas. |

Sobre o aviso neste aparelho:

- Ao ligar com sucesso aparece a mensagem **Avisos ligados neste aparelho**, com o texto "Com o app aberto, um aviso novo aparece aqui também."
- Se o navegador recusar aparece **O navegador bloqueou os avisos**, com o texto "Libere nas configurações do site e tente de novo."
- Com o aviso ligado, cada aviso novo sem ninguém vira uma notificação do aparelho. O título é o do aviso com o nome do silo e o texto traz o nível e o detalhe. Tocar na notificação abre o aviso em Alertas.
- Na primeira vez a plataforma só anota os avisos que já estavam abertos, para não disparar tudo de uma vez. Um mesmo aviso não é notificado duas vezes.
- A notificação do aparelho só funciona com a plataforma aberta. O resumo lembra isso com a frase "Com o app fechado, o aviso chega por WhatsApp, e-mail ou ligação." Quem recebe e em que ordem está em [Regras de aviso](17-regras-de-aviso.md) e em [Configurações](11-configuracoes.md).
- A escolha vale só para este navegador, neste aparelho.

Quando não há aviso pendente, o resumo mostra **Nenhum aviso aberto** e a frase "Um foco longe dos cabos pode não aparecer: siga as vistorias." Ou seja: sem alerta não quer dizer seguro. Os sensores medem perto dos cabos.

## Menu da conta

O círculo com duas letras no canto direito abre o menu da conta. No alto do menu vem o seu e-mail.

| Item | O que faz |
| --- | --- |
| **Configurações** | Abre a tela de [Configurações](11-configuracoes.md). |
| **Central de admin** | Só aparece para o admin da AgroMonitor. Abre a [Central de admin](13-central-de-admin.md). |
| **Aparência**: **Claro** | Deixa a plataforma com fundo claro. |
| **Aparência**: **Escuro** | Deixa a plataforma com fundo escuro. |
| **Aparência**: **Automático** | Segue o aparelho: usa claro ou escuro conforme o ajuste do celular ou do computador. É o padrão. |
| **Instalar no celular** | Só aparece quando o navegador oferece instalar a plataforma como aplicativo. Ao aceitar aparece a mensagem **AgroMonitor instalado**, com o texto "Procure o ícone na tela inicial." |
| **Suporte** | Abre a gaveta de suporte. |
| **Sair** | Encerra a sessão e leva para a tela de entrada. |

A aparência escolhida fica guardada no navegador. Ela vale só dentro da plataforma: o site de apresentação continua claro.

## Suporte

A gaveta **Suporte** abre pela direita. Ela pode ser aberta pelo rodapé do menu lateral, pelo menu da conta ou, no celular, por **Mais** e depois **Suporte**.

O que ela mostra:

- Um texto já começado, para o suporte saber quem está falando. Ele traz o nome da fazenda e a cidade. Se você estiver na tela de um silo, traz também o nome do silo, o grão, a situação e a temperatura do ponto mais quente. Exemplo: "Olá! Sou da Fazenda Santa Luzia (Ribeirão Preto/SP). Estou vendo o Silo D (Café, crítico, ponto mais quente 32,1 °C). Preciso de ajuda com: ".
- Com dados de exemplo, o texto avisa: "Ainda estou com os dados de exemplo."

| Botão ou controle | O que faz |
| --- | --- |
| **Falar no WhatsApp** | Abre o WhatsApp do suporte numa nova aba, com o texto já escrito. Se o número não estiver configurado, no lugar do botão aparece "WhatsApp do suporte ainda não configurado." |
| **Mandar e-mail** | Abre o seu programa de e-mail com o assunto "Suporte AgroMonitor" (com o nome do silo, quando houver) e o mesmo texto. |
| X da gaveta ou clicar fora | Fecha. |

No fim da gaveta há um lembrete: um aviso de grão esquentando não espera o suporte. Siga o que a tela de Alertas manda fazer e confira o silo por outro meio.

## Faixas de aviso

Logo abaixo da barra de cima podem aparecer duas faixas finas.

### Faixa "como admin"

Quando o admin da AgroMonitor abre a fazenda de um cliente a partir da central de admin, aparece a faixa:

**Você está vendo a Fazenda Santa Luzia como admin** · **Sair da fazenda**

| Botão ou controle | O que faz |
| --- | --- |
| **Sair da fazenda** | Fecha a fazenda do cliente e volta para a central de admin (`/admin`). Enquanto fecha, o texto vira **Saindo…**. |

A faixa só aparece para o admin e só enquanto ele está olhando a fazenda de outra pessoa. A fazenda escolhida fica guardada no navegador do admin.

### Faixa "sem conexão"

Quando o aparelho avisa que está sem rede, aparece uma faixa amarela:

**Sem conexão: mostrando a última leitura salva** (das 14:32)

A hora entre parênteses é a da última conversa boa com o banco. Com dados de exemplo é a hora da última leitura de exemplo. A faixa some sozinha quando a rede volta.

## Aviso de versão nova

Quando sai uma versão nova da plataforma, aparece um cartão no pé da tela (no canto direito no computador, acima da barra de baixo no celular):

**Tem versão nova**. Atualize para pegar as melhorias. Leva um segundo.

| Botão ou controle | O que faz |
| --- | --- |
| **Atualizar** | Carrega a versão nova na hora. |
| **Depois** | Fecha o cartão e segue na versão atual. A versão nova fica esperando. |

A plataforma confere de hora em hora se há versão nova, mesmo aberta o dia todo. Ela nunca troca de versão sozinha no meio do uso.

Na primeira vez que a plataforma termina de se guardar no aparelho, aparece a mensagem **Pronto para abrir sem internet**, com o texto "A última leitura fica guardada neste aparelho."

## Barra de baixo no celular e no tablet

Abaixo de 1024 px de largura o menu lateral some e entra uma barra fixa no pé da tela.

![A plataforma no celular, com a barra de baixo](img/plataforma-celular-01-inicio.webp)

| Item | O que faz |
| --- | --- |
| **Início** | Abre o Início. Também fica marcado na tela de um silo. |
| **Alertas** | Abre Alertas. Mostra a bolinha vermelha com o número de avisos abertos. |
| **Expedição** | Abre Expedição. |
| **Calendário** | Abre Calendário. |
| **Mais** | Abre um menu com as outras telas e dois atalhos. |

O item da tela aberta fica verde, com um tracinho verde em cima.

Itens do menu **Mais**:

| Item | O que faz |
| --- | --- |
| **Estoque** | Abre Estoque. |
| **Relatórios** | Abre Relatórios. |
| **Equipamentos** | Abre Equipamentos. |
| **Configurações** | Abre Configurações. |
| **Buscar** | Abre a janela de busca. |
| **Suporte** | Abre a gaveta de suporte. |

Quando a tela aberta é uma das quatro que moram no **Mais**, é o próprio **Mais** que fica verde.

## Estados da tela

### Carregando

| Momento | O que aparece |
| --- | --- |
| A plataforma está conferindo a sua conta | Uma roda girando no meio da tela. |
| A moldura ainda está sendo baixada | O "esqueleto": blocos cinza no lugar do título, de cinco números e de dois painéis. |
| O banco está ligado e ainda não respondeu pela primeira vez | A faixa verde do menu sem itens e o mesmo esqueleto. Nada aparece antes da primeira resposta: nem número de exemplo, nem aviso falso. |
| Uma tela está sendo baixada depois de um clique | O esqueleto dentro da moldura, com o menu e a barra de cima já no lugar. |

Depois que a moldura abre, as outras telas são baixadas em segundo plano, uma por vez, para a troca de tela não esperar a rede. Isso não acontece quando o aparelho está no modo de economia de dados.

### Não deu para abrir a fazenda

Se o banco está ligado, ainda não entregou a primeira resposta e deu erro, no lugar das telas aparece um cartão:

**Não deu para abrir a fazenda**, com a mensagem do erro embaixo (as mesmas da tabela do selo de conexão, ou **Não deu para abrir a fazenda no banco.**).

| Botão ou controle | O que faz |
| --- | --- |
| **Tentar de novo** | Recarrega a página. |

Se o erro acontece depois que a fazenda já abriu, as telas continuam com a última leitura boa e o erro aparece só no selo da barra de cima.

### Algo deu errado nesta tela

Se uma tela quebra, só ela é trocada por um cartão de erro. O menu e a barra de cima continuam funcionando.

O cartão diz **Algo deu errado nesta tela** e explica que não foi culpa sua e que nenhum dado se perdeu: o que você registrou continua guardado, e os sensores e os avisos por WhatsApp seguem funcionando por fora da tela. Ele traz três passos: apertar **Tentar de novo**, ir para o Início e abrir a tela outra vez, e, se continuar, mandar os detalhes técnicos para o suporte.

| Botão ou controle | O que faz |
| --- | --- |
| **Tentar de novo** | Tenta desenhar a tela outra vez. |
| **Ir para o Início** | Abre o Início. |
| **Detalhes técnicos** | Abre e fecha um bloco com o erro técnico, para copiar e mandar ao suporte. Sem detalhe aparece "Sem detalhes." |

Trocar de tela pelo menu também limpa o erro. Se o erro acontece fora da moldura, o mesmo cartão ocupa a tela inteira.

Há um caso que a plataforma resolve sozinha: quando sai uma versão nova no meio do uso, um pedaço de tela pode não existir mais no servidor. Nesse caso a página é recarregada uma vez, sem mostrar erro. Só se falhar de novo é que o cartão aparece.

### Página não encontrada

Um endereço que não existe mostra o cartão **Página não encontrada**, com o texto "O endereço ... não existe ou mudou de lugar." (no lugar das reticências vem o endereço digitado).

| Endereço digitado | Botão principal | Segundo botão |
| --- | --- | --- |
| Começa com `/dashboard` | **Voltar ao início** (abre o Início) | **Ir para o site** (abre o site de apresentação) |
| Qualquer outro | **Voltar ao site** | **Entrar na plataforma** |

### Redirecionamentos

| Situação | Para onde vai |
| --- | --- |
| Abrir a plataforma sem ter entrado | `/login` |
| Abrir `/admin` sem ser admin | `/dashboard` |
| Admin sem nenhuma fazenda aberta tenta abrir `/dashboard` | `/admin` |
| Endereço antigo `/dashboard/sensors` | `/dashboard/equipment` |
| Endereço antigo `/dashboard/grains` | `/dashboard/stock` |
| Silo que não existe em `/dashboard/silos/...` | `/dashboard` |

### Sem avisos e sem resultados

- Sininho sem aviso pendente: **Nenhum aviso aberto**.
- Busca sem resultado: **Nada encontrado**.

## Quem pode fazer o quê

A moldura é igual para o dono, o funcionário e o técnico: todos veem o mesmo menu, a mesma busca e o mesmo sininho. Ela não esconde tela nenhuma por papel.

| Quem | O que muda na moldura |
| --- | --- |
| Dono | Nada. Vê tudo. |
| Funcionário | Nada. Vê tudo. |
| Técnico | Nada na moldura. Ele só olha e cuida da central. Com o banco ligado, o que ele tentar mudar nas telas é recusado pela regra do banco, e o selo de conexão mostra o erro. |
| Admin da AgroMonitor | Vê o item **Central de admin** no menu da conta e a faixa "como admin" quando abre a fazenda de um cliente. |

O que cada papel pode fazer em cada tela está na página da tela. A equipe é montada em [Configurações](11-configuracoes.md).

## No celular e no tablet

- O menu lateral some. Entra a barra de baixo com **Início**, **Alertas**, **Expedição**, **Calendário** e **Mais**.
- A marca AgroMonitor passa para a barra de cima.
- O nome da fazenda e a data não aparecem na barra de cima.
- O campo de busca vira uma lupa, que abre a janela de busca.
- O selo de conexão fica curto: **Ao vivo**, sem o tempo do sync. O texto de erro é cortado mais cedo.
- O botão **Suporte** e a linha da central, que ficam no rodapé do menu lateral, não aparecem. O suporte continua no menu da conta e no **Mais**.
- O aviso de versão nova sobe para cima da barra de baixo.
- As telas ganham um espaço extra no fim, para a barra de baixo não cobrir o último item.
- Na impressão (por exemplo, de um relatório), o menu, a barra de cima e a barra de baixo não saem no papel.

## Por dentro

Arquivos principais:

| Arquivo | O que tem |
| --- | --- |
| `src/App.tsx` | Todas as rotas, a carga sob demanda das telas e o esqueleto inicial. |
| `src/components/ProtectedRoute.tsx` | Quem pode passar: exige conta, separa admin e decide os redirecionamentos. |
| `src/lib/lazyRetry.ts` | Carga das telas com uma recarga automática quando um pedaço some do servidor, e a baixa das telas em segundo plano (`preloadScreens`). |
| `src/components/app/AppShell.tsx` | A moldura: menu lateral, barra de cima, faixa de admin, barra de baixo e a tela "Não deu para abrir a fazenda". |
| `src/components/app/shellParts.tsx` | Peças que a plataforma e a central de admin dividem: menu, selo de conexão (`BackendBadge`), faixa sem conexão, menu de aparência e barra de baixo. |
| `src/components/app/SearchBar.tsx` | A busca da barra de cima. |
| `src/components/app/SearchCommand.tsx` | A janela de busca do Ctrl K. |
| `src/lib/search.ts` | A lista única do que a busca acha (`useSearchIndex`) e a comparação sem acento (`fold`). |
| `src/components/app/AlertBell.tsx` | O sininho e o botão de aviso no aparelho. |
| `src/lib/notify.ts` | As notificações do aparelho. |
| `src/components/app/SupportButton.tsx` | O botão e a gaveta de suporte. |
| `src/components/app/ErrorScreen.tsx` | O cartão "Algo deu errado nesta tela" e a cerca que segura o erro. |
| `src/components/app/PageSkeleton.tsx` | O esqueleto de carregamento. |
| `src/components/app/UpdatePrompt.tsx` | O aviso de versão nova. |
| `src/pages/NotFound.tsx` | A página não encontrada. |
| `src/lib/theme.ts` | A aparência clara, escura ou automática. |
| `src/lib/pwa.ts` | Instalação como aplicativo e detecção de aparelho sem rede. |

De onde vêm os dados:

- Avisos do sininho e da bolinha: `useAlerts` (`src/lib/alerts.ts`), que aplica as regras de `src/lib/siloRules.ts` às leituras de cada silo.
- Situação do banco: `useBackendStatus` (`src/lib/backend/status.ts`). Quem atualiza é a sincronização (`src/lib/backend/sync.ts`) e a leitura dos sensores (`src/lib/backend/readings.ts`).
- Nome da fazenda: vem do banco quando ele está ligado. Sem banco, vem de Configurações.
- Faixa de admin: `isViewingAsAdmin` e `viewFarmAsAdmin`, em `src/lib/backend/sync.ts`.

O que fica guardado no navegador (não vai para o banco):

| Chave | O que guarda |
| --- | --- |
| `agromonitor_sidebar` | Menu lateral aberto ou recolhido. |
| `agromonitor_theme` | Aparência: claro, escuro ou automático. |
| `agromonitor_notify` | Aviso neste aparelho ligado ou desligado. |
| `agromonitor_seen_alerts` | Avisos que já viraram notificação, para não repetir. |
| `agromonitor_admin_farm` | A fazenda que o admin escolheu ver. |
| `agromonitor_chunk_reload` | Marca de que a página já foi recarregada uma vez por falta de um pedaço (dura só a sessão). |

[Voltar ao índice](Home.md)
