# Configurações

É onde a fazenda é cadastrada e ajustada: os silos, quem recebe aviso, os e-mails, os limites de temperatura por grão, a ligação com a central, a equipe e a sua conta.
Tudo fica em uma tela só, dividida em sete abas.

## Como chegar

| Caminho | Onde fica |
|---|---|
| Menu lateral | Grupo **Gestão**, item **Configurações** |
| Celular | Barra de baixo, botão **Mais**, item **Configurações** |
| Menu da conta | Círculo com as suas iniciais, no alto à direita (**Minha conta**), item **Configurações** |
| Busca | Digite "configurações". A busca tem atalhos para **Configurações › Fazenda e silos**, **Configurações › Avisos e contatos**, **Configurações › Limites por grão**, **Configurações › Conexão** e **Configurações › Conta** |
| Endereço | `/dashboard/settings` |

A aba aberta fica no endereço, no parâmetro `aba`. Assim um link de outra tela cai direto no lugar certo.

| Aba | Endereço |
|---|---|
| **Fazenda e silos** | `/dashboard/settings` (sem parâmetro) ou `?aba=fazenda` |
| **Avisos e contatos** | `/dashboard/settings?aba=avisos` |
| **E-mails** | `/dashboard/settings?aba=emails` |
| **Limites por grão** | `/dashboard/settings?aba=limites` |
| **Conexão da central** | `/dashboard/settings?aba=conexao` |
| **Equipe** | `/dashboard/settings?aba=equipe` |
| **Conta** | `/dashboard/settings?aba=conta` |

Um valor desconhecido em `aba` abre a primeira aba.

Outras telas que trazem para cá:

| De onde | Link | Aba que abre |
|---|---|---|
| [Início](02-inicio.md), painel **Seus silos** | **Cadastrar e editar** | Fazenda e silos |
| [Início](02-inicio.md), primeiros passos | **Cadastrar o primeiro silo** | Fazenda e silos |
| [Início](02-inicio.md), primeiros passos | **Dizer quem é avisado** | Avisos e contatos |
| [Início](02-inicio.md), primeiros passos | **Ligar a central** | Conexão da central |
| [Início](02-inicio.md), primeiros passos | **Conferir os limites por grão** | Limites por grão |
| [Início](02-inicio.md), rodapé e painel do ar de fora | **Configurações** e **defina o lugar da fazenda** | Limites por grão e Fazenda e silos |
| [Alertas](04-alertas.md), painel **Quem é avisado, nesta ordem** | **Mudar** | Avisos e contatos |
| E-mail de teste | botão **Abrir Configurações** | E-mails |

![Tela Configurações no computador, aba Fazenda e silos](img/plataforma-computador-14-configuracoes.webp)

## Cabeçalho e abas

No alto ficam o título **Configurações** e a frase "A fazenda e os silos, quem é avisado, os limites por grão, a central e a equipe." Esta tela não tem botões no cabeçalho: cada painel tem os seus.

Logo abaixo vem a barra de abas.

| Botão ou controle | O que faz |
|---|---|
| **Fazenda e silos** | Dados da fazenda, lugar para a previsão do tempo e cadastro dos silos |
| **Avisos e contatos** | Quem recebe aviso, em que ordem, por onde e em que horário |
| **E-mails** | O que a fazenda recebe por e-mail, quem recebe, modelos e o que já saiu |
| **Limites por grão** | Temperatura e CO₂ que viram Atenção e Crítico |
| **Conexão da central** | Banco de dados, endereço e chave de envio, estado da central |
| **Equipe** | Quem entra na fazenda e com que papel |
| **Conta** | Seu e-mail de entrada, senha, sair, dados de exemplo e sobre |

No fim da página, em qualquer aba, uma linha diz onde as configurações estão guardadas:

- Com o banco ligado: **Guardado no banco da fazenda (nome): o que você muda aqui vale para toda a equipe.**
- Sem banco: **Configurações de exemplo, guardadas só neste navegador.**

## Aba Fazenda e silos

Tem três painéis: **Fazenda**, **Localização e previsão do tempo** e **Silos**.

### Painel Fazenda

Guarda o nome e o lugar da fazenda. Na fazenda de exemplo: Fazenda Santa Luzia, Ribeirão Preto, SP.

| Campo | O que é | Regras |
|---|---|---|
| **Nome** | Nome da fazenda | Obrigatório. Espaços no começo e no fim são tirados |
| **Cidade** | Cidade da fazenda | Livre |
| **UF** | Sigla do estado | Exatamente 2 letras, sempre em maiúsculas. Com 1 letra aparece o erro **2 letras** |

| Botão ou controle | O que faz |
|---|---|
| **Salvar** | Grava os três campos. Só fica ativo quando algo mudou, o nome não está vazio e a UF tem 2 letras |

Ao lado do botão aparece **Há mudanças sem salvar.** enquanto houver rascunho. Sem mudanças, aparece **O nome aparece no menu, nos e-mails e nos relatórios.**

Ao salvar aparece o aviso **Fazenda salva**, com o nome, a cidade e a UF.

### Painel Localização e previsão do tempo

Diz onde a fazenda fica. A plataforma usa esse ponto para buscar a temperatura e a umidade do ar de fora, que aparecem no Início e ajudam a decidir a aeração.

No canto do painel, uma etiqueta mostra de onde vem a previsão agora:

| Etiqueta | Quando aparece |
|---|---|
| **previsão: (lugar)**, verde | A previsão de verdade chegou para o lugar salvo |
| **buscando previsão…**, azul | A busca está em andamento |
| **sem rede: previsão de exemplo**, amarela | Há lugar salvo, mas o serviço não respondeu |
| **previsão de exemplo**, amarela | Nenhum lugar foi definido ainda |

De onde vem a previsão: do serviço público Open-Meteo, sem cadastro e sem chave. A plataforma pede a temperatura do ar a 2 m e a umidade relativa, de hora em hora, de 2 dias para trás até 2 dias para a frente, no fuso de Brasília. A resposta fica guardada por 1 hora no navegador. Se o serviço não responde em 8 segundos, as telas seguem com o ar de exemplo.

Há três jeitos de definir o lugar.

**1. Buscar a cidade**

| Campo | O que é | Regras |
|---|---|---|
| **Buscar cidade** | Nome da cidade | Começa preenchido com a cidade da fazenda. Precisa de pelo menos 2 letras. A busca procura só cidades do Brasil e traz até 5 resultados |

| Botão ou controle | O que faz |
|---|---|
| **Buscar** | Procura a cidade. Enquanto procura, mostra **Buscando…**. A tecla Enter faz o mesmo |
| Linha da lista **Cidades encontradas** | Cada linha mostra "cidade, estado" e as coordenadas. Clicar em uma salva esse lugar |

Ao escolher uma cidade aparece **Lugar da fazenda salvo** e a previsão passa a usar esse ponto. Se nada for achado (ou se não houver rede), aparece **Nenhuma cidade com esse nome**, com a dica **Confira a grafia ou use as coordenadas.**

**2. Usar a posição do aparelho**

| Botão ou controle | O que faz |
|---|---|
| **Usar minha localização** | Pede a posição ao navegador (espera até 10 segundos), arredonda para 4 casas e salva. O lugar fica com o nome "sua posição". Enquanto espera, mostra **Localizando…** |

Mensagens: **Localização salva** (com as coordenadas), **Este aparelho não informa a localização.** ou **Não deu para pegar a localização**, com a dica **Permita o acesso à localização ou busque a cidade.**

Ao lado do botão aparece **Lugar atual: (lugar)** ou **Nenhum lugar definido: a previsão do tempo é de exemplo.**

**3. Digitar as coordenadas**

| Campo | O que é | Regras |
|---|---|---|
| **Latitude** | Latitude em graus decimais | Entre −90 e 90. Aceita vírgula ou ponto |
| **Longitude** | Longitude em graus decimais | Entre −180 e 180. Aceita vírgula ou ponto |

| Botão ou controle | O que faz |
|---|---|
| **Salvar coordenadas** | Grava os dois números. Só fica ativo quando algum mudou |

Com valor fora da faixa ou campo vazio aparece **Coordenadas inválidas**, com a dica "Latitude entre −90 e 90, longitude entre −180 e 180." Quando dá certo aparece **Coordenadas salvas** e o nome do lugar passa a ser o par de números.

### Painel Silos

Lista os silos da fazenda. No alto do painel aparece o total, por exemplo "6 silos · (soma) t de capacidade". A soma é a capacidade de todos os silos.

Colunas da tabela:

| Coluna | De onde vem |
|---|---|
| **Silo** | Selo do grão, nome e grão. Silos criados pelo produtor levam a etiqueta **Criado por você** |
| **Capacidade** | Capacidade cadastrada, em toneladas |
| **Altura × diâmetro** | Medidas cadastradas, em metros |
| **Cabos** | Quantidade de cabos de sensores do silo |
| **Sensores** | Soma dos pontos de medição de todos os cabos |

| Botão ou controle | O que faz |
|---|---|
| **Adicionar silo** | Abre a janela de cadastro de um silo novo |
| Clique na linha | Abre a janela de edição do silo |
| **Editar** | Abre a janela de edição do silo |
| Mais ações › **Ver silo** | Abre a tela do silo. Veja [Silo](03-silo.md) |
| Mais ações › **Registrar movimento de grão** | Abre o [Estoque](05-estoque.md) com o lançamento novo já apontado para este silo |
| Mais ações › **Remover** | Pede confirmação e apaga o silo. Nos silos de exemplo (Silo A a F) o item aparece como **Remover (silo de exemplo)** e fica desligado |

No pé do painel: **Cabos e sensores são parte da instalação: para mudar, fale com o suporte. Os silos de exemplo não se removem.**

### Janela Adicionar silo

Abre pelo botão **Adicionar silo**. O texto de apoio diz: "Nome, grão e medidas do silo. Os sensores entram sozinhos, um a cada 2 m."

| Campo | O que é | Regras |
|---|---|---|
| **Nome** | Nome do silo (o campo sugere "Silo G") | Obrigatório. Erro **Dê um nome ao silo**. Não pode repetir o nome de outro silo, sem diferenciar maiúsculas de minúsculas. Erro **Já existe um silo com esse nome** |
| **Grão** | Grão armazenado | Lista: Soja, Milho, Trigo, Feijão, Arroz, Café. Começa em Soja |
| **Capacidade** | Quanto cabe, em toneladas | Maior que zero. Erro **Capacidade maior que zero** |
| **Altura** | Altura do silo, em metros | De 3 a 40 m. Erro **Altura entre 3 m e 40 m** |
| **Diâmetro** | Diâmetro do silo, em metros | Maior que zero. Erro **Diâmetro maior que zero** |
| **Cabos de sensores** | Quantos cabos o silo terá | **1 cabo**, **3 cabos** ou **5 cabos**. Começa em 3 |
| **Nível atual do grão** | Altura do grão hoje, em metros | Opcional. Vazio quer dizer silo vazio. Não pode ser negativo (erro **Nível em metros**) nem maior que a altura (erro **Nível maior que a altura**) |
| **Situação** | Em que estado o silo está | **Vazio**, **Enchendo ou esvaziando**, **Armazenando**, **Em expurgo** ou **Em manutenção**. Começa em Vazio |

Os números aceitam vírgula ou ponto. Os erros só aparecem depois da primeira tentativa de salvar.

Embaixo da escolha de cabos, a janela calcula quantos sensores entram. A regra: um sensor de temperatura a cada 2 m de altura, começando a 1 m do fundo, em cada cabo. Cada cabo leva também 1 sensor de umidade e 1 de CO₂. Exemplo: silo de 20 m com 3 cabos dá 10 sensores de temperatura por cabo, 30 no total, mais 3 de umidade e 3 de CO₂. Sem altura preenchida aparece **Preencha a altura para ver quantos sensores entram.**

O campo de cabos lembra que os cabos dentro do silo são colocados por um técnico habilitado. O cadastro aqui só registra o que foi ou será instalado.

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem gravar |
| **Criar silo** | Confere os campos e cria o silo. Enquanto grava, mostra **Salvando…** |

O que acontece ao salvar:

- O nível é limitado à altura do silo.
- Com nível maior que zero e situação **Vazio**, o silo é gravado como **Armazenando**. Com nível zero, ele é gravado como **Vazio**, qualquer que seja a situação escolhida.
- O silo aparece na hora no Início, nos Alertas, no Estoque, nos Relatórios e nos Equipamentos.
- O diário do silo ganha a linha "Silo criado: nome, grão, capacidade".
- Com o banco ligado, o silo é gravado com os cabos e os pontos de medição, e ganha uma chave própria para a central (veja a aba Conexão da central). Se a criação dos cabos falhar, o silo é desfeito e aparece "Não deu para criar os cabos do silo. Nada foi gravado."
- Aviso de sucesso: **(nome) criado**, com "Já aparece no Início e nas outras telas." Em caso de falha: **Não deu para criar o silo**, com o motivo.

### Janela Editar silo

Abre pelo botão **Editar** ou clicando na linha. O título é **Editar (nome do silo)**.

| Campo | O que é | Regras |
|---|---|---|
| **Nome** | Nome do silo | As mesmas da criação |
| **Grão** | Grão armazenado | A mesma lista |
| **Capacidade** | Toneladas | Maior que zero |
| **Altura** | Metros | De 3 a 40 m |
| **Diâmetro** | Metros | Maior que zero |
| **Cabos de sensores** | Só leitura: "3 cabos · 30 sensores", por exemplo | Não muda por aqui. O texto diz para falar com o suporte |

Nível e situação não aparecem na edição. Eles se mudam na tela do [Silo](03-silo.md).

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem gravar |
| **Salvar** | Grava nome, grão e medidas |

Ao salvar aparece **(nome) atualizado**, com "As outras telas já mostram as novas medidas.", e o diário ganha a linha "Dados do silo atualizados". Em caso de falha: **Não deu para salvar o silo**, com o motivo. Motivos possíveis com o banco ligado: **Sua conta não tem permissão para isso nesta fazenda.** e **Este silo não está mais no banco. Atualize a página.**

Trocar o grão muda o limite usado nos avisos, porque os limites são por grão.

### Confirmação Remover silo

Abre por Mais ações › **Remover**. Título: **Remover (nome)?** Texto: **O silo some do Início, dos alertas e dos relatórios, e as leituras dele são apagadas. Não dá para desfazer.**

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem apagar |
| **Remover** | Apaga o silo, com cabos, sensores e leituras |

Depois aparece **(nome) removido**, com "Saiu do Início e das outras telas.", e o diário geral ganha a linha "Silo removido". Em caso de falha: **Não deu para remover o silo**.

## Aba Avisos e contatos

![Aba Avisos e contatos](img/extra-config-avisos.webp)

Define quem a plataforma avisa quando um silo pede atenção. Tem dois painéis: **Quem é avisado, nesta ordem** e **Preferências de aviso**.

As regras de aviso descritas aqui são uma proposta, ainda a validar com agrônomo. Veja [Regras de aviso](17-regras-de-aviso.md).

### Painel Quem é avisado, nesta ordem

Cada linha é um contato. A posição na lista é a ordem de aviso: o número 1 é o primeiro a ser avisado.

Cada linha mostra: o número da ordem, o nome, o papel, o telefone, os canais marcados (com ícone e nome) e a etiqueta de horário, **a qualquer hora** ou **só de dia**.

Na fazenda de exemplo há três contatos: o dono, o operador Carlos Mendes e a agrônoma Helena Prado.

| Botão ou controle | O que faz |
|---|---|
| **Adicionar contato** | Abre a janela de cadastro |
| Seta para cima (**Subir**) | Sobe o contato uma posição. Desligada no primeiro da lista |
| Seta para baixo (**Descer**) | Desce o contato uma posição. Desligada no último |
| Mais ações do contato › **Editar** | Abre a janela com os dados do contato |
| Mais ações do contato › **Remover** | Pede confirmação e tira o contato da lista |
| Mais ações do painel › **Testar aviso** | Mostra um aviso de teste simulado na tela, dizendo para quais contatos iria e em que ordem. Nenhuma mensagem sai de verdade |
| Mais ações do painel › **E-mails da fazenda** | Leva para a aba E-mails |

Ao mudar a ordem aparece, por exemplo, "Carlos Mendes agora é o 1º", com **A ordem de aviso já mudou.**

No pé do painel está a regra proposta para o aviso crítico: ele vai para o 1º da lista. Se ninguém marca "Vi" ou "Vou cuidar" em 10 minutos, o aviso passa para o próximo e a plataforma liga.

### Canais

| Canal | Para onde vai | Observação |
|---|---|---|
| **WhatsApp** | Telefone do contato | Mensagem de texto com o nível, o silo, o título e a lista "O que fazer" |
| **SMS** | Telefone do contato | O mesmo texto |
| **Ligação** | Telefone do contato | Só em aviso crítico. Uma voz lê o texto |
| **E-mail** | Endereços da aba E-mails | O cadastro de contato não guarda endereço de e-mail. Marcar este canal só registra que a pessoa quer e-mail. O endereço entra na aba E-mails |

O telefone é convertido para o formato internacional do Brasil (+55) na hora do envio.

WhatsApp, SMS e ligação só saem com o banco ligado e com os provedores de mensagem configurados no servidor. No modo exemplo nenhuma mensagem sai para telefone.

### Horários

| Situação | Quem recebe |
|---|---|
| Aviso crítico | Todos os contatos, a qualquer hora |
| Aviso de atenção, das 6h às 20h (hora de Brasília) | Todos os contatos |
| Aviso de atenção, fora desse horário | Só os contatos marcados **A qualquer hora** |

### Painel Preferências de aviso

Três chaves de liga e desliga. Cada mudança é gravada na hora, sem botão de salvar, e mostra um aviso curto.

| Controle | O que é | Padrão |
|---|---|---|
| **Resumo diário** | Uma mensagem por dia com a situação de todos os silos | Ligado |
| **Horário do resumo** | Hora do resumo. Fica desligado quando o resumo está desligado | 07:00 |
| **Avisos de atenção também à noite** | Deixa os avisos de atenção saírem à noite. Os críticos vão sempre | Desligado |
| **Som no celular** | Toca mesmo no silencioso para avisos críticos | Ligado |

### Janela Adicionar contato e Editar contato

Abre por **Adicionar contato** ou por Mais ações › **Editar**. Texto de apoio: **Quem recebe os avisos dos silos e por onde.**

| Campo | O que é | Regras |
|---|---|---|
| **Nome** | Nome da pessoa | Obrigatório. Erro **Diga quem é** |
| **Papel** | O que a pessoa faz. Exemplo: operador, agrônomo | Opcional |
| **Telefone** | Número com DDD. É para onde vão o WhatsApp, o SMS e a ligação | Pelo menos 8 caracteres. Erro **Telefone com DDD, por exemplo (16) 99999-0000** |
| **Como avisar** | Canais: **WhatsApp**, **SMS**, **Ligação**, **E-mail** | Pelo menos um marcado. Erro **Escolha pelo menos um jeito de avisar**. Começa com WhatsApp |
| **Quando avisar** | **A qualquer hora** ou **Só de dia** | Começa em **A qualquer hora**. "Só de dia" vale para os avisos de atenção. Os críticos vão sempre |

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem gravar |
| **Adicionar contato** (novo) ou **Salvar** (edição) | Grava o contato |

Um contato novo entra no fim da ordem. Avisos: **Contato adicionado**, com "(nome) entra no fim da ordem de aviso.", ou **Contato atualizado**.

### Confirmação Remover contato

Título: **Remover (nome)?** Texto: **Esse contato deixa de receber avisos. Dá para cadastrar de novo depois.**

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem remover |
| **Remover** | Tira o contato da lista |

Depois aparece **Contato removido**, com "(nome) não recebe mais avisos."

Sem nenhum contato o painel mostra **Ninguém cadastrado**, com **Sem contato, o aviso não chega a ninguém.**

## Aba E-mails

![Aba E-mails](img/extra-config-emails.webp)

Mostra o que a fazenda recebe por e-mail, quem recebe, como cada e-mail fica e o que já saiu. Tem três painéis: **O que a fazenda recebe por e-mail**, **Modelos de e-mail** e **Enviados**.

### Os e-mails que o sistema manda

| Modelo | Assunto | Quando sai |
|---|---|---|
| **Aviso de silo** | "Nível: título · silo". Exemplo: "Atenção: Grão esquentando · Silo C" | A cada aviso novo de silo, se a chave **Avisos novos de silo** está ligada. Traz o que fazer |
| **Resumo diário** | "Resumo de (data) · (fazenda)" | Uma vez por dia, na hora escolhida, se a chave **Resumo diário** está ligada. Traz todos os silos, as cargas do dia e o que fazer hoje |
| **Convite da equipe** | "(quem convidou) convidou você para a fazenda (fazenda)" | Quando alguém é convidado na aba Equipe. Tem o botão **Entrar na fazenda**, que leva para a criação de conta |
| **Teste** | "E-mail de teste · (fazenda)" | Pelo botão **Enviar e-mail de teste** |
| **Carga entregue** | "Carga (número) entregue · (toneladas) t para (comprador)" | O modelo existe e pode ser visto na prévia. Veja a nota abaixo |
| **Boas-vindas** | "Bem-vindo ao AgroMonitor · (fazenda)" | O modelo existe e pode ser visto na prévia. Veja a nota abaixo |

Nota: para **Carga entregue** e **Boas-vindas** o código tem o modelo e a prévia, mas não foi achado o ponto que dispara o envio automático.

Quem dispara os e-mails automáticos:

- Sem banco (modo exemplo): o próprio navegador, enquanto a plataforma está aberta. O aviso de silo sai quando um aviso novo abre. Na primeira vez, os avisos que já estavam abertos só são anotados, para não disparar tudo de uma vez. O resumo sai quando o relógio passa da hora escolhida, uma vez por dia. A plataforma confere o relógio de 5 em 5 minutos. Nada vai para a caixa de ninguém: o e-mail fica registrado como **Simulado**.
- Com o banco ligado: o servidor, de hora em hora. Ele olha as últimas leituras de cada silo, manda o aviso dos silos que entraram em Atenção ou Crítico (ou cujos sensores pararam de enviar) e ainda não foram avisados naquele nível, e manda o resumo na hora escolhida, uma vez por dia, na hora de Brasília. Veja [Servidor e central](16-servidor-e-central.md).

Os e-mails saem de verdade quando o servidor tem a chave do provedor de e-mail (Resend). Sem ela, ficam como **Simulado**, para a tela mostrar o que sairia.

### Painel O que a fazenda recebe por e-mail

| Botão ou controle | O que faz |
|---|---|
| **Enviar e-mail de teste** (no celular, **Testar**) | Manda o modelo Teste para o e-mail de quem está logado. Enquanto envia, mostra **Enviando…** |
| Mais ações › **Adicionar destinatário** | Abre a janela para incluir um e-mail |
| Mais ações › **Ver modelos de e-mail** | Rola a página até o painel de modelos |
| Mais ações › **Quem é avisado** | Leva para a aba Avisos e contatos |
| Chave **Avisos novos de silo** | Liga ou desliga o e-mail de cada aviso que abre (grão esquentando, foco de calor, sensor mudo). Padrão: ligado |
| Chave **Resumo diário** | Liga ou desliga o resumo. Padrão: ligado |
| **Hora do resumo** | Escolhe a hora: 06:00, 07:00, 08:00, 18:00, 19:00 ou 20:00. Padrão: 07:00. Desligado quando o resumo está desligado |
| X ao lado de um e-mail (**Remover (e-mail)**) | Tira o destinatário da lista |
| **Adicionar destinatário** | Abre a janela para incluir um e-mail |
| **Ver quem é avisado** | Leva para a aba Avisos e contatos |

Cada chave grava na hora e mostra um aviso curto, como **Avisos de silo por e-mail ligados** ou "Resumo diário às 7h".

**Quem recebe**

- Com a lista vazia, os e-mails vão para quem está logado. A etiqueta verde mostra esse endereço. Com o banco ligado, o servidor usa os e-mails de toda a equipe ativa.
- Com a lista preenchida, só os endereços da lista recebem.
- Sem lista e sem ninguém logado aparece **Ninguém ainda.**

Abaixo da lista, a tela diz quais contatos marcaram o canal E-mail na aba Avisos e contatos, e lembra que o endereço deles entra aqui. Se nenhum marcou, aparece **Nenhum contato pediu aviso por e-mail.**

Resultados do teste:

| Aviso | O que quer dizer |
|---|---|
| **E-mail de teste enviado** | Saiu de verdade. Olhe a caixa de entrada e, na primeira vez, o spam |
| **E-mail de teste registrado** | Ficou como simulado: sem banco, ou com banco ainda sem a chave do provedor de e-mail |
| **O e-mail de teste não saiu** | Houve erro. O motivo vem junto |
| **Sem e-mail para receber** | Não há conta logada nem destinatário. A dica é **Entre com a sua conta ou adicione um destinatário.** |

### Janela Quem mais recebe os e-mails

Abre por **Adicionar destinatário**. Texto de apoio: **Avisos de silo, resumo diário e cargas entregues vão para este e-mail também.**

| Campo | O que é | Regras |
|---|---|---|
| **E-mail** | Endereço que passa a receber | Precisa ter formato de e-mail. Erro **Digite um e-mail válido.** Não pode repetir. Erro **Esse e-mail já recebe.** É gravado em minúsculas |

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem gravar |
| **Adicionar destinatário** | Inclui o e-mail na lista. A tecla Enter faz o mesmo |

Depois aparece **Destinatário adicionado**, com "(e-mail) passa a receber os e-mails da fazenda." Ao remover aparece **Destinatário removido**.

### Painel Modelos de e-mail

Mostra cada e-mail como ele chega: a linha **Assunto** e, embaixo, o corpo.

| Botão ou controle | O que faz |
|---|---|
| **Boas-vindas**, **Convite da equipe**, **Aviso de silo**, **Resumo diário**, **Carga entregue**, **Teste** | Troca o modelo da prévia. Abre em **Aviso de silo** |
| **Baixar HTML** | Baixa o modelo que está na prévia como arquivo `agromonitor-(modelo).html` |

A prévia usa os dados da própria fazenda:

- **Aviso de silo**: o primeiro aviso aberto. Se não houver, o primeiro ainda não resolvido. Se não houver nenhum, um aviso de amostra.
- **Resumo diário**: os silos, os avisos e as cargas de agora.
- **Carga entregue**: a carga entregue mais recente. Sem nenhuma, uma carga de amostra.
- **Boas-vindas**, **Convite da equipe** e **Teste**: o seu e-mail e o nome da fazenda.

No pé do painel: **Prévia com os dados desta fazenda.** e o endereço para onde os links do e-mail apontam.

### Painel Enviados

Lista os e-mails que a plataforma mandou ou registrou, do mais novo para o mais antigo. Guarda até 200.

| Coluna | O que mostra |
|---|---|
| **Quando** | Data e hora |
| **Para** | Destinatário |
| **Modelo** | Nome do modelo |
| **Assunto** | Assunto do e-mail |
| **Situação** | **Enviado** (verde), **Simulado** (azul) ou **Não saiu** (vermelho). Passar o mouse em **Não saiu** mostra o erro |

| Botão ou controle | O que faz |
|---|---|
| **Atualizar** | Relê a lista do banco. Só aparece com o banco ligado. Enquanto lê, mostra **Lendo…** |
| Paginação | 10 e-mails por página |
| **Enviar teste** | Aparece quando a lista está vazia. Manda o e-mail de teste |

Lista vazia: **Nenhum e-mail ainda**, com **Os avisos de silo e o resumo diário entram aqui sozinhos. Para ver o primeiro, mande um teste.** Enquanto lê: **Lendo os e-mails…**

Com o banco ligado, a lista vem do banco da fazenda. Sem banco, os e-mails ficam registrados só neste navegador e também no diário.

## Aba Limites por grão

![Aba Limites por grão](img/extra-config-limites.webp)

Define a partir de que temperatura e de que CO₂ um ponto do silo vira Atenção ou Crítico.

Os valores desta aba são uma PROPOSTA, a validar com um agrônomo. A própria tela diz isso no pé de cada painel. E lembre: um silo sem alerta não quer dizer silo seguro. O limite só diz quando a plataforma avisa.

### Painel Temperatura que gera aviso

Uma linha por grão: Soja, Milho, Trigo, Feijão, Arroz e Café. O padrão é o mesmo para todos: Atenção acima de 25 °C e Crítico acima de 35 °C.

No canto do painel aparece **padrão 25 / 35 °C em todos** ou, se algum foi mudado, quantos grãos estão ajustados.

Cada linha mostra:

- O selo e o nome do grão. Se o limite foi mudado, a etiqueta **ajustado**.
- Os silos que guardam esse grão, por exemplo "Silo A, Silo D", ou **nenhum silo com este grão**.
- Os dois campos de limite.
- As três faixas desenhadas, que mudam enquanto você digita: **Normal** (até o limite de atenção), **Atenção** (do limite de atenção ao de crítico) e **Crítico** (acima do limite de crítico).

| Campo | O que é | Regras |
|---|---|---|
| **Atenção acima de** | Temperatura, em °C, a partir da qual o ponto vira Atenção | De 0 a 80, de meio em meio grau. Obrigatório |
| **Crítico acima de** | Temperatura, em °C, a partir da qual o ponto vira Crítico | De 0 a 80, de meio em meio grau. Obrigatório. Tem de ser maior que o de atenção |

Erros: **Preencha os dois valores** e **Atenção tem de ser menor que Crítico**. Com erro, as faixas somem e o botão de salvar fica desligado.

| Botão ou controle | O que faz |
|---|---|
| **Salvar** | Grava os limites do grão. Só fica ativo quando algo mudou e não há erro |
| Mais ações › **Voltar ao padrão (25 / 35 °C)** | Grava de volta 25 e 35 para aquele grão. Desligado quando o grão já está no padrão |

Ao salvar aparece **Limites de (grão) salvos**, com **Os avisos já foram recalculados.** A mudança vale na hora para todos os silos daquele grão: o Início, os Alertas e a tela do Silo passam a usar o valor novo.

Como a regra usa o limite: um ponto com temperatura acima do limite de atenção vira Atenção. Acima do limite de crítico vira Crítico.

O pé do painel lembra duas regras que não mudam por grão: a de subida rápida (mais de 2 °C em um dia ou em uma semana pede atenção) e a de foco de calor. Elas estão em [Regras de aviso](17-regras-de-aviso.md).

### Painel CO₂ no grão que gera aviso

O CO₂ sobe antes da temperatura quando o grão começa a estragar. Este limite vale para todos os grãos.

| Campo | O que é | Regras |
|---|---|---|
| **Atenção acima de** | CO₂, em ppm, a partir do qual o ponto vira Atenção | De 400 a 20.000, de 100 em 100. Padrão 1.500 |
| **Crítico acima de** | CO₂, em ppm, a partir do qual o ponto vira Crítico | De 400 a 20.000, de 100 em 100. Padrão 3.000. Tem de ser maior que o de atenção |

| Botão ou controle | O que faz |
|---|---|
| **Salvar** | Grava os dois limites |
| Mais ações › **Voltar ao padrão (1.500 / 3.000 ppm)** | Grava de volta 1.500 e 3.000 |

Ao salvar aparece **Limites de CO₂ salvos**, com **O mapa de CO₂ e o painel do sensor já usam os novos valores.**

No pé do painel: o ar livre fica perto de 420 ppm. Acima de 1.500 ppm o grão costuma estar respirando demais, e vale olhar antes de a temperatura subir. Valores PROPOSTA, a validar com um agrônomo.

### O que não se muda aqui

A umidade segura de cada grão é um valor de referência fixo no sistema: 14 % para soja, milho e feijão, 13 % para trigo e arroz, 12 % para café. Não há campo para ela nesta tela.

## Aba Conexão da central

![Aba Conexão da central](img/extra-config-conexao.webp)

Mostra se a plataforma está ligada ao banco de dados, para onde a central manda as leituras, a chave de cada silo e como a central está agora. Tem três painéis: **Banco de dados**, **Como a central envia** e **Estado agora**.

### Modo exemplo e modo ao vivo

| Modo | O que é | Etiqueta no painel |
|---|---|---|
| Exemplo | A plataforma não está ligada a um banco. Tudo é a Fazenda Santa Luzia de exemplo e fica só neste navegador | **Modo exemplo** |
| Ao vivo | A plataforma está ligada ao banco. As leituras vêm da central e o que você muda vale para toda a equipe | **Ao vivo** |
| Ao vivo com problema | O banco está ligado, mas a última operação falhou | **Ao vivo, com erro** |

O modo não se troca por um botão. Ele depende de a plataforma ter sido publicada com o endereço e a chave pública do banco. Veja [Banco de dados](15-banco-de-dados.md) e [Código e comandos](18-codigo-e-comandos.md).

A mesma informação aparece na barra de cima de todas as telas: **Dados de exemplo** ou **Ao vivo**.

### Painel Banco de dados, no modo exemplo

Mostra o texto **Tudo o que você vê é de exemplo e fica só neste navegador. Para ligar o banco de verdade há dois caminhos: no seu computador (para testar) ou na nuvem (para usar na fazenda).** e dois roteiros lado a lado.

| Roteiro | Resumo dos passos |
|---|---|
| **No computador (banco local)** | Instalar o Docker, rodar o comando que cria o banco com a fazenda de exemplo, reiniciar a plataforma e entrar com a conta de exemplo, rodar as funções e o simulador de central, abrir o painel do banco local |
| **Na nuvem (Supabase)** | Criar o projeto e mandar as tabelas, publicar as funções, cadastrar os segredos do e-mail, cadastrar o endereço e a chave pública do banco na publicação do site, entrar de novo |

| Botão ou controle | O que faz |
|---|---|
| **Passo a passo completo** | Abre em outra aba o guia `docs/banco.md` do projeto |

### Painel Banco de dados, no modo ao vivo

Quatro números no alto:

| Número | De onde vem |
|---|---|
| **Fazenda** | Nome da fazenda aberta no banco. É a primeira em que você é membro. Enquanto abre, mostra "abrindo…" |
| **Projeto** | Endereço do banco, sem a chave. Diz se é **Supabase na nuvem** ou **Docker neste computador** |
| **Última sincronização** | Há quanto tempo o banco respondeu pela última vez, com a data e a hora. Sem resposta ainda, mostra um traço e "ainda não respondeu" |
| **Silos no banco** | Quantos silos estão cadastrados no banco. Cada um tem a sua chave |

Se houver erro de sincronização, ele aparece numa linha com a etiqueta **Atenção**.

| Botão ou controle | O que faz |
|---|---|
| **Testar conexão** | Faz uma consulta leve ao banco e mede o tempo de resposta. Enquanto testa, mostra **Testando…** |
| **Copiar endereço** | Copia o endereço de envio da central |
| **Copiar chave** | Copia a chave daquele silo |
| Mais ações do silo › **Mostrar chave** ou **Esconder chave** | Mostra a chave inteira ou volta a esconder o meio |
| Mais ações do silo › **Copiar endereço de envio** | Copia o endereço de envio |
| Mais ações do silo › **Ver silo** | Leva para a tela do silo |
| **Passo a passo para ligar o banco (computador e nuvem)** | Abre e fecha os dois roteiros descritos acima |

**Testar conexão**

- Deu certo: aviso **Banco conectado** e uma linha com a etiqueta **Conectado**, o texto "Banco respondeu em (tempo) ms." e a hora do teste. A lista de silos e os dados da central são relidos.
- Não deu: aviso **Banco não respondeu** e uma linha com a etiqueta **Atenção** e o motivo.

Motivos que a tela sabe explicar:

| Mensagem | Quando |
|---|---|
| **As tabelas ainda não existem neste banco.** | O banco está vazio, sem as tabelas |
| **Sem conexão com o banco.** | Falta internet ou o banco local está parado |
| **Sua conta não tem permissão para isso nesta fazenda.** | O papel da conta não deixa |
| **Sua sessão venceu. Entre de novo.** | A sessão expirou |
| **O banco respondeu com erro.** | Outro erro, em geral endereço ou chave errados na publicação |

**O endereço para onde a central envia**

A linha **Endereço que a central chama (POST, cabeçalho x-device-key)** mostra o endereço da função do servidor que recebe as leituras. A central faz um envio do tipo POST para esse endereço e manda a chave do silo no cabeçalho `x-device-key`. O formato do envio está em [Servidor e central](16-servidor-e-central.md).

**A chave de cada silo**

A tabela tem uma linha por silo do banco:

| Coluna | O que mostra |
|---|---|
| **Silo** | Nome do silo |
| **Código** | Código interno do silo, como `silo-a` |
| **Chave da central** | A chave do silo. Por padrão só aparecem o começo e o fim, com o meio escondido |

A chave identifica o silo. Quem tem a chave consegue mandar leituras em nome dele. Por isso a tela avisa: **A chave identifica o silo: quem tem a chave consegue mandar leituras. Não a publique.** Esta wiki não traz chave nenhuma. Cada silo ganha a sua quando é criado.

Ao copiar aparece **Endereço copiado** ou "Chave de (silo) copiado", com **Cole na configuração da central.** Se o navegador não deixar copiar: **Não deu para copiar**, com **Selecione o texto e copie à mão.**

Sem silo no banco: **Nenhum silo no banco ainda**, com a dica de cadastrar o primeiro na aba Fazenda e silos. Enquanto lê: **Lendo os silos…**

### Painel Como a central envia

| Campo | O que é | Regras |
|---|---|---|
| **Rede** | Como a central chega à internet | **4G**, **Wi-Fi** ou **Rádio**. Padrão: 4G |
| **Intervalo de envio** | De quanto em quanto tempo a central manda leituras | A cada 15, 30 ou 60 min. Padrão: 60. Intervalo menor gasta mais bateria de reserva |
| **Guardar leituras na central por** | Por quanto tempo a central guarda as leituras se faltar internet | 7, 15 ou 30 dias. Padrão: 30 |

| Botão ou controle | O que faz |
|---|---|
| **Salvar** | Grava as três escolhas. Só fica ativo quando algo mudou |

Com rascunho aparece **Há mudanças sem salvar: a central só recebe depois de salvar.** Sem rascunho: **A central recebe a configuração no próximo contato.** Ao salvar aparece **Enviado para a central**, com o resumo da escolha e "Vale no próximo contato."

### Painel Estado agora

No canto, a etiqueta **Em contato** (verde) ou **Sem contato** (amarela). A central conta como em contato quando a última leitura chegou há 60 minutos ou menos.

| Número | De onde vem |
|---|---|
| **Central** | Nome da central e a versão do firmware. Sem versão: "firmware desconhecido" |
| **Última leitura** | Há quanto tempo a central falou. Embaixo: "dentro do esperado" ou "atrasada". Se a central do banco nunca falou: "nunca" |
| **Envia a cada** | Intervalo em uso na central, em minutos |
| **Sinal** | **Bom** (−70 dBm ou melhor), **Médio** (até −85 dBm) ou **Fraco**, com o valor em dBm |
| **Bateria de reserva** | Carga em %. **Boa** (50 % ou mais), **Baixa** (20 % ou mais) ou **Trocar** |
| **Energia** | De onde a central se alimenta e por que rede fala |

| Botão ou controle | O que faz |
|---|---|
| **Testar central** | Com o banco ligado, relê do banco quando a central falou. Sem banco, simula uma resposta depois de um instante |

Resultados do teste: **Central falou com o banco** (com o tempo do último contato), **A central ainda não mandou nada** (com a dica **Confira a chave e o endereço de envio.**) ou, no modo exemplo, **Central respondeu**, com o sinal e quantos sensores estão enviando.

No modo exemplo o pé do painel diz: **Números de exemplo. Com o banco ligado, vêm da central de verdade.**

## Aba Equipe

![Aba Equipe](img/extra-config-equipe.webp)

Mostra quem entra na fazenda e com que papel. Tem dois painéis: **Quem entra na fazenda** e **O que cada papel pode**.

### Papéis

| Papel | O que pode |
|---|---|
| **Dono** | Vê e mexe em tudo, convida e remove pessoas |
| **Funcionário** | Vê e mexe em tudo, menos na equipe |
| **Nosso técnico** | Só olha. Cuida da central e dos sensores |

A fazenda sempre fica com pelo menos um dono ativo.

No modo exemplo a equipe tem três pessoas de exemplo (você como dono, um funcionário e o nosso técnico), fica guardada só neste navegador e qualquer pessoa pode convidar, trocar papel e remover.

### Painel Quem entra na fazenda

No alto aparece o total, por exemplo "3 pessoas · 1 convite pendente".

| Coluna | O que mostra |
|---|---|
| **Pessoa** | E-mail da pessoa. A sua linha leva a etiqueta **você** |
| **Papel** | **Dono** (verde), **Funcionário** (azul) ou **Nosso técnico** (verde-azulado) |
| **Situação** | **Ativo** ou **Convidado** |

| Botão ou controle | O que faz |
|---|---|
| **Convidar** | Abre a janela de convite. Desligado para quem não é dono |
| Botão com setas em círculo (**Atualizar**) | Relê a equipe do banco. Só aparece com o banco ligado |
| Mais ações › **Tornar dono**, **Tornar funcionário**, **Tornar nosso técnico** | Troca o papel da pessoa. Aparecem só os papéis diferentes do atual |
| Mais ações › **Remover da equipe** | Pede confirmação e tira a pessoa da fazenda |
| Mais ações › **Sair da fazenda** | Aparece na sua própria linha, no lugar de remover. Pede confirmação e tira você da fazenda |

Para quem não é dono, no lugar do menu aparece o texto **só o dono mexe**.

Na linha do único dono ativo, trocar papel e remover ficam desligados.

### Estado do convite

| Situação | O que quer dizer |
|---|---|
| **Convidado** | O convite foi feito e a pessoa ainda não entrou com esse e-mail |
| **Ativo** | A pessoa já entrou e faz parte da fazenda |

O convite não depende de link. Ele fica guardado com o e-mail da pessoa. Quando alguém entra na plataforma com esse e-mail (criando a conta ou usando uma que já tem), o convite vira participação ativa na hora, e a pessoa abre a fazenda de quem convidou. Veja [Entrar e criar conta](12-entrar-e-criar-conta.md).

### Janela Convidar para a equipe

Abre pelo botão **Convidar**. Texto de apoio: **A pessoa cria a conta com este e-mail e já entra na fazenda.**

| Campo | O que é | Regras |
|---|---|---|
| **E-mail** | E-mail da pessoa convidada | Formato de e-mail. Erro **Digite um e-mail válido.** Não pode ser de alguém que já está na equipe. Erro **Essa pessoa já está na equipe.** É gravado em minúsculas |
| **Papel** | **Dono**, **Funcionário** ou **Nosso técnico** | Começa em **Funcionário**. Embaixo aparece o que o papel escolhido pode |

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem convidar |
| **Convidar** | Registra o convite e manda o e-mail. Enquanto envia, mostra **Enviando…**. A tecla Enter faz o mesmo |

O que acontece ao convidar:

1. A pessoa entra na lista com a situação **Convidado**.
2. Aparece **Convite feito**, com "(e-mail) entra como (papel) quando criar a conta com esse e-mail."
3. A plataforma manda o e-mail **Convite da equipe**, com o nome da fazenda, quem convidou, o papel e o botão **Entrar na fazenda**.

Resultado do e-mail:

| Aviso | O que quer dizer |
|---|---|
| **Convite enviado** | O e-mail saiu de verdade |
| **Convite de exemplo registrado** | O e-mail ficou como simulado, na aba E-mails |
| **O convite valeu, mas o e-mail não saiu** | O convite está registrado, mas o e-mail falhou. Avise a pessoa por outro meio |

Se o convite em si falhar aparece **Não deu para convidar**, com o motivo.

### Trocar papel

Pelo menu Mais ações da pessoa. Depois aparece **Papel trocado**, com "(e-mail) agora é (papel)." Em caso de falha: **Não deu para trocar o papel**. Se a pessoa é o único dono, a regra é **Passe o papel de dono para outra pessoa antes.**

### Confirmação Remover da equipe e Sair da fazenda

| Caso | Título | Texto |
|---|---|---|
| Outra pessoa | **Remover (e-mail)?** | **Essa pessoa deixa de entrar na fazenda. Dá para convidar de novo depois.** |
| Você mesmo | **Sair da fazenda?** | **Você deixa de ver esta fazenda. Outro dono pode convidar você de novo.** |

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem remover |
| **Remover** ou **Sair** | Tira a pessoa da equipe |

Depois aparece **Pessoa removida**, com "(e-mail) não entra mais na fazenda." Em caso de falha: **Não deu para remover**. Para o único dono, a regra é **A fazenda precisa de pelo menos um dono.**

### Painel O que cada papel pode

Três cartões, um por papel, com o mesmo texto da tabela de papéis acima.

## Aba Conta

![Aba Conta](img/extra-config-conta.webp)

Tem três painéis: **Sua conta**, **Dados de exemplo** e **Sobre**.

### Painel Sua conta

Mostra um círculo com a primeira letra do seu e-mail e a linha **Você entra com**, seguida do e-mail da conta. A conta é só e-mail e senha: não há campo de nome nem troca de e-mail nesta tela.

No canto, a etiqueta **Conta no banco** (com o banco ligado) ou **Conta de demonstração** (sem banco).

| Botão ou controle | O que faz |
|---|---|
| **Trocar senha** | Abre a janela de troca de senha. Só aparece com o banco ligado |
| **Sair** | Encerra a sessão e leva para a tela de entrada |

No modo exemplo o pé do painel explica: **Conta de demonstração: qualquer e-mail entra e a senha não é guardada. Com o banco ligado, aqui dá para trocar a senha de verdade.**

### Janela Trocar senha

Texto de apoio: **Vale para todos os aparelhos em que você entra.**

| Campo | O que é | Regras |
|---|---|---|
| **Nova senha** | A senha nova | Pelo menos 6 caracteres. Erro **Pelo menos 6 caracteres** |
| **Repita a nova senha** | A mesma senha, de novo | Igual à primeira. Erro **As duas senhas precisam ser iguais** |

A janela não pede a senha atual.

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem trocar |
| **Trocar senha** | Grava a senha nova. Enquanto grava, mostra **Salvando…** |

Depois aparece **Senha trocada**, com **Use a nova senha na próxima vez que entrar.** Em caso de falha: **Não deu para trocar a senha**, com **Saia, entre de novo e tente outra vez.**

É também por aqui que se escolhe a senha nova depois de pedir a recuperação por e-mail. Veja [Entrar e criar conta](12-entrar-e-criar-conta.md).

### Painel Dados de exemplo

| Botão ou controle | O que faz |
|---|---|
| **Restaurar dados de exemplo** | Abre a confirmação |

Confirmação: **Restaurar os dados de exemplo?** O texto avisa que contatos, limites, nível dos silos, cargas, estoque e agenda voltam ao exemplo original, e que não dá para desfazer.

| Botão ou controle | O que faz |
|---|---|
| **Cancelar** | Fecha sem restaurar |
| **Restaurar** | Faz a restauração |

Depois aparece **Dados de exemplo restaurados**, com **Silos, contatos, limites, cargas e agenda voltaram ao início.**

O que o botão faz em cada modo:

- Sem banco: tudo o que foi mudado neste navegador é apagado e a Fazenda Santa Luzia volta ao começo. Isso inclui os silos criados, os contatos, os limites, as cargas, o estoque, a agenda, a equipe de exemplo e a lista de e-mails.
- Com o banco ligado: a plataforma limpa a cópia guardada neste navegador e relê tudo do banco da fazenda. As leituras dos sensores não mudam. O texto da tela fala em voltar ao exemplo também no banco, mas no código este botão não grava nada no banco: ele só relê o que está lá.

### Painel Sobre

Mostra o nome **AgroMonitor**, a etiqueta **ao vivo** ou **demonstração** e a versão.

| Botão ou controle | O que faz |
|---|---|
| **Página inicial** | Abre o site. Veja [Site](14-site.md) |
| **Privacidade e termos** | Abre a página legal, na parte de privacidade |

## Estados da tela

| Estado | Onde | O que aparece |
|---|---|---|
| Vazio | Silos | **Nenhum silo cadastrado**, com **Cadastre o primeiro: nome, grão e medidas bastam.** e o botão **Adicionar silo** |
| Vazio | Contatos | **Ninguém cadastrado**, com **Sem contato, o aviso não chega a ninguém.** e o botão **Adicionar contato** |
| Vazio | E-mails enviados | **Nenhum e-mail ainda**, com o botão **Enviar teste** |
| Vazio | Chaves dos silos | **Nenhum silo no banco ainda** |
| Vazio | Equipe | **Só você por enquanto**, com **Convide quem trabalha na fazenda e o nosso técnico.** e o botão **Convidar** |
| Carregando | E-mails enviados | **Lendo os e-mails…** e o botão **Lendo…** |
| Carregando | Chaves dos silos | **Lendo os silos…** |
| Carregando | Equipe | **Lendo a equipe…** |
| Carregando | Previsão do tempo | Etiqueta **buscando previsão…** |
| Carregando | Fazenda no banco | **abrindo…** no número Fazenda |
| Erro | Banco | Linha com a etiqueta **Atenção** e o motivo. O mesmo motivo aparece na barra de cima |
| Erro | Equipe | O motivo no lugar da lista, por exemplo "Não deu para ler a equipe." |
| Erro | Previsão do tempo | Etiqueta **sem rede: previsão de exemplo** |
| Sem leitura | Estado agora | **Sem contato**, e em Última leitura "atrasada" ou "nunca" |
| Sem permissão | Equipe | Botão **Convidar** desligado e o texto **só o dono mexe** |
| Sem permissão | Silos e demais abas | **Sua conta não tem permissão para isso nesta fazenda.** |
| Modo exemplo | Todas as abas | Rodapé **Configurações de exemplo, guardadas só neste navegador.** |

## Quem pode fazer o quê

No modo exemplo não há distinção: quem está no navegador mexe em tudo.

Com o banco ligado, vale o papel da pessoa na fazenda. Quem decide é o banco, não só a tela.

| Ação | Dono | Funcionário | Nosso técnico |
|---|---|---|---|
| Ver todas as abas | Sim | Sim | Sim |
| Mudar fazenda, localização, contatos, e-mails, limites e envio da central | Sim | Sim | Não |
| Criar, editar e remover silo | Sim | Sim | Não |
| Ver e copiar a chave e o endereço da central | Sim | Sim | Sim |
| Testar conexão e testar central | Sim | Sim | Sim |
| Convidar, trocar papel e remover da equipe | Sim | Não | Não |
| Trocar a própria senha e sair | Sim | Sim | Sim |

Para o funcionário e o técnico, a aba Equipe mostra a lista, mas sem menu de ações.

Para o técnico, as outras abas mostram os mesmos botões. Se ele tentar gravar, o banco recusa, a barra de cima mostra **Sua conta não tem permissão para isso nesta fazenda.** e a mudança não vale para a equipe.

## No celular e no tablet

![Configurações no celular](img/plataforma-celular-14-configuracoes.webp)

- A barra de abas não quebra em duas linhas: ela rola para o lado. Os ícones das abas só aparecem em telas bem largas.
- Fazenda: os campos Nome, Cidade e UF ficam um embaixo do outro.
- Localização: a busca fica em cima e a latitude e a longitude ficam lado a lado, embaixo.
- Silos: a tabela vira uma lista de cartões, um por silo, com os botões embaixo. O total de silos some do alto do painel.
- Contatos: a linha continua a mesma, com o texto quebrando em mais linhas.
- E-mails: o botão **Enviar e-mail de teste** vira **Testar**. A lista de enviados vira cartões, sem rolar de lado.
- Limites: o grão, os campos e os botões ficam empilhados. O texto do canto do painel some.
- Conexão: os números ficam em duas colunas, a coluna **Código** some e os dois roteiros ficam um embaixo do outro.
- Equipe: a tabela vira cartões, com o e-mail, o papel e a situação. A contagem de pessoas some.
- Nas janelas, os pares de campos lado a lado (como Nome e Grão, ou Nome e Papel) passam a ficar um embaixo do outro. Capacidade, Altura e Diâmetro continuam na mesma linha.

## Por dentro

Arquivos principais:

| Arquivo | Papel |
|---|---|
| `src/pages/SettingsPage.tsx` | A tela e as abas. Lê e grava a aba em `?aba=` |
| `src/components/settings/FarmTab.tsx` | Fazenda, localização e lista de silos |
| `src/components/settings/SiloFormDialog.tsx` | Janela de criar e editar silo |
| `src/components/settings/ContactsTab.tsx` e `ContactDialog.tsx` | Contatos e preferências de aviso |
| `src/components/settings/EmailsTab.tsx` | E-mails, modelos e enviados |
| `src/components/settings/LimitsTab.tsx` | Limites de temperatura e de CO₂ |
| `src/components/settings/ConnectionTab.tsx` | Banco, chaves, envio e estado da central |
| `src/components/settings/TeamTab.tsx` | Equipe e convites |
| `src/components/settings/AccountTab.tsx` | Conta, senha, dados de exemplo e sobre |
| `src/lib/settingsStore.ts` | Configurações da fazenda e de e-mail |
| `src/lib/weather.ts` | Busca de cidade e previsão do tempo |
| `src/lib/backend/silos.ts` | Criar, editar e apagar silo no banco |
| `src/lib/backend/team.ts` | Equipe, regras do último dono e convites |
| `src/lib/backend/email.ts` e `src/lib/emailNotify.ts` | Envio de e-mail e e-mails automáticos do modo exemplo |
| `src/lib/backend/farmInfo.ts` | Silos com chave e dados da central |
| `src/lib/backend/supabase.ts` e `status.ts` | Cliente do banco, teste de conexão, modo e mensagens de erro |
| `src/lib/store.ts` e `src/lib/backend/sync.ts` | Guarda no navegador e sincronização com o banco |

Onde cada coisa é guardada:

| O quê | Modo exemplo | Com o banco ligado |
|---|---|---|
| Fazenda, localização, contatos, limites, CO₂, envio da central, preferências de aviso | Documento `settings` no navegador | Documento `settings` na tabela `farm_state` |
| Preferências de e-mail e destinatários | Documento `emailSettings` no navegador | Documento `emailSettings` em `farm_state` |
| Silos | Documentos `silo-specs` e `silos` no navegador | Tabelas `silos`, `cables` e `points` |
| Equipe | Documento `team`, só neste navegador | Tabela `farm_members` |
| E-mails enviados | Documento `emails`, só neste navegador, até 200 | Tabela `email_log`, últimos 200 |
| Chave de cada silo | Não existe | Coluna `device_key` da tabela `silos`, criada pelo banco |
| Dados da central | Valores de exemplo de `src/data/equipment.ts` | Tabela `gateways` |
| Senha | Não é guardada | Autenticação do Supabase |

Detalhes que valem saber:

- Com o banco ligado, cada mudança num documento é gravada cerca de 600 ms depois, com um número de versão. Se outra pessoa gravou antes, a plataforma puxa a versão do servidor em vez de sobrescrever. O que outra pessoa muda chega em tempo real.
- O nome mostrado no menu e usado nos e-mails, com o banco ligado, é o da tabela `farms`. O campo **Nome** da aba Fazenda grava em `settings.farm.name`.
- O código de um silo novo é `silo-` mais o nome sem acento, com número no fim se já existir. Os pontos ganham códigos como `G-C1-P1`.
- As permissões vêm das regras do banco: `can_edit` deixa dono e funcionário gravarem, e só o dono mexe em `farm_members`. O técnico pode gravar na tabela `gateways`.
- A função do servidor `notify` manda, numa mesma rodada, para os contatos na ordem da lista, usando o horário de cada contato. WhatsApp, SMS e ligação só saem se o servidor tiver os segredos dos provedores. A passagem para o próximo contato depois de 10 minutos está escrita na tela como regra, e não foi achada no código do servidor.
- As preferências do painel **Preferências de aviso** e as escolhas do painel **Como a central envia** ficam gravadas em `settings.notify` e `settings.connection`. Não foi achada outra parte do código que leia esses valores. O horário do resumo por e-mail que o servidor usa é o da aba E-mails.
- **Testar aviso** e, no modo exemplo, **Testar central** são simulações na tela.
- O teste de conexão faz uma consulta leve na tabela `farms`.
- A prévia dos modelos usa os mesmos modelos do servidor, em `supabase/functions/_shared/emailTemplates.ts`.

Mais sobre o banco em [Banco de dados](15-banco-de-dados.md). Mais sobre a central em [Servidor e central](16-servidor-e-central.md) e em [Equipamentos](10-equipamentos.md).

[Voltar ao índice](Home.md)
