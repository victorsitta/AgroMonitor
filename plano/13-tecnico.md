# Parte técnica

Análise de 28/12/2026. **[lido]** = li a página ou o código · **[busca]** = só o resumo. Sem marca = proposta nossa.

## O que corrigir no que já existe

| Problema | Correção |
|---|---|
| A função `ingest` não funciona com uma central real: exige login por padrão | `verify_jwt=false` e conferir a chave da central no código ([Supabase](https://supabase.com/docs/guides/functions/auth)) [lido] |
| Chave antiga `service_role` tem data para sair ([migração](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)) [lido] | Usar as chaves novas |
| Chave por silo, em texto puro, que o cliente lê e altera | Uma chave por central, só o resumo (hash) guardado, revogável |
| Cliente pode criar, alterar e apagar sensores e forjar valores | Cliente não escreve em equipamento nem em leituras |
| Apagar silo ou sensor apaga o histórico | Desativar em vez de apagar |
| Leitura sem hora da medição | Guardar quando foi medida e quando chegou |
| Reenvio duplica; dado antigo sobrescreve o atual | Chave única por canal e hora |
| Marcar alerta como lido faz abrir outro | Alerta com situação: aberto, em tratamento, resolvido |
| Limites fixos; leitura impossível vira crítico | Limites por grão; validar antes |

## Dados

| Grupo | Tabelas |
|---|---|
| Acesso | organizações, membros e perfis, equipe nossa, aceites de termos |
| Lugar | fazendas, silos (medidas, estado, nível), histórico de estado, grãos |
| Equipamento | centrais, chaves, cabos, canais (um por ponto ou sensor) |
| Leituras | leituras, resumos por hora e dia, clima |
| Operação | lotes, aeração, expurgo, manutenção, amostragem, fotos |
| Alertas | regras de limite, ocorrências, eventos da ocorrência |
| Avisos | contatos, autorização e saída, preferências, envios com situação |
| Negócio | pedidos, instalações, chamados, assinaturas, registro de ações |

Cada organização só vê o que é dela, com papéis: dono, operador, responsável técnico; na nossa equipe: administrador, operação, instalador (com segundo fator).

## Da central até a tela

- Central envia por HTTPS, em lotes de até ~500 leituras ([limites das funções](https://supabase.com/docs/guides/functions/limits)) [lido].
- Sem internet, guarda 30 dias, reenvia do mais antigo e só apaga depois da confirmação.
- Ritmo: temperatura a cada 1 h, CO₂ a cada 15 min, sinal de vida a cada 5 min.
- Dado atrasado entra no histórico e **não dispara aviso velho**.
- Atualização remota assinada, com volta automática. Com equipamento de parceiro, é do fabricante.
- A tela recarrega a cada 60 s; tempo real só para ocorrências.

## Contrato entre a central e o servidor

`POST /ingest`, com a chave da central no cabeçalho (`Authorization: Bearer`).

```json
{
  "lote_id": "uuid",
  "enviado_em": "2027-01-10T12:00:00Z",
  "firmware": "1.0.0",
  "energia": "rede",
  "bateria_pct": 100,
  "sinal_dbm": -85,
  "leituras": [
    { "canal": "id-do-sensor-no-equipamento", "medido_em": "2027-01-10T11:00:00Z", "valor": 24.3, "unidade": "C" }
  ]
}
```

- O `canal` é ligado ao cabo e à altura no mapeamento da instalação.
- **Sinal de vida:** o mesmo envio, com `leituras` vazio.

| Resposta | A central faz |
|---|---|
| 200, com aceitas, repetidas e rejeitadas (canal e motivo) | Apaga o que foi aceito ou repetido |
| 401 (chave errada ou revogada) | Guarda tudo e tenta mais tarde |
| 413 (lote grande) | Divide o lote |
| 429 ou 5xx | Tenta de novo, com espera crescente |

**Se o fornecedor só tiver API de consulta:** um conector busca a cada 5 min e grava no mesmo formato. O sinal de vida e a memória sem internet passam a ser dele, e o prazo do aviso depende do intervalo dele. **Decidir antes do marco M1.**

## Avisos

- **Na chegada:** validar, conferir o estado do silo, os limites, a subida rápida e o foco de calor.
- **De tempos em tempos** ([Cron do Supabase](https://supabase.com/docs/guides/cron)) [lido]: sensor mudo, envio e escalonamento; CO₂ de hora em hora (V).
- Uma ocorrência por silo e problema. Central caída esconde os "sensor mudo" dela.
- **WhatsApp:** pede autorização, respeita saída e, fora de 24 h, só modelo aprovado ([política](https://whatsappbusiness.com/pt-br/policy/)) [lido]. Cobra por mensagem entregue e informa se foi entregue ou falhou ([preços](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) [lido]. Referência de R$ 0,035 por mensagem de utilidade, de um [terceiro](https://vectalk.com.br/blog/en/whatsapp-api-pricing-brazil/) [lido]: conferir na tabela oficial.
- **SMS e ligação:** [Zenvia](https://zenvia.com/devs/) ou Twilio [busca]. Preço: pedir orçamento.
- **Notificação no celular:** no iPhone só com o app na tela inicial ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados)) [busca]. Nunca é o único canal.
- **App:** começar como site instalável (PWA). Aplicativo de loja só se o piloto pedir.

## Vigiar o nosso sistema

- Monitor externo que toca se o servidor parar de dar sinal.
- Uma central de teste que dispara um aviso por dia, até o fim do caminho.
- Alarme para fila parada, tarefa que falhou ou muitas centrais caindo juntas.
- A equipe é avisada por um canal diferente do que falhou.

## Metas

| Item | Meta |
|---|---|
| Abrir a tela no 4G | até 3 s |
| Aviso crítico sair | até 5 min depois da leitura chegar |
| Receber e avisar no ar | 99,5% do mês |
| Guardar leitura bruta | 13 meses; resumos e alertas, 5 anos (validar) |
| Cópia de segurança | diária, com teste de restauração |
| Privacidade | exportar e apagar quando pedirem |

Usar o plano pago do Supabase desde o piloto: o gratuito pausa parado e não tem cópia ([preços](https://supabase.com/pricing), [cópias](https://supabase.com/docs/guides/platform/backups)) [lido]. Fotos precisam de cópia à parte.

## Fornecedores de equipamento

Nenhum confirmou tudo o que precisamos. **Esta é a maior dúvida técnica.**

| Empresa | O que a fonte diz | Falta saber |
|---|---|---|
| [Procer](https://www.procer.com.br/solucoes/api/) [lido] | API para parceiros: temperatura mínima, média e máxima, nível, aeração | Dado **por ponto** (sem isso não há mapa) e CO₂ |
| [Centaur](https://centaur.ag/br/faq/) [lido] | API, central com chip, CO₂ resistente a fosfina | Venda e suporte no Brasil |
| [Kairós](https://kairosai.com.br/produtos/co2-sense/) [lido] | Sensor de CO₂ em Modbus | Cabos, central, API |
| [DROME](https://drome.io/en/agronegocio) [lido] | Sem fio, CO₂, central 4G, 20 dias sem internet | API; é também concorrente |
| [Kepler Weber](https://redir.kepler.com.br/sync), [PCE](https://engenharia-pce.com.br/sistemas-de-termometria-digital/) [busca] | Termometria com nuvem própria | API aberta, CO₂ |

**Perguntar a todos:** leitura por ponto com horário (API ou Modbus)? A central envia direto para o nosso servidor? Guarda quantos dias sem internet? De quem são os dados? Tem certificado Ex e ANATEL? Aguenta quantos expurgos, por escrito? Garantia? Vende com a nossa marca? Empresta um kit de bancada?

## Ordem de construção

| Marco | Pronto quando |
|---|---|
| M0. Banco e permissões; iniciar cadastro na Meta e conversa com fornecedores | Um cliente não vê o outro, e a chave não é legível |
| M1. Recebimento e simulador de central | Reenvio não duplica; 7 dias atrasados entram na hora certa |
| M2. Login real, Silo, Início, Alertas | Nenhum dado falso; dado velho fica cinza |
| M3. Motor de alertas | Cada cenário simulado gera uma só ocorrência |
| M4. WhatsApp, SMS e ligação | Celular desligado passa para o próximo |
| M5. Telas da equipe, vigia do sistema, registro semanal | Derrubar o recebimento chama a equipe; restauração testada |
| M6. Piloto | 14 dias com pelo menos 95% das leituras, conferidas com leitor manual |
