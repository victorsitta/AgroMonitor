# O que as plataformas profissionais oferecem e o que trouxemos

Pesquisa de 29/12/2026, feita por agentes a partir de sites, folhetos e manuais dos fabricantes (nada foi testado). "Não encontrado" quer dizer que não achamos a informação, não que o produto não tenha.

## Monitoramento de grãos

| Produto | O que é |
|---|---|
| [OPI Blue](https://docs.managegrain.com/help/en/bluemanual-cloud.pdf) | Monitoramento sem fio, controle de ventiladores e inventário |
| [AGI SureTrack / BinManager](https://www.aggrowth.com/globalassets/2.0-resources/fact-sheets/farm/digital/2024-binmanager-comparison-chart-8.5x11-p15.pdf) | Monitoramento, inventário e condicionamento automático |
| [TeleSense](https://www.uplcorp.com/us/solutions/telesense) | Sensores sem fio e app com alertas e orientação |
| [Amber Agriculture](https://apps.apple.com/us/app/id1455236699) | Sensores e app com controle da aeração |
| [Centaur](https://help.centaur.ag/knowledge-base/how-to-setup-sensors-on-the-platform/) | Sensores sem fio (CO₂ e fosfina) e modelos de previsão |
| [GSI GrainVue](https://www.grainsystems.com/content/dam/public/grain-and-protein/grain-systems/brochures/grain-management/GS-152-GrainVue.pdf) | Cabos digitais, CO₂, estação de tempo e modos de aeração |
| [Procer Ceres](https://www.procer.com.br/solucoes/ceres-orion-2-0/) | Armazenagem, aeração automática, secador e gestão de unidades |
| [Kepler Weber KW Conecta](https://apps.apple.com/py/app/kw-conecta/id6741159834) | Termometria, app e controle remoto; pouco detalhe publicado |

Inobram, AG Control, Comp Agro e Agrosystem: nada encontrado sobre termometria de grãos.

| Função | OPI | AGI | TeleSense | Amber | Centaur | GSI | Procer | KW |
|---|---|---|---|---|---|---|---|---|
| Mapa de calor cabo × altura | parcial | – | – | – | – | parcial | – | – |
| CO₂ | sim | – | sim | sim | sim | sim | sim | – |
| Umidade / EMC | sim | sim | sim | sim | sim | sim | sim | – |
| Aeração automática | sim | sim | – | sim | parcial | sim | sim | sim |
| Janela pelo ar de fora | sim | sim | parcial | parcial | parcial | sim | sim | – |
| Histórico / relatórios | sim | sim | parcial | – | parcial | parcial | sim | sim |
| Inventário por nível | sim | sim | – | – | sim | sim | sim | – |
| Saúde de sensores e central | sim | – | – | parcial | sim | – | – | – |
| Alertas com responsável | parcial | parcial | parcial | – | parcial | parcial | parcial | parcial |
| App de celular | sim | sim | sim | sim | sim | sim | sim | sim |
| Balança / ERP | – | – | – | – | parcial | – | parcial | – |

**Lacuna que ninguém cobre bem:** alerta com responsável, "estou cuidando" e escalonamento. É onde nos destacamos.

## Estoque, expedição e agenda

| Produto | O que é |
|---|---|
| [TOTVS Agro](https://www.totvs.com/agro/comercializacao/) | ERP com armazenagem, romaneio, quebra técnica e agendamento de descargas |
| [Siagri (Aliare)](https://www.aliare.co/solucao/siagri-web/) | ERP com pesagem, classificação e romaneio |
| [Senior](https://www.senior.com.br/blog/gestao-de-patios-6-pontos-de-melhorias-com-a-solucao-yms) | Armazém e pátio com agendamento |
| [Procer Ceres](https://www.procer.com.br/software-ceres) | Silos, termometria, aeração, secador e expedição |
| [Aegro](https://aegro.com.br/produtos/plano-aegro-lucratividade/) | Gestão de fazenda; app de campo funciona sem internet |
| [Bushel](https://bushelpowered.com/bushel-fulfillment/) | Portal do armazém onde o produtor vê tickets e contratos (EUA) |
| [Coamo Fretes](https://agroemdia.com.br/2018/10/16/aplicativo-coamo-fretes-esta-disponivel-para-caminhoneiros/) | Transportadores ofertam veículos à cooperativa |
| [TruckPad](https://mundologistica.com.br/noticias/para-empresas-app-da-truckpad-facilita-a-busca-por-caminhoneiros-autonomos), [Fretebras](https://mundologistica.com.br/noticias/gratis-fretebras-libera-sistema-de-validacao-de-motoristas) | Conectam caminhoneiros a cargas e validam motoristas |

Esses sistemas são feitos para armazém e cooperativa. Nenhum junta termometria, estoque e expedição numa tela simples para o produtor com 1 a 10 silos.

## O que entrou no nosso sistema (29/12/2026)

Do monitoramento:

1. Início com situação por silo e "o que fazer agora" (já tinha).
2. Alerta por temperatura alta, subida rápida e foco de calor (já tinha).
3. **Alerta com estado:** aberto → visto → cuidando → resolvido, com quem está cuidando e os contatos que serão avisados em ordem.
4. Silo por cabo × altura como **diagrama técnico** com mapa de calor e nível do grão.
5. **Aba Aeração:** compara o ar de fora com o grão e diz "ligue", "espere" ou "não precisa", com o motivo e a estimativa das próximas horas.
6. **Saúde dos equipamentos:** central, sinal, bateria, última leitura, sensores sem enviar.
7. Histórico por ponto e por silo, com as marcas de aeração (já tinha).
8. **Diário do silo:** tudo o que aconteceu, em ordem (estado, nível, aeração, avisos, cargas, vistorias).
9. Relatório mensal por silo, para imprimir e baixar em planilha.
10. **Estoque por silo**, ligado ao nível do grão.
11. **Limites por grão** em Configurações, mudando os alertas na hora.

Da logística:

1. **Expedição:** saldo a carregar por contrato, cargas por dia com situação (planejada → aguardando → carregando → saiu → entregue) e romaneio (bruto, tara, líquido, ticket, umidade, impureza).
2. **Sugestão de motorista:** quem leva mais dentro do prazo (capacidade × disponibilidade × viagens que cabem), não só o caminhão maior.
3. Cadastro de motorista e veículo: telefone, CNH e validade, placa, tipo, capacidade, viagens e toneladas na safra.
4. **Carga entregue baixa o estoque e o nível do silo.**
5. **Calendário:** cargas, expurgo (com carência que bloqueia a expedição daquele silo), vistoria, manutenção e aeração.
6. Quebra técnica estimada: entradas menos saídas comparado ao que o nível mostra.

Deixado para depois: emissão de NF-e, CT-e e MDF-e (só o número e o anexo), uso sem internet, aeração automática e vários papéis de usuário.
