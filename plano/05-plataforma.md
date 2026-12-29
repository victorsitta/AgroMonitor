# A plataforma: o que existe e o que falta

Situação do código em 29/12/2026.

## O que existe

| Parte | Situação |
|---|---|
| Página de apresentação | Pronta, em ajuste |
| Telas do painel: início, sensores, grãos e alertas | Desenhadas, mas com **dados de exemplo** |
| Início: pátio dos silos desenhado, o que fazer agora, estoque por grão, ar de fora, filtros e cartões | Pronto com **dados de exemplo**; usa as mesmas regras da tela do silo |
| Tela do silo: mapa por cabo e altura, histórico | Pronta com **dados de exemplo**; regras de temperatura já calculadas (`src/lib/siloRules.ts`) |
| Alertas: abertos / em tratamento / resolvidos, quem é avisado, "Vou cuidar" e resolver com nota; sininho com resumo | Pronto com **dados de exemplo**; o tratamento fica salvo no navegador |
| Estoque: por silo e por grão, entradas e saídas, lotes | Pronto com **dados de exemplo** |
| Expedição: contratos, cargas por dia, motoristas (quem leva mais), ticket da balança baixando o estoque | Pronto com **dados de exemplo** |
| Calendário: mês / semana / lista, vistorias, expurgo com carência, cargas | Pronto com **dados de exemplo** |
| Relatórios: resumo do mês e registro semanal, impressão | Pronto com **dados de exemplo** |
| Equipamentos: central, nós por silo, sensores com problema, teste de aviso | Pronto com **dados de exemplo** |
| Configurações: fazenda e silos (criar, editar, remover), contatos e ordem de aviso, limites por grão, conexão da central, conta | Pronto; salvo no navegador |
| Login e cadastro | **De mentira**: aceitam qualquer e-mail e senha de 6 caracteres |
| Banco de dados (`supabase/01_schema.sql`) | Escrito: silos, sensores, leituras, alertas e permissão por dono |
| Recebimento de leituras (`supabase/functions/ingest`) | Escrito, para um valor por envio |

As telas **não estão ligadas** ao banco. Não verifiquei se o banco está publicado.

O `README.md` cita um servidor Node.js e uma pasta `/esp32`, que não estão neste repositório.

## O que falta, em ordem

### Para um piloto
1. Login de verdade.
2. Painel lendo o banco.
3. Cadastro de cabo e ponto (posição e altura). Hoje o banco só tem "sensor".
4. Sensor de CO₂ (hoje o tipo não existe).
5. Limites por tipo de grão. Hoje é fixo: acima de 30 °C e de 15% de umidade, para todos.
6. Alerta por subida rápida de temperatura, não só por limite.
7. Aviso no celular (WhatsApp, e-mail ou notificação).
8. Aviso de sensor sem enviar.

### Também no piloto
- Registro semanal de temperatura.
- Contatos em ordem, ligação no alerta crítico e vigia do nosso sistema.
- Termos de uso e política de privacidade.
- Correções no banco e no recebimento ([parte técnica](13-tecnico.md)).

### Para vender
- Relatórios completos em PDF e planilha.
- Área nossa completa: equipamentos enviados, chamados.
- Cobrança da assinatura.

### Depois
- Aeração automática.
- Volume de grão.
- Demais perfis de usuário (o responsável técnico já entra no piloto).

A lista completa está em [funcionalidades](10-funcionalidades.md) e as telas em [telas](11-telas.md).

## Para revisar no site

A página inicial já fala em kit mais mensalidade e em técnico instalando os cabos. Falta:
- Trocar o CNPJ de exemplo antes de publicar (`src/components/landing/company.ts`).
- Guardar o pedido de orçamento no sistema (hoje vai só pelo WhatsApp).
- Apagar os componentes antigos que ninguém usa (um deles ainda mostra R$ 297 e R$ 697).
