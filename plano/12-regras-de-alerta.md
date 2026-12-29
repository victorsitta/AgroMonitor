# Regras de alerta e aeração

Pesquisa de 28/12/2026. **[lido]** = li o texto · **[busca]** = só o resumo · **PROPOSTA** = valor nosso, sem fonte.

> Nenhum valor daqui vai para um cliente sem um agrônomo ou engenheiro agrícola validar. Muitas referências são dos EUA, de clima mais frio.

## Valores de partida por grão

Umidade em base úmida. "Longo" = mais de 6 meses.

| Grão | O que as fontes dizem | PROPOSTA curto / longo |
|---|---|---|
| Soja | abaixo de 13% [1]; 14 curto, 11–12 longo [3] | 13 / 12 |
| Milho | 15,5 curto, 13–14 longo [3] | 13 / 13 |
| Trigo | até 13% [4] | 13 / 13 |
| Arroz em casca | no máximo 13–14% [5] | 13 / 12,5 |
| Feijão | 11–13% [6] | 13 / 12 |
| Café beneficiado | acima de 12% favorece fungos [7] | 12 / 11 |

**Temperatura:** até 18 °C em armazenagem longa com até 14% de umidade [2]. Limite por grão: sem fonte. PROPOSTA: meta 18 °C, **Atenção** acima de 25 °C, **Crítico** acima de 35 °C.

Café e feijão entram como perfil **a validar**: café fica quase todo em sacaria [7], e não há dado de quanto feijão fica em silo com cabos.

## O que gera alerta

| Alerta | Regra de partida | Nível | Quando |
|---|---|---|---|
| Temperatura alta | Passa do limite do grão | Atenção / Crítico | P |
| Esquentando | Ponto sobe mais de 2 °C em um dia, frente à véspera e às outras regiões [2]; ou 2 °C em 7 dias (PROPOSTA). Confirmado em 2 leituras | Atenção | P |
| Foco de calor | +5 °C em 7 dias, ou ponto 5 °C acima dos vizinhos e subindo (PROPOSTA) | Crítico | P |
| CO₂ | 600–1.100 ppm indica começo de deterioração; acima de 1.100, fungo ou inseto [1]. PROPOSTA de disparo: acima de 600 ppm e 200 ppm acima da média de 7 dias do próprio silo | Atenção; Crítico só depois de calibrar | V (no piloto só mostra) |
| Ponto com defeito | Fora da faixa, −127, exatamente 85,0 °C, salto brusco, valor parado | Atenção (equipe) | P |
| Sensor mudo | Sem leitura por 3 ciclos (PROPOSTA) | Atenção | P |
| Central sem contato | Sem sinal de vida por 15 min (PROPOSTA) | Crítico | P |
| Grão úmido na entrada | Umidade anotada acima do valor do grão | Atenção | V |
| Condensação | Ar de fora perto do ponto de orvalho do topo do silo (PROPOSTA) | Atenção | V |

- **Temperatura alta nunca é descartada em silêncio:** se parece defeito, avisa para conferir.
- **Ignorar pontos acima do nível do grão** [2]. Por isso o nível é cadastrado já no piloto.
- Ignorar o CO₂ durante a aeração (marcada pelo botão) e 1 h depois (PROPOSTA).
- O grão isola o calor: um foco longe do cabo pode não aparecer [2]. **Escrever isso no contrato e na tela.**

## Parâmetros para programar (todos PROPOSTA)

| Termo | Definição |
|---|---|
| Fora da faixa | Temperatura abaixo de −10 °C ou acima de 80 °C. Acima, avisa também como temperatura alta, para conferir |
| Salto brusco | Mais de 10 °C entre duas leituras seguidas, com até 1 h entre elas |
| Valor parado | Mesmo valor por 7 dias enquanto os vizinhos variam mais de 1 °C (grão estável repete valor, e isso é normal) |
| Vizinhos | Pontos logo acima e abaixo no cabo, e na mesma altura nos cabos ao lado |
| Foco subindo | 5 °C acima da mediana dos vizinhos e pelo menos 1 °C a mais que há 24 h |
| Horário de Atenção | Das 7h às 19h, todos os dias; fora disso, sai às 7h |
| Prazo dos estados | Enchendo ou esvaziando: 72 h. Manutenção: 48 h. Expurgo: até a data de liberação informada |
| Confirmar "Vi" | Botão no WhatsApp, link para o alerta ou tecla 1 na ligação |
| Nível do grão | Altura em metros desde a base, por cabo (um valor só preenche todos). Ponto acima dela é ignorado |

## Estado do silo

| Estado | O que alerta | O que fica calado |
|---|---|---|
| Vazio | Central sem contato | Tudo do grão |
| Enchendo ou esvaziando | Temperatura alta, central | Subida rápida, sensor acima do nível |
| Armazenando | Tudo | Nada |
| Em expurgo | Temperatura, central; mostra **NÃO ENTRAR** | CO₂ |
| Em manutenção | Central | Sensores em serviço |

**Em expurgo, a tela nunca manda ligar a aeração.** Se nenhum sensor está dentro do grão, a situação é "Sem medição", não "Normal".

"Enchendo", "expurgo" e "manutenção" têm prazo. Passou o prazo, o sistema pergunta se acabou.

## Quem é avisado (piloto)

1. Cada silo tem 2 ou 3 contatos, em ordem.
2. **Atenção:** WhatsApp e notificação, em horário comercial.
3. **Crítico:** WhatsApp na hora. Sem "Vi" em 10 min, ligação de voz e SMS. Sem resposta em mais 10 min, próximo contato. (Prazos: PROPOSTA.)
4. Sem resposta de ninguém, a nossa equipe é chamada.
5. Cada passo fica registrado.

WhatsApp não fura o "não perturbe" do celular, por isso o crítico também liga.

## Aeração (V)

O sistema **recomenda**; quem liga é o produtor.

- Resfriar quando o ar está 5,5–8 °C abaixo do grão, na média do dia [3].
- Corrigir com grão acima de 20 °C e ar 3–5 °C mais frio [2].
- Cuidado com umidade do ar abaixo de 50% (seca demais) ou acima de 80% [2].
- O ventilador esquenta o ar em 1–6 °C [2]; a conta precisa incluir isso.
- A duração depende da vazão: cadastrar a vazão de cada silo [1].
- A decisão fina usa a umidade de equilíbrio: há equações para soja, milho, trigo e feijão ([9], [10], [11]); café não tem fonte validada.
- A umidade do grão é anotada à mão: pedir nova amostra todo mês (PROPOSTA).

## Fontes

1. [Embrapa Soja, Circ. Téc. 196](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1155426/1/Circ-Tec-196.pdf) [lido]
2. [SENAR-PR, armazenagem de grãos](https://www.sistemafaep.org.br/wp-content/uploads/2025/10/PR.0324-Armazenagem-Graos-Armazenamento-Conservacao_web.pdf) [lido]
3. [Purdue AED-20](https://www.extension.purdue.edu/extmedia/AED/AED-20.html) [lido]
4. [Embrapa Trigo](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/578500/1/pdo105.pdf) [lido]
5. [Embrapa Arroz](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/964903/1/CNPAF2013500PR8.pdf) [lido]
6. [Embrapa Feijão](https://www.infoteca.cnptia.embrapa.br/bitstream/doc/194008/1/doc187.pdf) [lido]
7. [Informe Agropecuário, café](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1171145/1/Armazenamento-do-cafe.pdf) [lido]
8. [NDSU, tempo seguro de armazenagem](https://www.ndsu.edu/agriculture/ag-hub/allowable-storage-time-cereal-grains-malting-barley-and-soybeans) [lido]
9. [Isotermas da soja](https://www.scielo.br/j/asagr/a/W4Gf9X4FzG7LTmSYQwZVFCv/?lang=en) [lido]
10. [Isotermas do feijão](https://www.redalyc.org/pdf/3959/395940079022.pdf) [lido]
11. [Sun, equações de equilíbrio](https://cigrjournal.org/index.php/Ejounral/article/download/1039/1032) [lido]
12. [Iowa State, CO₂ no silo](https://crops.extension.iastate.edu/post/2021-stored-grain-management) [lido]
