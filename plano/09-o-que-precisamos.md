# O que precisamos para criar o produto

## Pessoas

| Quem | Para quê | Precisa já no piloto? |
|---|---|---|
| Responsável técnico (engenheiro com CREA) | Projeto, ART, segurança | Sim |
| Engenheiro de segurança | Análise de risco, procedimentos | Sim, por consultoria |
| Instaladores treinados (NR-33, NR-35) | Instalar e manter | Sim, pode ser parceiro |
| Desenvolvedor | Plataforma e central | Sim |
| Comercial e suporte | Visitar, vender, atender | Pode ser um dos sócios |
| Advogado e contador | Contrato, LGPD, impostos | Sim, por consultoria |

## Parceiros

- **Fabricante de sensores** com certificado Ex e ANATEL, que entregue os dados por API.
- **Fabricantes de silo**, para autorizar a instalação (NR-31).
- **Empresa instaladora** na região do piloto.
- **Operadora de chip** para fazendas sem Wi-Fi.
- Depois: seguradora e financiadora.

## Equipamento

**Para o cliente (do fabricante parceiro):** cabos de termometria, sensor de CO₂, temperatura e umidade do ar, central, proteção contra surto.

**Para nossa bancada de testes:** ESP32, sensores de temperatura, umidade e CO₂, fonte e caixa. **Serve só na mesa, nunca dentro de silo.**

**Para a equipe** (definir com o engenheiro de segurança): cinturão e linha de vida, detector de gases, máscara, capacete, rádios, material de resgate.

## Sistemas e serviços

- Banco de dados e login (Supabase, já escolhido no projeto).
- Hospedagem do site (há configuração para Cloudflare).
- Envio de e-mail, WhatsApp ou notificação.
- Cobrança por assinatura.
- Canal de chamados.

## Documentos

- [ ] CNPJ com atividades compatíveis (ver com o contador)
- [ ] Registro no CREA, se exigido
- [ ] Contrato de venda e assinatura
- [ ] Termos de uso e política de privacidade
- [ ] Manual de instalação e de uso
- [ ] Procedimento de segurança e modelo de permissão de trabalho
- [ ] Termo de entrega e garantia

## Orçamentos a pedir

| O quê | De quem |
|---|---|
| Kit por tamanho de silo | 3 fabricantes |
| Instalação por silo | 2 instaladoras |
| Treinamentos NR-33 e NR-35 | Escola de segurança |
| Responsável técnico | Engenheiro da região |
| Seguro | Corretora |
| Chip e dados | Operadora |
| Contrato e LGPD | Advogado |

Ainda não há nenhum valor. O preço de venda só sai depois desses orçamentos.

## Ordem

1. Conversar com produtores.
2. Contratar responsável técnico.
3. Escolher fabricante e perguntar aos fabricantes de silo sobre autorização.
4. Ligar a plataforma ([funcionalidades](10-funcionalidades.md)).
5. Instalar o piloto ([checklist](08-normas-e-seguranca.md)).
