# Telas do sistema completo

Versão de 28/12/2026. **P** = piloto · **V** = para vender · **D** = depois.

São **10 telas**: 7 do cliente e 3 só nossas. O produtor tem de 1 a 10 silos, então quase tudo cabe no **Início** e no **Silo**.

Ver também: [regras de alerta](12-regras-de-alerta.md) · [parte técnica](13-tecnico.md) · [operação](14-operacao.md) · [dúvidas](15-duvidas.md).

## Regras que valem para todas

1. **Celular primeiro.** O produtor vê no campo; o computador é para analisar e imprimir.
2. **Mostrar o problema antes do número.** O que precisa de atenção vem no topo.
3. **Três níveis só:** Normal, Atenção, Crítico. Sempre com cor, ícone e palavra.
4. **Toda leitura diz a idade** ("há 12 min"). Dado velho fica cinza, nunca verde.
5. **Todo alerta diz o que fazer.**
6. **Vários sinais do mesmo problema viram um alerta**, não dez.
7. **Sem internet**, o celular mostra a última leitura salva e avisa que está desatualizada.
8. **Linguagem de produtor.** "Grão esquentando no cabo 3", não "anomalia térmica".
9. **"Sem alerta" não é "seguro":** um foco longe do cabo pode não aparecer.
10. **Profissional e compacto:** visual moderno de produto, sem desenho ilustrativo ou animação de enfeite; diagramas técnicos e gráficos de verdade. Divisórias fortes entre os blocos, sem espaço em branco sobrando.
11. **Botões iguais em toda tela e toda linha:** uma ação principal, uma secundária e o resto no menu "Mais ações" (3 pontinhos). Filtros juntos numa barra; troca de visualização com botões de ícone em cima (Mês / Semana / Lista, Diagrama / Tabela).
12. **Tudo se encaixa:** carga entregue baixa o estoque e o nível do silo; estoque e cargas aparecem no calendário; limite por grão muda os alertas; silo criado em Configurações aparece em todas as telas.
13. **O sininho** abre um resumo dos avisos abertos; cada um leva direto ao aviso em Alertas.
14. **Busca em toda tela:** o campo da barra de cima pesquisa enquanto digita (silos, avisos, cargas, motoristas, contratos, agenda e telas), com filtro por tipo embaixo do campo; `Ctrl+K` abre a mesma busca em janela de atalho.
15. **Listas compridas têm páginas:** toda tabela ou lista com mais de 10 itens ganha "1 2 3 4" com setas embaixo (`Pager`), com "x–y de N".
16. **Modo claro, escuro ou automático** (menu da conta), instalável no celular (PWA) e avisa quando está sem internet; uma tela de erro que diz o que fazer, nunca tela branca.
17. **Menu lateral recolhível** (só ícones) no computador; a escolha fica guardada.
18. **Cada tamanho de tela tem o seu jeito:** no celular as tabelas viram cartões e as ações principais ficam numa barra embaixo; no tablet as colunas secundárias somem; no computador tudo aparece. Nada pode empurrar a página para o lado.
19. **Área do motorista** é uma página pública pelo link da carga, sem login: só a carga dele, um botão grande para a próxima etapa, posição opcional. A fazenda acompanha em Expedição › Rota.
20. **Acabamento único pelo kit:** botão principal com relevo e que afunda ao clicar, secundário claro com borda verde, cabeçalho de painel e de tabela tingidos, campos com anel verde macio no foco, diálogo com cabeçalho e rodapé marcados, estado vazio em quadro tracejado dizendo o que fazer. Tudo isso vem de `src/components/app`, `src/components/ui` e `src/index.css` (só dentro de `.app`); uma tela nunca refaz isso por conta própria.

## Menu

- **Computador (barra lateral, recolhível):** Monitoramento: Início · Alertas — Operação: Estoque · Expedição · Calendário — Gestão: Relatórios · Equipamentos · Configurações — embaixo: Suporte e situação da central. **Barra de cima:** nome da fazenda, busca, selo "Dados de exemplo"/"Ao vivo", sininho, conta (aparência, instalar, suporte, sair).
- **Celular (barra embaixo):** Início · Alertas · Expedição · Calendário · Mais (o resto)
- **Silo:** abre ao tocar no silo, em qualquer tela. **Cadastro de silos:** Configurações › Fazenda e silos (também pelo atalho em "Seus silos" no Início).

---

## Cliente

### 1. Entrar (P)
- Entrar, criar conta, recuperar senha, aceitar convite.
- Aceite dos termos e da política de privacidade (P).

### 2. Início (P)
- Uma frase de resumo: "5 silos normais. O Silo D precisa de você hoje."
- **O que fazer agora:** até 3 ações, da mais urgente para a menos.
- Um cartão por silo: situação, estado, grão, quanto tem, temperatura máxima, tendência de 7 dias.
- Saúde do sistema: última leitura, central ligada, sensores sem enviar.
- Estoque total por grão; clima e próxima janela para aerar (V).
- Primeira vez: passo a passo no próprio Início (V).
- Lista, mapa da fazenda e silo de demonstração (D).

### 3. Silo (P) — a tela principal
**No topo:** situação, motivo, o que fazer, idade da leitura.

**Sempre à mão (P):** mudar o **estado** (vazio, enchendo ou esvaziando, armazenando, expurgo, manutenção) e o **nível do grão**, e marcar a **aeração ligada ou desligada**. Tudo isso muda o que gera alerta.

| Aba | O que tem |
|---|---|
| **Mapa** (P) | Corte do silo com cada cabo e ponto colorido; nível do grão; ponto mais quente; tocar num ponto abre o histórico dele |
| **Histórico** (P) | Temperatura, CO₂, ar de dentro e de fora; 24 h, 7, 30, 90 dias, safra; marcas de aeração e expurgo |
| **Grão** (V) | Lote, safra, entrada e saída, umidade anotada, dias armazenado |
| **Aeração** (V) | Ligar agora, esperar ou não precisa, com o motivo; próximas janelas; registro de quando rodou |
| **Diário** (V) | Alertas, ações, amostragens (inseto, mofo, umidade), expurgo, manutenção, fotos |

### 4. Alertas (P)
Lista e detalhe na mesma tela: no computador lado a lado, no celular um abre sobre o outro.

- Lista: **Abertos · Em tratamento · Resolvidos**, com nível, silo, problema, tempo e quem está cuidando.
- Detalhe: o que aconteceu, ponto no mapa, gráfico, **o que fazer** e o que não fazer (ex.: não entrar no silo).
- Botões: **Vi**, **Vou cuidar**, **Resolvido** (com o que foi feito).
- **Se ninguém responder:** liga e passa para a próxima pessoa (P).
- Silenciar pede motivo e prazo (V).

Os tipos de alerta, limites e prazos estão em [regras de alerta](12-regras-de-alerta.md).

### 5. Relatórios (registro semanal P; o resto V)
- Registro semanal de temperatura, **mostrando as semanas sem dado**. No piloto (PROPOSTA): a leitura de cada ponto mais próxima de segunda às 7h, na tela e impressa pelo navegador.
- Relatório do silo, do lote e de alertas com o que foi feito.
- Resumo da safra: problemas avisados e o que foi feito.
- PDF e planilha; envio automático ao responsável técnico.

### 6. Equipamentos e ajuda (P)
- Central, cabos e sensores: situação, último sinal, onde está (P).
- Botão de WhatsApp (P).
- Número de série, instalação, garantia (V).
- Abrir e acompanhar chamado; guias, perguntas comuns, segurança no silo, manuais (V).

### 7. Configurações
- Fazenda e silos: formato, diâmetro, altura, capacidade, fabricante, grão (P).
- **2 ou 3 contatos por silo, em ordem**, por onde e em que horário; botão de testar (P).
- Limites por grão, com quem mudou e quando (P).
- **Acesso de leitura para o responsável técnico** (P).
- Demais usuários e perfis (V). Assinatura e notas (V). Baixar ou apagar dados (no piloto, por e-mail).

---

## Nossa equipe

### 8. Operação (P)
- Clientes ordenados pelo problema: silo crítico, central sem sinal, aviso não entregue.
- Fila de chamados com prazo e responsável (V; no piloto, WhatsApp).

### 9. Cliente (V)
- Fazendas, silos, equipamentos (série, garantia, versão), contrato, situação da cobrança e histórico.
- Ver como o cliente vê, com registro de quem viu.
- No piloto, a ficha é a própria linha da tela 8.

### 10. Instalações (V; mapa e teste são P)
- Pedido vindo do site (hoje chega só pelo WhatsApp) → levantamento → orçamento → kit → envio → instalação → entrega.
- Checklist no celular com fotos, funcionando sem internet.
- **Mapear cabos e pontos:** confirmar qual leitura é de qual posição (P).
- **Teste final:** leituras chegando e aviso recebido (P).

---

## O que entra no piloto

| Entra | Fica no papel ou depois |
|---|---|
| Entrar, Início, Silo (mapa e histórico) | Grãos, recomendação de aeração, diário |
| Alertas com escalonamento e ligação | Silenciar, chamados no sistema |
| Contatos, limites, acesso do responsável técnico | Vários perfis, assinatura |
| Situação dos equipamentos | Estoque e garantia |
| Registro semanal | Outros relatórios |
| Operação, mapa de cabos, teste de aviso | Orçamento, envio e cobrança no sistema |

## Funciona por trás, sem tela (P)

- A central guarda as leituras sem internet e envia depois.
- Vigiar o nosso próprio sistema e chamar a equipe.
- Conferir se o aviso crítico foi entregue.
- Recusar leitura impossível antes de gerar alerta de temperatura.
- Cópia de segurança com teste de restauração.

## O que o sistema precisa guardar

Fazenda e silo (medidas, estado, nível) · central, cabo, ponto · leituras com hora da medição e de chegada · grão e lote · alerta, envio, quem viu, o que foi feito · aeração, expurgo, manutenção · usuários e contatos · pedido, instalação, assinatura, chamado. Detalhe em [parte técnica](13-tecnico.md).

## O que vimos nas plataformas atuais

| Fonte | Ideia que aproveitamos |
|---|---|
| [Bin-Sense](https://www.binsense.com/bin-sense-mobile-app-features/) [lido] | Cor por temperatura em cada cabo; nível do grão ajustável |
| [GSI GrainVue](https://www.grainsystems.com/na/en/products/grain-management/grainvue/) [lido] | CO₂ e modos de aeração |
| [AGI BinManager](https://www.aggrowth.com/en-us/farm-brands-overview/Bin-Monitoring/binmanager) [lido] | Clima de fora para decidir a aeração |
| [Procer Ceres](https://procer.com.br/software-ceres) [lido] | Estoque, clima, relatórios |
| [Centaur](https://centaur.ag/br/faq/) [lido] | CO₂ comparado com o padrão do silo |
| [AgroLog](https://www.agrolog.io/news/grain-management-with-agrolog-manager) [lido] | Histórico e alerta de condensação |
| [Samsara](https://kb.samsara.com/hc/en-us/articles/4408735637005-View-Alerts-in-the-Samsara-Fleet-App) [busca] | Alertas como caixa de entrada |
| [Cansaço de alerta](https://upticknow.com/blog/reduce-alert-fatigue-monitoring-systems-2026.html) [busca] | Poucos níveis; silenciar com motivo e prazo |

## Deixar para depois

- Cooperativa com grão de vários donos: é quase outro produto.
- Assistente de IA, silo em 3D, mapa da fazenda, comparar safras, link para seguradora.
- Aeração automática, medição de volume, prazo seguro de armazenagem, valor do grão em risco.
- **Não fazer:** muitos gráficos no Início e índice de "qualidade" sem sensor que meça.
- Quando a tela Silo existir, **apagar as telas Sensores e Grãos** de hoje.
