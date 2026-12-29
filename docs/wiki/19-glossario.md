# Glossário

As palavras da plataforma, em ordem alfabética. Servem para quem usa as telas e para quem lê o código.

Os limites e as regras citados aqui são uma proposta e ainda serão validados por agrônomo. Os números exatos estão em [Regras de aviso](17-regras-de-aviso.md).

| Palavra | O que quer dizer |
| --- | --- |
| **Acima do grão** | Ponto do cabo que está acima do nível informado. Mede o ar, e não o grão, e por isso não gera aviso. No mapa aparece como "–". |
| **Admin** | O admin da plataforma: quem presta o serviço. Vê todas as fazendas pela central de admin e pode abrir uma fazenda para ver o que o cliente vê. |
| **Aeração** | Passar ar de fora pelo grão com o ventilador, para resfriar. A plataforma diz se é boa hora e registra quando foi ligada e desligada. Ela não liga o ventilador. |
| **Agenda** | A lista de eventos (vistoria, expurgo, manutenção, aeração, amostragem) junto com as cargas, por dia. É o que o Calendário mostra. |
| **Ajuste** | Movimento de estoque que corrige a quantidade de um silo, sem ser entrada nem saída. |
| **Amostragem** | Tipo de evento da agenda. O título padrão é "Amostragem de umidade": tirar uma amostra do grão para conferir. |
| **Ao vivo** | Modo em que a plataforma está ligada ao banco. Os dados ficam no servidor, aparecem para toda a equipe e as leituras são as dos sensores. |
| **Ar agora** | Painel do silo com o ar medido pela central: CO₂ no topo, ar dentro, umidade dentro e ar fora, com as últimas 48 horas. |
| **Atenção** | Nível do meio. Pede acompanhamento: temperatura acima do limite de atenção, grão esquentando, sensor mudo ou silo sem medição. |
| **Aviso** | Um problema que precisa de alguém, e não um sensor. Também chamado de alerta. Cada silo tem no máximo dois ao mesmo tempo. |
| **Bateria do módulo** | Carga do módulo do silo, em %. A tela chama de Boa (50 % ou mais), Baixa (20 % ou mais) ou Trocar. |
| **Bitrem** | Tipo de caminhão do cadastro de motoristas, com 37 t de capacidade sugerida. Os outros são Truck (14 t), Carreta (30 t) e Rodotrem (48 t). |
| **Cabo** | A haste que desce dentro do grão com os sensores. Um silo tem 1, 3 ou 5 cabos, chamados Centro, Oeste, Leste, Norte e Sul. |
| **Calibração do CO₂** | Ajuste do sensor de CO₂ de um módulo: ao ar livre ele deve marcar 420 ppm. Vence depois de 180 dias. |
| **Carência** | Tempo depois do expurgo em que não se expede nem se entra no silo. Vai do dia do expurgo até a data de fim marcada no evento. |
| **Carga** | Um caminhão marcado para levar grão de um silo para um contrato, num dia e período. Passa por planejada, aguardando, carregando, em viagem e entregue. |
| **Central** | O equipamento da fazenda que recebe as leituras dos módulos dos silos e envia para o servidor, por 4G, Wi-Fi ou rádio. |
| **Central de admin** | A área `/admin`, só para o admin da plataforma: visão geral, fazendas, centrais, avisos, e-mails, usuários e sistema. |
| **Chave do silo** | Código único de cada silo no banco. A central manda essa chave junto com as leituras, para o servidor saber de qual silo são. |
| **Ciclo de uma viagem** | Quantas horas o motorista leva para ir, descarregar e voltar. Serve para sugerir quem consegue levar a carga no dia. |
| **CNH** | A habilitação do motorista. O cadastro guarda a validade. Carga com motorista de CNH vencida ganha um alerta. |
| **Contato** | Pessoa que é avisada quando abre um aviso. Tem telefone, os canais (WhatsApp, SMS, ligação, e-mail) e o horário em que pode ser avisada. |
| **Contrato** | Uma venda: comprador, cidade, grão, total em toneladas e prazo. As cargas vão abatendo o contrato. |
| **Convidado** | Pessoa da equipe que recebeu o convite por e-mail e ainda não entrou. Depois de entrar vira "ativo". |
| **CO₂** | Gás que o grão solta quando respira ou começa a estragar. Medido em ppm. Costuma subir antes da temperatura. |
| **Crítico** | O nível mais grave. Pede ação agora: foco de calor ou temperatura acima do limite de crítico. |
| **Desde a instalação** | Texto que aparece no lugar do tempo quando um ponto nunca mandou nenhuma leitura. |
| **Diário** | O registro de tudo o que aconteceu, com data, hora e quem fez: estado, nível, aeração, avisos, cargas, estoque, agenda, equipamento e notas. |
| **Dono** | Papel da equipe que vê e mexe em tudo, e que convida e remove pessoas. Toda fazenda precisa de pelo menos um. |
| **Edge Function** | Função que roda no servidor do Supabase. São quatro: `ingest` (recebe leituras), `notify` (avisa), `send-email` (manda e-mail) e `admin` (ações da central de admin). |
| **Em contato** | A central está falando com o servidor. O contrário é "sem contato". Na central de admin, uma central que parou aparece como **Muda** e uma que nunca enviou como **Nunca falou**. |
| **Em tratamento** | Etapa do aviso depois que alguém apertou **Vou cuidar**. Os outros veem que já tem gente cuidando. |
| **Estado do silo** | Em que fase o silo está: Armazenando, Enchendo ou esvaziando, Vazio, Em expurgo ou Em manutenção. Muda o que gera aviso. |
| **Etapa do motorista** | Cada passo que o motorista marca pelo link: a caminho da fazenda, carregando, saiu da fazenda, na estrada, chegando e entregue. |
| **Exemplo (modo)** | Modo sem banco. A plataforma abre com a fazenda de exemplo e tudo fica guardado só no navegador. |
| **Expurgo** | Tratamento do grão com gás contra insetos. Durante o expurgo não se liga a aeração e não se entra no silo. Depois vem a carência. |
| `farm_state` | A tabela do banco em que cada pedaço do estado da fazenda vira um documento, com versão. |
| **Fazenda de exemplo** | A Fazenda Santa Luzia, com os silos A a F. Serve para demonstrar a plataforma. No banco, uma fazenda pode ser marcada como exemplo. |
| **Firmware** | O programa que roda dentro da central. A tela mostra a versão. |
| **Foco de calor** | Um ponto que esquenta mais que o resto do grão: subiu 5 °C ou mais em 7 dias, ou está 5 °C acima dos vizinhos e subindo. É crítico. |
| **Funcionário** | Papel da equipe que vê e mexe em tudo, menos na equipe. |
| **Grão esquentando** | Aviso de atenção para um ponto que subiu mais de 2 °C em 24 horas ou em 7 dias, ainda abaixo do limite. |
| **Impureza** | Porcentagem de material que não é grão, anotada no ticket da balança e nos movimentos de estoque. |
| **Janela de aeração** | As horas, nas próximas 24, em que o ar de fora está frio e seco o bastante para aerar. |
| **Leitura** | O que um sensor mediu num instante: temperatura e, quando o sensor tem, umidade do grão e CO₂. |
| **Leitura estranha** | Valor que não faz sentido para um sensor: temperatura abaixo de -10 °C ou acima de 80 °C, ou umidade fora de 5 a 30 %. |
| **Limite** | A temperatura acima da qual um ponto vira atenção ou crítico. O padrão é 25 °C e 35 °C, ajustável por grão. É uma proposta, a validar com agrônomo. |
| **Link do motorista** | O endereço `/carga/` seguido de um código de 10 letras e números. O motorista abre no celular, sem conta, e marca as etapas da carga. |
| **Lote** | O grão que entrou num silo: safra, origem, dia da primeira entrada, umidade e impureza na entrada. |
| **Massa de grão** | Todo o grão guardado dentro do silo, visto como um volume só. O foco de calor nasce no meio dela, onde ninguém vê. |
| **Módulo** | O equipamento de cada silo que junta os cabos e fala com a central. Tem bateria e sinal próprios. |
| **Movimento** | Uma linha do estoque: entrada, saída ou ajuste, com toneladas, silo e, se houver, placa e ticket. |
| **Nível do grão** | A altura do grão dentro do silo, em metros, informada na tela. Define quais sensores contam e quantas toneladas o silo tem. |
| **Normal** | Nenhum aviso nos cabos e pelo menos um sensor dentro do grão medindo. Não quer dizer que o grão está seguro. |
| **Peso bruto, tara e líquido** | O caminhão cheio, o caminhão vazio e a diferença entre os dois. O líquido é o que sai do estoque. |
| **Ponto** | Cada sensor de um cabo. Ficam a cada 2 metros de altura, a partir de 1 metro da base. |
| **Ponto mais quente** | O sensor de maior temperatura entre os que estão dentro do grão e têm leitura válida. |
| **ppm** | Partes por milhão. A unidade do CO₂. O ar livre fica perto de 420 ppm. |
| **Primeiros passos** | Lista do Início para quem acabou de entrar: cadastrar silo, definir quem é avisado, ligar a central e conferir os limites. |
| **PWA** | Aplicativo instalável. A plataforma pode ser instalada no celular ou no computador e abre em tela própria. |
| **Quebra** | A diferença entre o que as entradas e saídas dizem que deveria ter no silo e o que o nível informado mostra. Acima de 0,8 % ganha um alerta. |
| **Resolvido** | Etapa final de um aviso. Quem resolve pode escrever o que foi feito, e isso vai para o diário e para o relatório. |
| **Resumo diário** | Mensagem enviada uma vez por dia, na hora escolhida, com a situação de cada silo, as cargas do dia e o que fazer. |
| **RLS** | Regras de acesso do banco, linha por linha. Garantem que cada fazenda só enxerga o que é dela, mesmo que a tela erre. |
| **Safra** | O período de colheita a que o grão pertence. Aparece no lote e nos totais do motorista (viagens e toneladas na safra). |
| **Saldo do contrato** | Quanto ainda falta carregar para fechar um contrato. |
| **Sem medição** | Situação do silo em que nenhum sensor dentro do grão tem leitura válida. O sistema não consegue avisar e pede atenção. |
| **Sem sinal** | Como o mapa do silo mostra um sensor mudo. Aparece como "?". |
| **Sensor mudo** | Sensor que não manda leitura há mais de 180 minutos. Enquanto isso, aquele ponto não gera aviso de temperatura. |
| **Silo** | Onde o grão fica guardado. Cada um tem nome, grão, capacidade em toneladas, altura, diâmetro e cabos. |
| **Simulado** | Tem dois usos. E-mail simulado é o que ficou só registrado, sem sair de verdade. Dados simulados são as leituras de exemplo, que não vêm de sensor real. |
| **Sinal** | Força da comunicação da central ou do módulo, em dBm. A tela chama de Bom, Médio ou Fraco. |
| **Situação** | O selo do silo: Crítico, Atenção, Sem medição, Normal ou Vazio. Sai do pior ponto do silo. |
| **Store** | No código, um guarda-dados: mantém um pedaço do estado na memória e no navegador e, ao vivo, no banco. |
| **Supabase** | O serviço que fornece o banco de dados, o login, o tempo real e as funções do servidor. |
| **Técnico** | Papel **Nosso técnico** na equipe: só olha, e cuida da central e dos sensores. |
| **Temperatura alta** | Aviso para um ponto acima do limite de atenção ou de crítico do grão. |
| **Tempo real** | O que uma pessoa muda aparece na hora para as outras, sem recarregar. Também é como a tela fica sabendo que a central mandou leitura. |
| **Ticket de balança** | O comprovante da pesagem da carga: número, peso bruto, tara, umidade e impureza. Fecha a carga e dá baixa no estoque. |
| **Umidade do grão** | Quanta água o grão tem, em %. É medida pelos sensores que têm essa função. Hoje é só exibição: não abre aviso. |
| **Umidade segura** | A umidade até a qual o grão pode ser armazenado: 14 % para soja, milho e feijão, 13 % para trigo e arroz, 12 % para café. Valor de referência, a validar. |
| **Vazio** | Estado do silo sem grão. Os avisos do grão ficam desligados. |
| **Ver como cliente** | Ação da central de admin que abre a plataforma de uma fazenda como o cliente vê. Uma faixa no topo avisa, com o botão **Sair da fazenda**. |
| **Visto** | Etapa do aviso em que alguém marcou que já olhou, sem assumir. |
| **Vistoria** | Tipo de evento da agenda: ir olhar o silo. Sem silo escolhido, o título padrão é "Vistoria semanal". |

## Onde ler mais

| Assunto | Página |
| --- | --- |
| Níveis, limites, foco de calor, sensor mudo, aeração e expurgo | [Regras de aviso](17-regras-de-aviso.md) |
| Silo, cabo, ponto, nível e estado | [Silo](03-silo.md) |
| Etapas de um aviso | [Alertas](04-alertas.md) |
| Lote, movimento e quebra | [Estoque](05-estoque.md) |
| Carga, contrato, motorista e ticket | [Expedição](06-expedicao.md) |
| Link e etapas do motorista | [Área do motorista](07-area-do-motorista.md) |
| Agenda, vistoria, expurgo e carência | [Calendário](08-calendario.md) |
| Central, módulo, sinal, bateria e calibração | [Equipamentos](10-equipamentos.md) |
| Contatos, limites, equipe e papéis | [Configurações](11-configuracoes.md) |
| Admin e ver como cliente | [Central de admin](13-central-de-admin.md) |
| RLS, `farm_state` e tempo real | [Banco de dados](15-banco-de-dados.md) |
| Funções do servidor e a central | [Servidor e central](16-servidor-e-central.md) |
| Stores, modo exemplo e ao vivo, PWA | [Código e comandos](18-codigo-e-comandos.md) |

[Voltar ao índice](Home.md)
