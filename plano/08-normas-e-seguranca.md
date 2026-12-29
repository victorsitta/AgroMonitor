# Normas e segurança

> Isto é um guia de trabalho, **não um parecer**. Antes de vender ou instalar, validar com engenheiro de segurança do trabalho, responsável técnico (CREA) e advogado.

Pesquisa de 28/12/2026. **[lido]** = li o texto. **[busca]** = vi só o resumo da busca. **[confirmar]** = conhecimento geral, sem fonte conferida.

## Três pontos que mudam o nosso plano

1. **Instalar em silo provavelmente precisa do aval do fabricante do silo.** A NR-31, item 31.13.4.1, diz que montagem e instalação em silos e estruturas interligadas devem ser feitas "pelo fabricante ou por empresa recomendada ou autorizada pelo fabricante" [lido]. Pela minha leitura, instalar cabos e sensores entra nisso: **confirmar com o engenheiro de segurança** e pedir essa autorização.
2. **O expurgo pode estragar o equipamento.** A fosfina ataca cobre: cabos, interruptores e eletrônicos podem ser danificados ([bula Celphos](https://www.agrolink.com.br/agrolinkfito/produto/celphos-tablet_11673.html), [bula Gastoxin](https://www.agrolink.com.br/agrolinkfito/produto/gastoxin-s_3375.html)) [busca].
3. **Poeira de grão explode.** Equipamento em área classificada precisa de certificação "Ex" ([Portaria INMETRO 115/2022](https://www.legisweb.com.br/legislacao/?id=429252)) [busca].

## Segurança de quem instala

Fonte: [NR-31](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-31-atualizada-2024.pdf), trabalho rural [lido].

### Entrar no silo (31.13.6 a 31.13.8)
- Só quando for extremamente necessário, com o silo parado.
- No mínimo 2 pessoas, uma sempre do lado de fora.
- Proteção contra queda presa à estrutura, que permita resgate.
- Avaliar antes os riscos de engolfamento, soterramento e sufocamento.
- Solda, corte ou o que gere eletricidade estática: permissão especial.
- Silo hermético: só depois de renovar o ar ou com proteção respiratória.

### Espaço confinado (31.13.13)
- Responsável técnico indicado por escrito.
- Medir o ar antes de entrar e durante todo o trabalho, com ventilação.
- Permissão de Entrada e Trabalho por escrito.
- Aparelhos de medição calibrados.
- Instalação elétrica em área classificada com proteção adequada.

| Função | Treinamento inicial | Reciclagem |
|---|---|---|
| Supervisor de entrada | 40 h | 8 h a cada 12 meses |
| Vigia e trabalhador autorizado | 16 h | 8 h a cada 12 meses |

### Altura (31.15, acima de 2 m)
- Análise de risco e supervisão.
- Exame médico com aptidão para altura no ASO.
- Treinamento mínimo de 8 h.

A NR-31 trata da fazenda. Para a **nossa** equipe valem também a [NR-33](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/arquivos/normas-regulamentadoras/nr-33_guia_tecnico_da_nr_33.pdf) (espaço confinado; o link é um guia antigo), a [NR-35](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/arquivos/normas-regulamentadoras/NR35atualizada2023.pdf) (altura, com mudança recente a conferir) [busca] e a NR-10 (eletricidade) [confirmar].

## Segurança do equipamento

| Norma ou órgão | Sobre | Situação |
|---|---|---|
| INMETRO, Portaria 115/2022 | Certificação "Ex" | Exigir certificado do fabricante [busca] |
| ABNT NBR IEC 60079-10-2 | Classificar as zonas de poeira (20, 21, 22) | Há edição internacional nova em 2026 [busca] |
| ABNT NBR 16385 | Prevenção de explosão com pós | [busca] |
| ABNT NBR IEC 60079-14 | Como instalar em área "Ex" | [confirmar] |
| ANATEL | Tudo que transmite por rádio | Homologação para vender [busca] |
| ABNT NBR 5410 e 5419 | Elétrica e proteção contra raio | [confirmar] |

## Responsabilidade técnica

- A [Nota Técnica 14/2024 do Confea](https://confea.org.br/midias/uploads-imce/Fiscaliza%C3%A7%C3%A3o/SEI_Confea%20-%201096587%20-%20Nota%20T%C3%A9cnica%20silos%20nova%20vers%C3%A3o.pdf) orienta a fiscalização de unidades armazenadoras e cita monitoramento e automação entre as atividades [lido].
- Não encontrei linha específica sobre instalação de termometria. **Perguntar ao CREA** se a empresa precisa de registro e de ART por instalação (o mais provável, a confirmar).

## Armazenagem

A IN MAPA 29/2011 descreve termometria, registro semanal e aeração para quem certifica o armazém. A certificação é **voluntária** desde 2026 (Lei 15.429). Ver [o que o mercado precisa](01-o-que-o-mercado-precisa.md) e [dúvidas](15-duvidas.md).

## Dados, contrato e ambiente

- **LGPD** (Lei 13.709/2018): política de privacidade, guardar só o necessário, apagar quando pedirem.
- **Contrato:** dizer que o sistema **apoia** a decisão e não substitui inspeção; o que acontece sem internet ou energia; garantia.
- **Seguro** de responsabilidade civil e de acidente da equipe [confirmar].
- **Baterias e eletrônicos:** devolução e descarte correto (Lei 12.305/2010) [confirmar].

## Segurança da plataforma

- [ ] Login de verdade (hoje aceita qualquer senha).
- [ ] Cada cliente só vê o que é dele (já previsto no banco).
- [ ] Chave por equipamento, que possa ser trocada.
- [ ] Cópia de segurança do banco, com teste de restauração.
- [ ] Registro de quem mudou o quê.
- [ ] Verificação dupla para quem administra.
- [ ] Atualização segura do programa da central.

## Checklist antes de cada instalação

- [ ] Fabricante do silo autorizou
- [ ] ART emitida (se o CREA exigir)
- [ ] Equipamento com certificado Ex e ANATEL
- [ ] Equipe com treinamento e exame em dia
- [ ] Análise de risco e permissão de trabalho assinadas
- [ ] Silo parado, sem expurgo em andamento
- [ ] Ar medido com aparelho calibrado
- [ ] Plano de resgate definido
- [ ] Fotos e termo de entrega
