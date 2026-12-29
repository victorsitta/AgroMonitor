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
| Tela do silo: umidade e CO₂ no mesmo mapa (Temperatura / Umidade / CO₂), limites de CO₂ em Configurações, calibração do sensor de CO₂ em Equipamentos | Pronto com **dados de exemplo**; umidade e CO₂ ainda só mostram, não abrem aviso (regras a validar com agrônomo) |
| Ar de fora e previsão (Open-Meteo, sem chave) a partir da localização da fazenda em Configurações | Pronto; sem localização mostra exemplo |
| Busca em toda tela (barra de cima e `Ctrl+K`), paginação nas listas, menu lateral recolhível, modo escuro, instalável no celular (PWA), aviso de sem internet, tela de erro | Pronto |
| Relatórios: PDF do mês, aba Atividades (diário da fazenda) | Pronto com **dados de exemplo** |
| Primeiros passos no Início (o que falta para ficar completo) e botão de suporte com a mensagem pronta | Pronto |
| Login e cadastro | **De verdade** quando o banco está ligado (Supabase Auth); de exemplo quando não está |
| Banco de dados (`supabase/01_schema.sql`, `02_dados_de_exemplo.sql`) | Escrito: fazendas, equipe e papéis, silos com chave da central, cabos, pontos, leituras (temperatura, umidade, CO₂), ar, central, e o estado das telas por fazenda; permissão por fazenda |
| Plataforma ligada ao banco | Pronto: com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` a plataforma entra em modo **ao vivo** (selo na barra de cima), sincroniza o que você muda e lê as leituras da central; sem as chaves, modo exemplo |
| Recebimento de leituras (`supabase/functions/ingest`) | Escrito, em lote, por chave do silo |
| Equipe: convidar por e-mail com papel (dono, funcionário, nosso técnico) | Pronto; o convite vale quando a pessoa cria a conta |
| Área do motorista: link por carga (`/carga/<código>`) mandado por WhatsApp, etapas (a caminho, carregando, saiu, na estrada, chegando, entregue), posição do celular; Expedição › Rota com mapa e "Cargas na estrada" atualizando sozinho | Pronto; ao vivo pelo banco (realtime), em modo exemplo funciona no mesmo navegador |
| E-mails: aviso novo de silo, resumo diário, boas-vindas, convite da equipe, carga entregue; aba Configurações › E-mails com modelos, teste e enviados | Pronto; sem a chave do Resend ficam como simulados no banco |
| Banco local no Docker (`npm run db:start`, `db:functions`, `db:simular`) com dados de exemplo e central simulada | Pronto; funciona com o Docker do WSL desta máquina |
| Login e cadastro: recuperar senha, entrar com dados de exemplo, aviso de Caps Lock, força da senha, termos | Pronto |
| Central de admin (`/admin`): todas as fazendas, centrais, avisos, e-mails, usuários e sistema; criar cliente e ver a plataforma como ele | Banco e função prontos (`supabase/07_admin.sql`, `supabase/functions/admin`); só entra quem está na tabela `admins` |

O que o dono precisa fazer para sair do exemplo: local, só `npm run db:start` (já traz a Fazenda Santa Luzia no banco e a central simulada rodando a cada 5 min dentro do Postgres). Na nuvem, sem programar: seguir `supabase/colar/LEIA-ME.md` (ligar `pg_cron` e `pg_net`, colar `01_tudo.sql` no SQL Editor, criar as quatro funções pelo editor do painel, rodar `admin_bootstrap` com o próprio e-mail e senha, definir `APP_URL` e, se quiser e-mail de verdade, a chave do Resend) e as duas chaves `VITE_` no Cloudflare. Ao vivo o navegador não inventa mais nada: tudo o que aparece vem do banco, e o que ainda não existe lá aparece vazio. O endereço de suporte ainda é o de exemplo (`SUPPORT_EMAIL`).

O `README.md` cita um servidor Node.js e uma pasta `/esp32`, que não estão neste repositório.

## O que falta, em ordem

### Para um piloto
1. ~~Login de verdade.~~ Feito (Supabase Auth).
2. ~~Painel lendo o banco.~~ Feito (modo ao vivo).
3. ~~Cadastro de cabo e ponto (posição e altura).~~ Feito no esquema.
4. ~~Sensor de CO₂.~~ Feito (leitura, mapa, limites e calibração).
5. ~~Limites por tipo de grão.~~ Feito (Configurações › Limites por grão).
6. ~~Alerta por subida rápida de temperatura.~~ Feito (+2 °C em 7 dias).
7. Aviso no celular: notificação do navegador pronta; e-mail pronto (falta a chave do Resend e o domínio verificado); WhatsApp (Twilio) pronto no código, faltam as chaves.
8. ~~Aviso de sensor sem enviar.~~ Feito.
9. Validar com o agrônomo os limites PROPOSTA (temperatura, umidade e CO₂) e decidir se umidade/CO₂ abrem aviso.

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
