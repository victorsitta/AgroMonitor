# Equipamento, instalação e envio

## Recomendação principal

**No começo, não fabricar o sensor de dentro do silo.** Fechar parceria com um fabricante que já tenha produto certificado, e fazer nosso o que é diferencial: plataforma, alertas, instalação e suporte.

Motivo: poeira de grão pode explodir. Equipamento para essas áreas precisa de certificação "Ex" do INMETRO ([Portaria 115/2022](https://www.legisweb.com.br/legislacao/?id=429252)), com ensaio em laboratório e auditoria de fábrica. Um ESP32 montado por nós **serve para protótipo em bancada, não para vender e colocar dentro de um silo.**

## Kit por silo (rascunho)

| Item | Onde fica | Observação |
|---|---|---|
| Cabos de termometria | Dentro do silo | Quantidade pelo tamanho (mínimo 1 ponto a cada 150 m³) |
| Sensor de CO₂ | Topo e/ou saída de ar | Complementa a temperatura, não substitui |
| Temperatura e umidade do ar | Dentro (topo) e fora do silo | Base para aeração e condensação. O de dentro precisa de certificado Ex e é instalado pelo técnico |
| Central (gateway) | Fora, perto dos silos | Internet por Wi-Fi ou chip de celular |
| Energia | Junto da central | Proteção contra surto e raio |
| Bateria da central | Junto da central | Sem ela não há aviso de que faltou energia |
| Sirene local (opcional) | Perto dos silos | Para onde o sinal de celular é fraco |

A lista final depende de visita técnica e do fabricante parceiro.

**Parte que o cliente instala (sugestão):** só o que fica no chão ou fora do silo. Fixar peça no silo pode cair na NR-31 e exige trabalho em altura ([dúvidas](15-duvidas.md)). Fornecedores a consultar em [parte técnica](13-tecnico.md).

## Certificações e regras

| O quê | Para quê |
|---|---|
| INMETRO "Ex" | Equipamento em área com poeira combustível |
| ANATEL | Tudo que transmite por rádio (Wi-Fi, LoRa, celular). Módulos já homologados simplificam, mas confirmar o produto final |
| NR-33 (espaço confinado) | Quem entra em silo. [Guia oficial](https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/manuais-e-publicacoes/guia_tecnico_da_nr_33.pdf) |
| NR-35 (altura) e NR-10 (elétrica) | Quem sobe no silo e liga energia |

A NR-31 (31.13.4.1) pede que a instalação em silos seja feita pelo fabricante do silo ou por empresa que ele recomende ou autorize. Lista completa em [normas e segurança](08-normas-e-seguranca.md).

Confirmar tudo com um engenheiro de segurança antes da primeira instalação.

## Como funciona o envio

1. Visita ou formulário com fotos e medidas dos silos.
2. Orçamento e contrato.
3. Kit montado e testado antes de sair.
4. Envio com nota fiscal.
5. Instalação por técnico habilitado (nosso ou parceiro), com autorização do fabricante do silo.
6. Teste das leituras na plataforma e treinamento.

## Perguntas para fazer ao fabricante

- Tem certificado Ex e ANATEL? Pode mostrar?
- Aguenta expurgo com fosfina? (ela ataca cobre e eletrônicos)
- Entrega os dados por API, para a nossa plataforma?
- Qual a garantia e o prazo de reposição?
- Aceita vender com a nossa marca?
- Indica instaladores?
