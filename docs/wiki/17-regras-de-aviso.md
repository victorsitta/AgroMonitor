# Regras de aviso

Como o sistema decide a situação de cada silo, quando abre um aviso e o que manda fazer.

> **Aviso importante: estas regras são uma PROPOSTA.**
> Os limites de temperatura, de umidade e de CO₂, a regra de subida rápida, a de foco de calor e a de aeração ainda serão validados por um agrônomo. Os números desta página são os que estão no código hoje. Não use estes valores como orientação técnica antes da validação.

> **"Sem alerta" não quer dizer "seguro".**
> Os cabos medem só onde há sensor. Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina.

## Onde ficam as regras

| Assunto | Arquivo |
| --- | --- |
| Regras de um ponto e do silo, textos de "o que fazer" | `src/lib/siloRules.ts` |
| Avisos com etapa (aberto, visto, em tratamento, resolvido) | `src/lib/alerts.ts` |
| Avisos antigos já resolvidos | `src/lib/pastAlerts.ts` |
| Estado, nível, aeração e etapa dos avisos de cada silo | `src/lib/siloStore.ts` |
| Limites por grão e de CO₂ salvos pela fazenda | `src/lib/settingsStore.ts` |
| Umidade segura de cada grão | `src/data/grains.ts` |
| De onde vem cada leitura (exemplo ou banco) | `src/data/siloData.ts` |
| Situação de um ponto em umidade e CO₂, linhas de limite dos gráficos | `src/components/silo/measures.ts` |
| Decisão de aerar | `src/components/silo/AerationPanel.tsx` |
| Previsão do tempo usada na aeração | `src/lib/weather.ts` |
| Expurgo no calendário e trava da expedição | `src/lib/calendarStore.ts`, `src/lib/logisticsStore.ts` |
| Versão do servidor, que manda e-mail | `supabase/functions/notify/index.ts` |
| Testes das regras | `src/lib/siloRules.test.ts`, `src/lib/alerts.test.ts` |

## As palavras da situação

Cada ponto do cabo recebe um nível. O silo recebe uma situação.

| Nível do ponto | Selo |
| --- | --- |
| `normal` | **Normal** |
| `atencao` | **Atenção** |
| `critico` | **Crítico** |

| Situação do silo | Selo | Quando |
| --- | --- | --- |
| Crítico | **Crítico** | O pior ponto do silo está em crítico. |
| Atenção | **Atenção** | O pior ponto do silo está em atenção. |
| Sem medição | **Sem medição** | Nenhum ponto tem aviso, mas também nenhum sensor dentro do grão tem leitura válida. |
| Normal | **Normal** | Nenhum ponto tem aviso e pelo menos um sensor dentro do grão está medindo. |
| Vazio | **Vazio** | O estado do silo é **Vazio**. Os avisos do grão ficam desligados. |

As telas ordenam os silos do mais urgente para o menos: crítico, atenção, sem medição, normal, vazio.

## Limites de temperatura por grão

Os limites padrão são os mesmos para todos os grãos. A fazenda pode mudar cada grão em [Configurações](11-configuracoes.md), na aba **Limites por grão**, no painel **Temperatura que gera aviso**. São uma proposta, a validar com agrônomo.

| Grão | Atenção acima de | Crítico acima de | Umidade segura do grão |
| --- | --- | --- | --- |
| Soja | 25 °C | 35 °C | 14 % |
| Milho | 25 °C | 35 °C | 14 % |
| Trigo | 25 °C | 35 °C | 13 % |
| Feijão | 25 °C | 35 °C | 14 % |
| Arroz | 25 °C | 35 °C | 13 % |
| Café | 25 °C | 35 °C | 12 % |

Regras do ajuste na tela:

| Campo | Regra |
| --- | --- |
| **Atenção acima de** | De 0 a 80 °C, de 0,5 em 0,5. |
| **Crítico acima de** | De 0 a 80 °C, de 0,5 em 0,5. |
| Os dois juntos | Atenção precisa ser menor que crítico. Se não for, aparece **Atenção tem de ser menor que Crítico**. Campo vazio mostra **Preencha os dois valores**. |
| **Voltar ao padrão** | Fica no menu de 3 pontinhos do grão e devolve 25 e 35 °C. |

Na tela a comparação é "maior que". Um ponto com exatamente 25,0 °C ainda é normal. Com 25,1 °C já é atenção.

Um grão que não está na lista usa 25 e 35 °C, e 14 % de umidade segura.

## Os outros números das regras

Estes valores valem para todos os grãos e não mudam pela tela.

| Número | Valor | Para que serve |
| --- | --- | --- |
| Subida que pede atenção | mais de 2 °C em 24 horas ou em 7 dias | Regra "grão esquentando". |
| Subida que caracteriza foco | 5 °C ou mais em 7 dias | Regra "foco de calor". |
| Diferença para os vizinhos | 5 °C ou mais acima da mediana dos vizinhos | Regra "foco de calor", junto com subida de 1 °C ou mais em 24 horas. |
| Faixa possível de um sensor | de -10 °C a 80 °C | Fora disso é leitura estranha. O valor exato de 85 °C também é tratado como leitura estranha. |
| Tempo sem leitura | mais de 180 minutos | O sensor passa a ser "mudo". São 3 ciclos de 1 hora. |
| Nunca mandou leitura | mais de 10 anos sem leitura | É o jeito de o código marcar um ponto que nunca enviou nada. |

## Como um ponto é avaliado

A função é `evaluatePoint`, em `src/lib/siloRules.ts`. Ela recebe a leitura de agora, a de 24 horas atrás, a de 7 dias atrás, há quantos minutos chegou a última leitura, a altura do ponto e as leituras dos vizinhos.

Os vizinhos de um ponto são o ponto logo acima e o logo abaixo no mesmo cabo, e o ponto na mesma altura nos dois cabos ao lado. Só entram vizinhos que estão dentro do grão e que mandaram leitura nos últimos 180 minutos.

As regras são testadas nesta ordem. A primeira que bater decide.

| Ordem | Condição | Resultado | Nome na tela |
| --- | --- | --- | --- |
| 1 | O silo está **Vazio**, ou o ponto está acima do nível do grão. | Normal, tipo "acima do grão". Não gera aviso. | **acima do grão** |
| 2 | Leitura acima de 80 °C (ou exatamente 85 °C). | Crítico, tipo "defeito". Temperatura alta nunca é descartada em silêncio. | **Leitura estranha em um ponto** |
| 3 | Leitura abaixo de -10 °C. | Atenção, tipo "defeito". Em silo **Em manutenção** fica normal. | **Leitura estranha em um ponto** |
| 4 | Última leitura há mais de 180 minutos. | Atenção, tipo "mudo". Em silo **Em manutenção** fica normal. | **Um sensor parou de enviar** |
| 5 | Subiu 5 °C ou mais em 7 dias. Ou está 5 °C ou mais acima da mediana dos vizinhos e subiu 1 °C ou mais em 24 horas. | Crítico, causa "foco". | **Foco de calor** |
| 6 | Temperatura acima do limite de crítico do grão. | Crítico, causa "temperatura". | **Temperatura alta** |
| 7 | Temperatura acima do limite de atenção do grão. | Atenção, causa "temperatura". | **Temperatura alta** |
| 8 | Subiu mais de 2 °C em 24 horas ou em 7 dias. | Atenção, causa "subindo". | **Grão esquentando** |
| 9 | Nada disso. | Normal. | |

Detalhes que mudam o resultado:

- As regras 5 e 8, que olham a subida, não valem enquanto o silo está no estado **Enchendo ou esvaziando**. Com o grão em movimento, a subida rápida não diz nada.
- Um ponto mudo não entra na conta da temperatura. Enquanto ele não volta, aquele lugar do silo fica sem aviso de temperatura.
- O foco de calor é crítico mesmo com a temperatura abaixo do limite. Na fazenda de exemplo, o Silo D (café) está com 32,1 °C, abaixo dos 35 °C, mas subiu mais de 5 °C em 7 dias. Por isso é crítico.

## Como o silo é avaliado

A função é `evaluateSilo`. Ela avalia todos os pontos e monta o resumo:

| Dado | Como é calculado |
| --- | --- |
| Pior ponto | Entre os pontos que não estão normais: primeiro os críticos, depois os que são foco, depois o de maior temperatura. |
| Nível do silo | O nível do pior ponto. Sem pior ponto, normal. |
| Está medindo? | Sim, se pelo menos um ponto dentro do grão tem leitura válida. |
| Ponto mais quente | O de maior temperatura entre os pontos com leitura válida dentro do grão. |
| Sensores mudos | A lista dos pontos sem leitura há mais de 180 minutos. |
| Média do grão | A média das temperaturas dos pontos com leitura válida dentro do grão. É o número usado na regra da aeração. |

### Ordem de prioridade

Quando um silo tem mais de um problema, o que aparece como motivo é o do pior ponto:

1. Crítico vem antes de atenção.
2. Entre dois do mesmo nível, o foco de calor vem antes.
3. Depois, o ponto mais quente.

Entre silos, a frase que abre o [Início](02-inicio.md) fala primeiro do que é crítico:

| Situação da fazenda | Frase |
| --- | --- |
| Um silo crítico | **O Silo D precisa de você agora.** |
| Mais de um crítico | **Silo C e Silo D precisam de você agora.** |
| Nenhum crítico, um em atenção ou sem medição | **O Silo C pede atenção.** |
| Nenhum crítico, mais de um em atenção ou sem medição | **Silo A e Silo C pedem atenção.** |
| Nada disso | **Nenhum aviso nos cabos.** |

## Cada aviso e o que fazer

Um aviso é um problema, e não um sensor. Cada silo gera no máximo dois avisos ao mesmo tempo:

- o aviso principal, que é o do pior ponto,
- e um aviso separado de sensor mudo, quando existe um sensor mudo e o aviso principal é de outra coisa.

Silo **Vazio** e silo **Normal** não geram aviso.

Os textos abaixo são os de `describe`, em `src/lib/siloRules.ts`.

### Foco de calor

| Item | Texto |
| --- | --- |
| Título | **Foco de calor** |
| Nível | Crítico |
| Detalhe | Temperatura, cabo, altura e a subida em 7 dias, neste formato: "32,1 °C no cabo Centro, a 3 m, +(subida) °C em 7 dias." |
| O que fazer | 1. **Avise o responsável técnico agora** 2. **Ligue a aeração se o ar de fora estiver mais frio que o grão** 3. **Não entre no silo** |

### Temperatura alta

| Item | Texto |
| --- | --- |
| Título | **Temperatura alta** |
| Nível | Atenção (acima do limite de atenção) ou crítico (acima do limite de crítico) |
| Detalhe | Temperatura, cabo e altura. A subida em 7 dias só aparece se for de 0,5 °C ou mais, para cima ou para baixo. |
| O que fazer, em atenção | 1. **Acompanhe este ponto nas próximas 24 h** 2. **Ligue a aeração se o ar de fora estiver mais frio que o grão** |
| O que fazer, em crítico | 1. **Avise o responsável técnico agora** 2. **Ligue a aeração se o ar de fora estiver mais frio que o grão** 3. **Não entre no silo** |

### Grão esquentando

| Item | Texto |
| --- | --- |
| Título | **Grão esquentando** |
| Nível | Atenção |
| Quando | Subiu mais de 2 °C em 24 horas ou em 7 dias, ainda abaixo do limite de atenção. |
| O que fazer | 1. **Acompanhe este ponto nas próximas 24 h** 2. **Ligue a aeração se o ar de fora estiver mais frio que o grão** |

### Qualquer aviso de temperatura com o silo em expurgo

Quando o estado do silo é **Em expurgo**, os passos dos três avisos acima são trocados por estes, em qualquer nível:

1. **Avise o responsável pelo expurgo agora**
2. **Não ligue a aeração até ele liberar**
3. **Não entre no silo**

O motivo está no código: aerar durante o expurgo espalha o gás e estraga o tratamento. Há um teste que garante que os passos nunca mandam ligar a aeração durante o expurgo.

### Um sensor parou de enviar

| Item | Texto |
| --- | --- |
| Título | **Um sensor parou de enviar**, ou **N sensores pararam de enviar** quando são vários |
| Nível | Atenção |
| Detalhe | "Sem leitura no cabo Oeste, a 3 m, há 26 h", com ", e em outros pontos" quando são vários. |
| O que fazer, se os outros sensores enviam | 1. **Chame o suporte: os outros sensores estão enviando** 2. **Enquanto isso, este ponto não gera aviso de temperatura** |
| O que fazer, se nenhum sensor envia | 1. **Veja se a central está ligada** 2. **Enquanto isso, este ponto não gera aviso de temperatura** |

Se os outros pontos chegam, a central está funcionando. Por isso o conselho muda.

### Sensor ainda sem leitura e silo ainda sem leitura

Vale para um ponto que nunca mandou nenhuma leitura.

| Caso | Título | Detalhe | O que fazer |
| --- | --- | --- | --- |
| Outros sensores do silo já enviam | **Sensor ainda sem leitura** | "O cabo Centro, a 5 m, ainda não mandou nenhuma leitura", com ", e outros pontos também" quando são vários. | **Chame o suporte: os outros sensores estão enviando** |
| Nenhum sensor do silo enviou ainda | **Silo ainda sem leitura** | **A central ainda não mandou nenhuma leitura deste silo.** | 1. **Veja se a central está ligada** 2. **Confira a chave do silo em Configurações, na aba Conexão** |

### Leitura estranha em um ponto

| Item | Texto |
| --- | --- |
| Título | **Leitura estranha em um ponto** |
| Nível | Crítico se a leitura passou de 80 °C. Atenção se ficou abaixo de -10 °C. |
| Detalhe | "O cabo Centro, a 5 m marcou 85,0 °C." |
| O que fazer | 1. **Confira o grão nesse ponto por outro meio** 2. **Chame o suporte** |

### Sem medição do grão

| Item | Texto |
| --- | --- |
| Título | **Sem medição do grão** |
| Nível | Atenção |
| Quando | O silo não está vazio, nenhum ponto tem aviso e nenhum sensor dentro do grão tem leitura válida. O caso comum é o nível informado estar abaixo do primeiro sensor. |
| Detalhe | **Nenhum sensor está dentro do grão neste nível, então o sistema não consegue avisar.** |
| O que fazer | 1. **Confira o nível informado** 2. **Vistorie o grão por fora, sem entrar no silo** |

### Quando não há aviso

| Caso | Título | Detalhe |
| --- | --- | --- |
| Silo vazio | **Silo vazio** | **Os avisos do grão estão desligados.** |
| Silo medindo e sem aviso | **Nenhum aviso nos cabos** | **Um foco longe dos cabos pode não aparecer. Continue com as vistorias de rotina.** |

## Por que "sem alerta" não quer dizer "seguro"

O código foi escrito para nunca dizer "está tudo bem" sem ter como saber:

- O título de um silo sem aviso é **Nenhum aviso nos cabos**, e não "seguro". O detalhe lembra que um foco longe dos cabos pode não aparecer.
- Um silo sem sensor dentro do grão não vira **Normal**. Vira **Sem medição** e abre um aviso de atenção.
- Um ponto acima do grão mede o ar, e não o grão. Ele fica fora dos avisos, mesmo quente.
- Um sensor mudo ou com leitura estranha deixa aquele lugar do silo sem aviso de temperatura. O próprio aviso diz isso.
- Durante **Enchendo ou esvaziando**, as regras de subida ficam desligadas.
- Em silo **Em manutenção**, sensor mudo e leitura estranha (abaixo de -10 °C) não geram aviso.
- Umidade e CO₂ ainda não entram na situação do silo (veja abaixo).
- Tudo depende do nível informado. Se o nível estiver errado, pontos dentro do grão podem ficar de fora, ou pontos no ar podem entrar na conta.

## O que é "sem leitura" e "desde a instalação"

| Texto na tela | O que quer dizer |
| --- | --- |
| **sem sinal** | O ponto está mudo: a última leitura chegou há mais de 180 minutos. No mapa do silo aparece como **?**. |
| **há 26 h**, **há 3 dias** | Há quanto tempo chegou a última leitura do ponto. Até 59 minutos mostra minutos, até 48 horas mostra horas, depois mostra dias. |
| **desde a instalação** | O ponto nunca mandou leitura. O código reconhece isso quando o tempo sem leitura passa de 10 anos. |
| **Sem medição** | Selo do silo que não tem nenhum sensor válido dentro do grão. |
| **Sem leitura** | Nome do filtro do Início que junta os silos vazios e os sem medição, para o filtro nunca esconder um silo sem dizer. |
| **sem leitura** (na linha do silo) | No lugar da temperatura, quando o silo não tem ponto mais quente para mostrar. Em silo vazio aparece **sem grão**. |
| **acima do grão**, **–** | O ponto está acima do nível informado. Mede o ar e não gera aviso. |

Com o banco ligado, um ponto sem leitura é um ponto sem leitura. A tela nunca completa com número de exemplo. No modo exemplo, as leituras são geradas pelo código em `src/data/siloData.ts`, com a última leitura sempre há 12 minutos.

## Umidade do grão e CO₂

Estas duas medidas aparecem no mapa do silo, no painel do ponto e nos gráficos. **Por enquanto são só exibição: não mudam a situação do silo e não abrem aviso.** Os valores são uma proposta, a validar com agrônomo.

### Umidade do grão

| Regra | Valor |
| --- | --- |
| Faixa em que a leitura faz sentido | de 5 % a 30 % |
| Fora da faixa | **leitura estranha**. O ponto fica sem cor no mapa e não é classificado. |
| Normal | Até a umidade segura do grão (tabela dos limites, acima). |
| Atenção | Acima da umidade segura do grão. |
| Crítico | Mais de 2 pontos percentuais acima da umidade segura. |

Frases que acompanham o valor:

| Nível | Frase |
| --- | --- |
| Normal | "Dentro do seguro para soja (até 14 %)." |
| Atenção | "Acima dos 14 % seguros para soja: acompanhe e aere com ar seco." |
| Crítico | "Mais de 16 %: grão molhado, risco de mofo. Confira por amostra." |

Na fazenda de exemplo, o Silo B tem um sensor de umidade marcando 0 %, no cabo Leste a 5 m. Ele aparece como leitura estranha em [Equipamentos](10-equipamentos.md) e não muda a situação do silo.

### CO₂ no grão

| Regra | Valor padrão |
| --- | --- |
| Atenção | 1.500 ppm ou mais |
| Crítico | 3.000 ppm ou mais |

Os dois limites valem para todos os grãos e podem ser mudados em Configurações, na aba **Limites por grão**, no painel **CO₂ no grão que gera aviso**: de 400 a 20.000 ppm, de 100 em 100, com atenção menor que crítico. A tela lembra que o ar livre fica perto de 420 ppm.

| Nível | Frase |
| --- | --- |
| Normal | "Abaixo de 1.500 ppm: grão quieto." |
| Atenção | "Acima de 1.500 ppm: o grão está respirando mais. Confira o ponto nas próximas 24 h." |
| Crítico | "Acima de 3.000 ppm: deterioração em andamento. Avise o responsável técnico." |

## O estado do silo muda as regras

O estado é escolhido em **Atualizar estado e nível**, no menu de 3 pontinhos do silo. A própria janela avisa: **O estado e o nível mudam o que gera aviso.**

| Estado | Efeito nas regras |
| --- | --- |
| **Armazenando** | Todas as regras valem. |
| **Enchendo ou esvaziando** | As regras de subida (foco de calor e grão esquentando) ficam desligadas. Os limites de temperatura continuam valendo. |
| **Vazio** | Nenhum aviso do grão. A aeração responde **Silo vazio**. |
| **Em expurgo** | Os passos de qualquer aviso de temperatura mandam não aerar e não entrar. A aeração fica bloqueada. |
| **Em manutenção** | Sensor mudo e leitura estranha abaixo de -10 °C não geram aviso. As regras de temperatura continuam valendo. |

O nível do grão decide quais pontos contam: só os que estão na altura do grão ou abaixo dela.

## Quando aerar

A regra está em `aerationVerdict`, em `src/components/silo/AerationPanel.tsx`. É uma proposta, e a própria tela diz: **Regra de exemplo: ar 3 °C mais frio que o grão e umidade até 75 %. A validar com um agrônomo.**

| Número | Valor |
| --- | --- |
| O ar de fora precisa estar mais frio que o grão em | 3 °C ou mais |
| Umidade do ar de fora | até 75 % |
| Temperatura do grão usada na conta | A média dos pontos válidos dentro do grão |

A resposta sai nesta ordem. A primeira que bater decide.

| Ordem | Condição | Título | Explicação que aparece |
| --- | --- | --- | --- |
| 1 | Silo **Em expurgo** | **Não ligue a aeração** | **O silo está em expurgo: o ar espalha o gás e estraga o tratamento.** |
| 2 | Silo **Vazio** | **Silo vazio** | **Não há grão para resfriar.** |
| 3 | Sem média do grão | **Sem medição do grão** | **Nenhum sensor dentro do grão: confira o nível informado.** |
| 4 | Ar 3 °C ou mais frio e umidade até 75 % | **Bom momento para aerar**. Se já está marcada como ligada: **Bom momento: continue aerando** | Diz quantos graus o ar está mais frio e os números do grão e do ar. |
| 5 | Ar não está frio o bastante | **Espere o ar esfriar**. Se já está ligada: **Ar quente: considere desligar** | Diz que o ar precisa estar 3 °C mais frio e quanto está. |
| 6 | Ar frio, mas úmido | **Espere o ar secar**. Se já está ligada: **Ar úmido: considere desligar** | "Umidade acima de 75 % molha o grão", com os números. |

De onde vem o ar de fora:

- Se a fazenda tem o lugar definido em Configurações, vem da previsão do tempo (Open-Meteo), hora a hora. A previsão fica 1 hora guardada no navegador.
- Sem lugar definido ou sem rede, a tela usa o ar de exemplo e avisa na legenda.

A tela também olha as próximas 24 horas com a mesma regra e marca as horas boas. Quando a resposta é esperar, ela mostra **Provável janela** com o horário, ou **Nenhuma janela boa nas próximas 24 h** com o motivo.

O sistema não liga nem desliga o ventilador. Os botões **Marcar ligada** e **Marcar desligada** só registram o que foi feito. Cada marcação entra no diário do silo e na lista **Registro da aeração**.

## A regra do expurgo

**Nunca se aera durante o expurgo.** O código garante isso em vários lugares:

| Onde | O que acontece |
| --- | --- |
| Passos dos avisos | Trocados por **Avise o responsável pelo expurgo agora**, **Não ligue a aeração até ele liberar** e **Não entre no silo**. |
| Aba de aeração do silo | Mostra **Não ligue a aeração** e esconde o botão de marcar ligada. |
| Menu de 3 pontinhos do silo | O item vira **Aeração bloqueada no expurgo** e fica desligado. |
| Janela **Atualizar estado e nível** | A chave vira **Aeração bloqueada no expurgo** e fica desligada. |
| Ao salvar o estado **Em expurgo** | Se a aeração estava marcada como ligada, o sistema marca como desligada (`updateSilo`). |
| Início, Alertas e tela do silo | Aparece o aviso **Em expurgo: NÃO ENTRAR no silo.** ou **Expurgo em andamento: NÃO ENTRAR no silo.** |

### Carência

A carência é o tempo depois do expurgo em que não se expede nem se entra no silo. Ela é marcada no [Calendário](08-calendario.md), num evento do tipo **Expurgo**.

| Regra | Como funciona |
| --- | --- |
| Campo **Fim da carência** | Obrigatório em evento de expurgo. A tela sugere 5 dias depois do dia do expurgo. |
| Validação | O fim não pode ser antes do dia do expurgo. Senão aparece **A carência termina depois do expurgo.** |
| Aviso na janela | **Até (data) não se expede nem se entra no silo.** |
| Silo travado | Do dia do expurgo até o fim da carência, enquanto o evento não for marcado como feito (`blockingEvent`). |
| Expedição | Não dá para salvar uma carga daquele silo num dia travado. Aparece **Silo em carência de expurgo até (data): não expedir**. Uma carga já marcada para um dia travado ganha o alerta "(silo) em carência de expurgo até (data): não expedir". |
| Calendário | Os dias de carência aparecem com **Carência: não expedir**. Um expurgo nunca aparece como "atrasado". |

O evento de expurgo do calendário e o estado **Em expurgo** do silo são dois registros separados. Pelo código, marcar o evento não muda o estado do silo sozinho, e mudar o estado não cria o evento. O evento trava a expedição. O estado bloqueia a aeração e muda os passos dos avisos.

## O ciclo de vida de um aviso

Cada aviso tem uma chave: `silo/ponto` (por exemplo `silo-d/silo-d-c2-p2`) ou `silo/geral` quando não há um ponto. A etapa fica guardada junto do silo, no store `silos`.

| Etapa | Nome na tela | Como chega aqui | O que fica registrado no diário |
| --- | --- | --- | --- |
| Aberto | Grupo **Abertos** | As regras encontram o problema e ninguém mexeu ainda. | Nada. |
| Visto | Selo **Visto**, ainda no grupo **Abertos** | Alguém escolhe **Marcar aviso como visto** no menu de 3 pontinhos. | "Viu o aviso" |
| Em tratamento | Grupo **Em tratamento**, selo **Você está cuidando** | Alguém aperta **Vou cuidar**. | "Assumiu o aviso" |
| Resolvido | Grupo **Resolvidos**, selo **Resolvido** | Alguém aperta **Resolvido** e confirma na janela **Marcar como resolvido**. | "Aviso resolvido", com o que foi feito |
| Reaberto | Volta ao grupo **Abertos** | Alguém escolhe **Reabrir aviso** no menu de 3 pontinhos. | "Aviso reaberto" |

Como cada passo funciona:

- **Vou cuidar** aparece nos avisos abertos e vistos. Depois dele o botão principal vira **Resolvido**.
- A janela **Marcar como resolvido** tem um campo só, **O que foi feito**, que é opcional. O texto vai para o diário do silo e para o relatório.
- Ao resolver, o sistema guarda uma cópia do aviso na lista de avisos antigos (`past-alerts`, no máximo 200). Assim o histórico não some quando o sensor volta ao normal.
- A mensagem de confirmação traz **Desfazer**, que devolve o aviso à etapa anterior e apaga a cópia.
- Resolver não desliga o sensor. Se o problema continua, o aviso fica como resolvido e a tela mostra **O sensor ainda marca o problema.** Nesse caso aparece **Reabrir aviso** no menu. Pelo código, a reabertura é feita por uma pessoa: não há reabertura automática.
- Quando o problema some das leituras, o aviso aberto simplesmente deixa de existir. Só os resolvidos ficam no histórico.

Ordem da lista de [Alertas](04-alertas.md): abertos, vistos, em tratamento, resolvidos. Dentro de cada etapa, críticos primeiro e depois os mais novos.

A hora em que o aviso abriu é uma estimativa. Para sensor mudo, é a hora da última leitura. Para ponto que nunca enviou, é agora. Para os outros, a tela assume 5 dias atrás. O sistema ainda não grava a hora exata em que a regra disparou.

## O que a tela calcula e o que o servidor manda

Há duas versões das regras. A da tela é a completa. A do servidor é mais simples e serve para avisar quem não está com a plataforma aberta.

| Assunto | Na tela (`src/lib/siloRules.ts`) | No servidor (`supabase/functions/notify/index.ts`) |
| --- | --- | --- |
| Quando roda | Ao abrir a tela e sempre que chega leitura ou alguém muda estado, nível ou limite. | De hora em hora, no minuto 5, chamado pelo agendador do banco (`pg_cron`). Só com o banco ligado. |
| O que olha | Cada ponto, com a leitura de agora, de 24 horas e de 7 dias, e os vizinhos. | Só a última leitura de cada ponto. Pega o ponto mais quente entre as leituras dos últimos 180 minutos. |
| Limites | Os do grão em Configurações, ou 25 e 35 °C. | Os mesmos. |
| Comparação | "Maior que" o limite. | "Maior ou igual" ao limite. Com exatamente 25,0 °C o servidor já avisa e a tela ainda não. |
| Foco de calor e subida rápida | Sim. | Não. A função avisa só pelo limite. |
| Pontos acima do grão | Ficam de fora. | Entram na conta: o servidor não olha o nível informado. |
| Leitura impossível | Separada como leitura estranha. | Não é separada. |
| Sensor mudo | Um aviso por problema, mesmo com os outros enviando. | Só avisa quando o silo inteiro ficou sem leitura recente: **Sensores pararam de enviar**. |
| Silo que nunca enviou | **Silo ainda sem leitura**, em atenção. | Não avisa. No resumo aparece como sem medição. |
| Silo vazio | Sem aviso. | Sem aviso. |
| Estados de movimentação e manutenção | Mudam as regras. | Não mudam nada. |
| Expurgo | Passos trocados. | Passos trocados, iguais aos da tela. |
| Avisos por silo | Até dois, com chave por ponto. | Um só, com a chave `silo/geral`. |
| Nome do aviso em atenção | **Temperatura alta** ou **Grão esquentando**, conforme a causa. | Sempre **Grão esquentando**. O crítico se chama **Temperatura alta**. |
| Umidade e CO₂ | Só exibição. | Não usa. |

### Quando o servidor manda um aviso

- Um aviso é novo quando o silo está com problema e ainda não foi avisado **naquele nível**. Se passar de atenção para crítico, o servidor avisa de novo.
- O que já foi avisado fica na tabela `alert_notices`. Quando o silo volta ao normal, a linha é apagada. Se o problema voltar, o servidor avisa outra vez.
- O servidor só deixa de avisar por causa de uma etapa quando o aviso `silo/geral` está como resolvido. Os avisos da tela costumam ter chave por ponto, então resolver um aviso na tela nem sempre silencia o e-mail.
- E-mail: sai o modelo "Aviso de silo" se **Avisos novos de silo** estiver ligado em Configurações, na aba **E-mails**, e houver quem receba. Recebe a lista de destinatários dessa aba. Se a lista estiver vazia, recebem os e-mails da equipe ativa.
- Sem a chave do serviço de e-mail no servidor, o e-mail não sai: fica registrado como **Simulado**, para a tela mostrar o que sairia.
- WhatsApp, SMS e ligação só saem se as chaves desses serviços existirem no servidor. Sem elas, vai só o e-mail.
- Para telefone, aviso de atenção fora do horário de 6 h às 20 h (Brasília) vai só para o contato que aceita aviso a qualquer hora. Crítico vai para todos, a qualquer hora. Ligação só acontece em crítico.
- Resumo diário: uma vez por dia, na hora escolhida (6, 7, 8, 18, 19 ou 20 h), com a situação de cada silo, as cargas do dia e o que fazer.

### No modo exemplo

Sem banco, quem faz esse papel é o navegador (`src/lib/emailNotify.ts`), com as regras completas da tela:

- Cada aviso **aberto** que não existia na última checagem vira um e-mail de exemplo. Ele não sai de verdade: fica registrado como **Simulado** na lista de e-mails e no diário.
- Na primeira vez, o navegador só anota os avisos que já estavam abertos, para não disparar tudo de uma vez.
- O resumo diário sai quando passa da hora configurada, uma vez por dia. O navegador confere o relógio de 5 em 5 minutos.

### Aviso no próprio aparelho

Com **Avisar neste aparelho** ligado no sininho, um aviso aberto novo vira uma notificação do navegador (`src/lib/notify.ts`). Funciona com a plataforma aberta, nos dois modos. Tocar na notificação abre o aviso em Alertas.

## Exemplo com a Fazenda Santa Luzia

| Silo | Grão | O que as regras encontram | Situação |
| --- | --- | --- | --- |
| Silo A | Feijão | Ponto mais quente a 24,5 °C, estável. | Normal |
| Silo B | Trigo | Ponto mais quente a 22,8 °C. Um sensor de umidade com leitura estranha, que não muda a situação. | Normal |
| Silo C | Milho | 26,3 °C, acima dos 25 °C: **Temperatura alta**. Mais um sensor sem sinal há 26 horas: **Um sensor parou de enviar**, que no exemplo já está em tratamento. | Atenção, com dois avisos |
| Silo D | Café | 32,1 °C no cabo Centro, a 3 m, com subida de mais de 5 °C em 7 dias: **Foco de calor**. | Crítico |
| Silo E | Soja | Ponto mais quente a 23,1 °C. | Normal |
| Silo F | Arroz | Ponto mais quente a 25,0 °C. Não passa do limite, porque a regra é "maior que". | Normal |

## Por dentro

- `evaluateNow` (em `src/lib/siloStore.ts`) junta tudo: pega o silo, o nível e o estado salvos, lê cada ponto agora, 24 horas atrás e 7 dias atrás, e chama `evaluateSilo`.
- `buildItems` avalia todos os silos e ordena do mais urgente para o menos. As telas usam `useSiloItems`.
- `actionsFor` transforma a avaliação em avisos. `buildAlerts` (em `src/lib/alerts.ts`) junta a etapa de cada aviso e os avisos antigos.
- Os limites salvos ficam no store `settings` (`limits` por grão e `gasLimits`). A etapa dos avisos fica no store `silos` (`care`). Os avisos antigos ficam no store `past-alerts`.
- Com o banco ligado, esses três stores são documentos da tabela `farm_state`. Veja [Banco de dados](15-banco-de-dados.md) e [Servidor e central](16-servidor-e-central.md).

[Voltar ao índice](Home.md)
