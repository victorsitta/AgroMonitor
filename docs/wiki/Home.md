# Wiki do AgroMonitor

Aqui está o AgroMonitor explicado tela por tela: para que serve cada uma, o que faz cada botão e de onde vem cada número. No fim, a parte técnica: banco, servidor, regras de aviso e código.

![Mapa de temperatura de um silo com foco de calor](img/plataforma-computador-02-silo-mapa.webp)

## Por onde começar

| Você quer | Leia |
| --- | --- |
| Entender o produto em cinco minutos | [Início](02-inicio.md), [Silo](03-silo.md) e [Alertas](04-alertas.md) |
| Usar no dia a dia da fazenda | As páginas de "A plataforma", na ordem |
| Acompanhar os clientes | [Central de admin](13-central-de-admin.md) |
| Ligar uma central de verdade | [Servidor e central](16-servidor-e-central.md) e o [guia do banco](../banco.md) |
| Mexer no código | [Código e comandos](18-codigo-e-comandos.md) e [Banco de dados](15-banco-de-dados.md) |

## O site

| Página | O que tem |
| --- | --- |
| [Site de apresentação](14-site.md) | O menu, a história do silo em 3D, a conta de pontos, os preços e o pedido de orçamento |
| [Entrar e criar conta](12-entrar-e-criar-conta.md) | Entrar, criar conta, recuperar senha e o que acontece no primeiro acesso |

## A plataforma

| Página | O que tem |
| --- | --- |
| [Navegação](01-navegacao.md) | Menu, busca (Ctrl K), sininho, conta e a barra do celular |
| [Início](02-inicio.md) | O resumo da fazenda, os silos e o que fazer agora |
| [Silo](03-silo.md) | Mapa de temperatura, histórico, aeração e diário |
| [Alertas](04-alertas.md) | Os avisos, quem está cuidando e quem é avisado |
| [Estoque](05-estoque.md) | Quanto há em cada silo, entradas, saídas e quebra |
| [Expedição](06-expedicao.md) | Cargas, contratos, motoristas e o mapa da rota |
| [Área do motorista](07-area-do-motorista.md) | O link que o motorista recebe e o que ele marca |
| [Calendário](08-calendario.md) | Vistoria, aeração, expurgo, manutenção e cargas |
| [Relatórios](09-relatorios.md) | O mês por silo, a semana e as atividades, com PDF |
| [Equipamentos](10-equipamentos.md) | A central, os módulos e os sensores |
| [Configurações](11-configuracoes.md) | Fazenda, silos, contatos, e-mails, limites, central, equipe e conta |

## Para quem presta o serviço

| Página | O que tem |
| --- | --- |
| [Central de admin](13-central-de-admin.md) | Todas as fazendas, centrais, avisos, e-mails, usuários e o sistema |

## Por dentro

| Página | O que tem |
| --- | --- |
| [Banco de dados](15-banco-de-dados.md) | Tabelas, regras de acesso, funções e a simulação |
| [Servidor e central](16-servidor-e-central.md) | As funções do servidor, o que a central envia e como a tela conversa com o banco |
| [Regras de aviso](17-regras-de-aviso.md) | Como o sistema decide o estado de um silo e quando avisa |
| [Código e comandos](18-codigo-e-comandos.md) | Pastas, rotas, comandos, testes e publicação |
| [Glossário](19-glossario.md) | As palavras da plataforma |

## Antes de ler

- **Os dados das imagens são simulados.** A Fazenda Santa Luzia e as outras fazendas, pessoas, placas e e-mails que aparecem são fictícios.
- **Os limites de temperatura e as regras de aviso são uma proposta.** Ainda serão validados por agrônomo.
- **Sem alerta não quer dizer seguro.** O sistema só fala do que os sensores medem. Se a central parou de enviar, não há aviso de temperatura.
- **Três papéis na fazenda.** O dono mexe em tudo e cuida da equipe. O funcionário mexe em tudo, menos na equipe. O técnico só olha e cuida da central.

[Voltar ao README](../../README.md)
