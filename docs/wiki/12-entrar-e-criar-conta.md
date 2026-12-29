# Entrar e criar conta

São as telas de entrada da plataforma: entrar com e-mail e senha, recuperar a senha esquecida e criar uma conta nova.
Esta página também explica o que acontece no primeiro acesso, para onde cada pessoa é levada depois de entrar e como a sessão funciona.

## Como chegar

| Caminho | Onde fica |
|---|---|
| Site | Botão **Entrar**, no menu de cima. Veja [Site](14-site.md) |
| Endereço de entrada | `/login` |
| Endereço de recuperação de senha | `/login?modo=recuperar` |
| Endereço de criação de conta | `/register` |
| Tentar abrir a plataforma sem ter entrado | Qualquer endereço que começa com `/dashboard` ou `/admin` leva para `/login` |
| Sair da plataforma | O botão **Sair** leva de volta para `/login` |
| E-mail de convite | O botão **Entrar na fazenda** do e-mail leva para `/register` |
| Página não encontrada | O botão **Entrar na plataforma** leva para `/dashboard`, que pede a entrada |

![Tela de entrada no computador](img/landing-computador-07-login.webp)

## O desenho das três telas

Entrar, recuperar senha e criar conta usam o mesmo desenho do site: o menu em cima e um quadro grande com a foto de um lado e o formulário do outro.

### Menu de cima

É o mesmo menu do site.

| Botão ou controle | O que faz |
|---|---|
| **AgroMonitor** (logo) | Volta para o começo do site |
| **Início** | Volta para o site, na parte inicial |
| **Equipamento** | Volta para o site, na parte do kit |
| **Quem somos** | Volta para o site, na parte sobre a empresa |
| **Planos** | Volta para o site, na parte de contratação |
| **Entrar** | Abre a tela de entrada. Fica marcado nas três telas desta página |
| **Pedir orçamento** | Volta para o site, na parte de contato |
| Botão de menu (**Abrir menu** e **Fechar menu**) | Só em tela estreita. Abre e fecha a gaveta com os mesmos links. A tecla Esc também fecha |

### Quadro de avisos com foto

Do lado da foto passa um aviso curto por vez, com título, texto e a fonte. Cada aviso fica cerca de 9 segundos e dá lugar ao próximo. Com o mouse em cima ou com o foco do teclado no quadro, a contagem para.

| Aviso | Texto | Fonte citada |
|---|---|---|
| **O silo no seu celular** | Temperatura do grão, histórico e aviso no WhatsApp quando passa do limite. | AgroMonitor |
| **Nunca entre sozinho no silo** | Só com o silo parado, em duas pessoas e com uma delas do lado de fora. | NR-31, 31.13.6 e 31.13.7 |
| **Grão seco se conserva melhor** | Para armazenar, soja até 13% de umidade e milho em 13% ou menos, a 25 °C. | Embrapa |
| **Iguale a temperatura da massa** | A aeração resfria o grão quente e evita que a umidade migre. | Embrapa |
| **Leia as temperaturas toda semana** | Na certificação, as leituras são registradas pelo menos uma vez por semana. | IN MAPA 29/2011 |

| Botão ou controle | O que faz |
|---|---|
| Tracinhos embaixo do aviso (**Escolher aviso**) | Um tracinho por aviso. Clicar em um mostra aquele aviso na hora. O tracinho do aviso atual vai enchendo, como um relógio |

### O que os campos têm em comum

| Controle | O que faz |
|---|---|
| Botão do olho (**Mostrar senha** e **Ocultar senha**) | Fica dentro do campo de senha. Mostra o que foi digitado ou volta a esconder |
| Aviso **Caps Lock ligado** | Aparece embaixo do campo de senha quando a tecla Caps Lock está ligada. Some quando o campo perde o foco |
| Linha de mensagem | Fica acima do botão principal. Mostra o erro em vermelho ou a confirmação em verde. O campo com erro ganha borda vermelha e recebe o cursor |
| Botão principal | Enquanto envia, fica desligado e mostra uma rodinha com o texto de espera |

A mensagem de erro some assim que a pessoa volta a digitar.

## Entrar

Endereço: `/login`. Etiqueta **Entrar**, título **Entre na sua conta** e a frase **Acompanhe a temperatura dos seus silos de onde estiver.**

| Campo | O que é | Regras |
|---|---|---|
| **E-mail** | E-mail da conta. O cursor já começa aqui | Precisa ter formato de e-mail. Erro **Digite um e-mail válido.** |
| **Senha** | Senha da conta | Obrigatória. Erro **Digite a sua senha.** Com menos de 6 caracteres: **Senha deve ter pelo menos 6 caracteres** |

| Botão ou controle | O que faz |
|---|---|
| **Entrar** | Confere os campos e tenta entrar. Enquanto espera, mostra **Entrando…**. A tecla Enter faz o mesmo |
| **Esqueci a senha** | Fica ao lado do nome do campo Senha. Abre a recuperação de senha, levando o e-mail já digitado |
| **Ver a plataforma com dados de exemplo** | Só aparece quando a plataforma está sem banco. Veja abaixo |
| **Criar conta** | Na frase **Ainda não tem conta?** Abre a criação de conta |

Quando dá certo, a pessoa é levada para `/dashboard`.

### Mensagens de erro ao entrar

| Mensagem | Quando aparece |
|---|---|
| **Digite um e-mail válido.** | O e-mail está vazio ou sem formato de e-mail |
| **Digite a sua senha.** | A senha está vazia |
| **Senha deve ter pelo menos 6 caracteres** | A senha tem menos de 6 caracteres |
| **E-mail ou senha errados.** | O banco não reconheceu o par e-mail e senha |
| **Confirme o e-mail que mandamos antes de entrar.** | A conta existe, mas o e-mail ainda não foi confirmado |
| **Muitas tentativas. Espere um pouco e tente de novo.** | O banco limitou as tentativas |
| **Sem conexão. Confira a internet e tente de novo.** | Faltou rede |
| **Não deu para entrar agora. Tente de novo em instantes.** | Qualquer outro erro |

### Sem banco: a entrada de demonstração

Quando a plataforma está publicada sem banco de dados (modo exemplo), a entrada é de demonstração:

- Qualquer e-mail com formato válido e qualquer senha com 6 caracteres ou mais entram.
- A senha não é conferida nem guardada. O navegador guarda só o e-mail, para a pessoa continuar dentro ao recarregar a página.
- Todos veem a mesma Fazenda Santa Luzia de exemplo, com os Silos A a F, e o que mudarem fica só naquele navegador.

### Ver a plataforma com dados de exemplo

O botão aparece embaixo do botão **Entrar**, depois da palavra **ou**, e só existe no modo exemplo. Com o banco ligado ele não aparece.

O que ele faz: entra de uma vez com a conta de demonstração, sem a pessoa digitar nada, e abre `/dashboard` com a fazenda de exemplo. Enquanto entra, o botão mostra uma rodinha.

## Esqueci a senha

Endereço: `/login?modo=recuperar`. Etiqueta **Recuperar senha** e título **Esqueceu a senha?** A frase de apoio explica que um link vai para o e-mail e que nele a pessoa escolhe uma senha nova.

| Campo | O que é | Regras |
|---|---|---|
| **E-mail** | E-mail da conta. Já vem com o que foi digitado na tela de entrada | Formato de e-mail. Erro **Digite o e-mail da sua conta.** |

| Botão ou controle | O que faz |
|---|---|
| **Mandar o link** | Pede o envio do link de troca de senha. Enquanto espera, mostra **Enviando…** |
| **Voltar para entrar** | Na frase **Lembrou?** Volta para a tela de entrada |

### Passo a passo da recuperação

1. Na tela de entrada, clique em **Esqueci a senha**.
2. Confira o e-mail e clique em **Mandar o link**.
3. Aparece em verde: **Link enviado para (e-mail). Abra o e-mail e escolha a senha nova.**
4. Abra o e-mail e clique no link.
5. O link traz de volta para a plataforma, no endereço `/login`, já com a sessão iniciada.
6. Abra a plataforma (`/dashboard`), vá em Configurações, aba **Conta**, e clique em **Trocar senha**. A janela pede a senha nova duas vezes e não pede a antiga. Veja [Configurações](11-configuracoes.md).

### O e-mail que chega

O e-mail de recuperação é mandado pelo serviço de contas do banco (Supabase), não pelos modelos de e-mail da plataforma. Por isso ele não aparece na lista de e-mails de Configurações. O link dele aponta para o endereço `/login` do mesmo site em que o pedido foi feito.

O código não tem uma tela própria de "nova senha". Por isso a troca é feita em Configurações, como no passo 6.

### Mensagens da recuperação

| Mensagem | Quando aparece |
|---|---|
| **Digite o e-mail da sua conta.** | O e-mail está vazio ou sem formato de e-mail |
| **Link enviado para (e-mail). Abra o e-mail e escolha a senha nova.** | O pedido foi aceito |
| **Não deu para mandar o link agora. Tente de novo em instantes.** | O banco recusou ou não respondeu |
| **Sem conexão com o banco.** | Faltou rede |
| **Modo exemplo: qualquer senha com 6 letras ou mais entra. Com o banco ligado, o link chega no seu e-mail.** | A plataforma está sem banco. Nenhum e-mail é mandado |

## Criar conta

Endereço: `/register`. Etiqueta **Criar conta**, título **Crie a sua conta** e a frase **Só precisa de e-mail e senha. A fazenda e os silos você cadastra lá dentro.**

![Tela de criar conta no computador](img/landing-computador-08-cadastro.webp)

| Campo | O que é | Regras |
|---|---|---|
| **E-mail** | E-mail que vai ser a conta | Formato de e-mail. Erro **Digite um e-mail válido.** |
| **Senha** | Senha nova | Pelo menos 6 caracteres. Erro **A senha precisa de pelo menos 6 caracteres.** |

Não há campo de nome, de telefone nem de fazenda. A fazenda e os silos se cadastram depois, em [Configurações](11-configuracoes.md).

### Regra e medidor da senha

A única exigência é ter 6 caracteres ou mais. Embaixo do campo, três barrinhas mostram a força da senha enquanto a pessoa digita:

| Barras acesas | Texto ao lado | Quando |
|---|---|---|
| Nenhuma | **Pelo menos 6 caracteres** | Campo vazio |
| Nenhuma | **Faltam (número)** | Menos de 6 caracteres. O número é quantos faltam |
| 1 | **Senha aceita** | 6 caracteres ou mais |
| 2 | **Senha boa** | Além disso, tem 10 caracteres ou mais, ou mistura número com letra ou símbolo |
| 3 | **Senha forte** | Tem 10 caracteres ou mais e mistura número com letra ou símbolo |

O medidor é só um guia. Uma senha com uma barra já é aceita.

### Aceite dos termos

Embaixo do botão está a frase **Ao criar a conta você aceita os termos de uso e a política de privacidade.** O trecho final é um link para a página legal (`/legal`). Não há caixa para marcar: o aceite acontece ao clicar em **Criar conta**.

| Botão ou controle | O que faz |
|---|---|
| **Criar conta** | Confere os campos e cria a conta. Enquanto espera, mostra **Criando…** |
| **termos de uso e a política de privacidade** | Abre a página legal |
| **Entrar** | Na frase **Já tem conta?** Abre a tela de entrada |

### O que acontece ao criar

- Deu certo e o banco não exige confirmação de e-mail: a pessoa já entra e é levada para `/dashboard`.
- Deu certo e o banco exige confirmação de e-mail: aparece **Conta criada. Confirme o e-mail que mandamos para (e-mail) e depois entre.** A pessoa abre o e-mail, confirma e volta para a tela de entrada. Quem tenta entrar antes recebe **Confirme o e-mail que mandamos antes de entrar.**
- Sem banco (modo exemplo): nenhuma conta é criada de verdade. A pessoa entra na demonstração com o e-mail digitado.

Não foi achado no código o envio do e-mail de boas-vindas ao criar a conta. O modelo existe, mas só aparece na prévia de Configurações.

A confirmação por e-mail é uma opção do projeto do banco. No banco local de desenvolvimento ela vem desligada. Na nuvem, quem liga ou desliga é o dono do projeto, no painel do Supabase.

### Mensagens de erro ao criar conta

| Mensagem | Quando aparece |
|---|---|
| **Digite um e-mail válido.** | E-mail vazio, sem formato, ou recusado pelo banco |
| **A senha precisa de pelo menos 6 caracteres.** | Senha curta |
| **Esse e-mail já tem conta. Entre com a senha.** | Já existe conta com esse e-mail |
| **Senha deve ter pelo menos 6 caracteres.** | O banco recusou a senha por ser fraca ou curta |
| **Muitas tentativas. Espere um pouco e tente de novo.** | O banco limitou as tentativas |
| **Sem conexão. Confira a internet e tente de novo.** | Faltou rede |
| **Não deu para entrar agora. Tente de novo em instantes.** | Qualquer outro erro |

## O que acontece no primeiro acesso

Vale para o banco ligado. Assim que a pessoa entra, a plataforma faz três coisas, nesta ordem:

1. **Confere se a pessoa é admin da plataforma.** Admin é quem cuida de todas as fazendas pela [Central de admin](13-central-de-admin.md).
2. **Aceita os convites pendentes.** Todo convite feito para o e-mail da pessoa vira participação ativa na fazenda de quem convidou, com o papel escolhido no convite. A comparação do e-mail não diferencia maiúsculas de minúsculas.
3. **Abre a fazenda.** A plataforma procura a primeira fazenda em que a pessoa é membro ativo. Havendo mais de uma, vale o vínculo mais antigo.
   - Achou: abre essa fazenda. É o caso de quem foi convidado.
   - Não achou: cria uma fazenda nova chamada **Minha fazenda**, com a pessoa no papel de dono, e abre.

O que a pessoa vê em cada caso:

| Quem | O que encontra |
|---|---|
| Conta nova, sem convite | A fazenda **Minha fazenda**, vazia, com a pessoa de dono. Nenhum dado de exemplo é copiado para ela. O Início mostra os primeiros passos: cadastrar o primeiro silo, dizer quem é avisado, ligar a central e conferir os limites. Veja [Início](02-inicio.md) |
| Conta nova, com convite | A fazenda de quem convidou, já com os silos e as configurações dela, no papel do convite (dono, funcionário ou nosso técnico). Nenhuma fazenda nova é criada |
| Conta antiga | A mesma fazenda de sempre |
| Admin da plataforma | Não ganha **Minha fazenda**. Veja a próxima seção |

Os papéis e o convite estão explicados na aba Equipe de [Configurações](11-configuracoes.md).

O código não tem, para o produtor, um botão de trocar de fazenda. Quem é membro de mais de uma abre sempre a do vínculo mais antigo.

Enquanto a fazenda abre, a plataforma mostra o esqueleto da tela, sem número de exemplo e sem aviso falso. Se o banco não responder, aparece o quadro **Não deu para abrir a fazenda**, com o motivo e o botão **Tentar de novo**, que recarrega a página.

No modo exemplo não há primeiro acesso de verdade: todo mundo cai na Fazenda Santa Luzia de exemplo.

## Para onde cada pessoa é levada depois de entrar

Depois de entrar ou criar a conta, todo mundo é mandado para `/dashboard`. É a rota protegida que decide o destino final.

| Quem entrou | Para onde vai |
|---|---|
| Produtor ou alguém da equipe (dono, funcionário, nosso técnico) | `/dashboard`, o [Início](02-inicio.md) da fazenda |
| Admin da plataforma, sem fazenda aberta | `/admin`, a [Central de admin](13-central-de-admin.md) |
| Admin da plataforma que escolheu uma fazenda na central | `/dashboard`, vendo a fazenda escolhida. Uma faixa no alto avisa **Você está vendo a (fazenda) como admin**, com o botão **Sair da fazenda**, que volta para a central |
| Qualquer pessoa, no modo exemplo | `/dashboard`, com a fazenda de exemplo. Não existe admin no modo exemplo |

Quem não é admin e tenta abrir `/admin` é mandado para `/dashboard`.

O admin que está dentro da plataforma chega à central pelo menu da conta (círculo com as iniciais), item **Central de admin**.

## Sessão e sair

| Assunto | Como funciona |
|---|---|
| Duração | A sessão fica guardada no navegador. Fechar a aba ou recarregar a página não tira a pessoa de dentro |
| Renovação | Com o banco ligado, a sessão é renovada sozinha enquanto a plataforma está em uso |
| Sessão vencida | Se o banco recusar a sessão, a barra de cima mostra **Sua sessão venceu. Entre de novo.** |
| Quem já entrou e abre `/login` | A tela de entrada aparece normalmente. Para voltar à plataforma, abra `/dashboard` |

Como sair:

| Botão ou controle | Onde fica |
|---|---|
| **Sair** | Menu da conta, no alto à direita (círculo com as iniciais, **Minha conta**) |
| **Sair** | Configurações, aba **Conta**, painel **Sua conta** |

Ao sair, a plataforma grava o que ainda estava esperando para ir ao banco, para de sincronizar a fazenda, encerra a sessão e leva para `/login`.

## Rotas protegidas

Rota protegida é a tela que só abre para quem entrou.

| Endereço | Quem abre |
|---|---|
| `/` (site), `/legal`, `/login`, `/register` | Qualquer pessoa |
| `/carga/(código)` | Qualquer pessoa com o link. É a [Área do motorista](07-area-do-motorista.md), sem conta |
| `/dashboard` e tudo dentro | Só quem entrou |
| `/admin` e tudo dentro | Só o admin da plataforma |

O que a rota protegida faz, na ordem:

1. Enquanto confere a sessão (e, com o banco ligado, se a pessoa é admin), mostra uma rodinha no centro da tela.
2. Quem não entrou é mandado para `/login`. O endereço que a pessoa tentou abrir não é guardado: depois de entrar ela cai em `/dashboard`.
3. Em `/admin`, quem não é admin é mandado para `/dashboard`.
4. Em `/dashboard`, o admin espera a rodinha enquanto a fazenda abre. Sem fazenda para abrir, é mandado para `/admin`.
5. Passou em tudo: a tela pedida aparece.

Um endereço que não existe mostra **Página não encontrada**, com os botões **Voltar ao site** e **Entrar na plataforma** (fora da plataforma) ou **Voltar ao início** e **Ir para o site** (dentro dela).

## Estados da tela

| Estado | O que aparece |
|---|---|
| Vazio | Os campos em branco, com os exemplos **voce@fazenda.com.br**, **Sua senha** e **Crie uma senha** escritos em cinza |
| Carregando | Botão principal desligado, com rodinha e o texto **Entrando…**, **Criando…** ou **Enviando…** |
| Erro | Mensagem vermelha acima do botão. O campo com problema ganha borda vermelha e recebe o cursor |
| Confirmação | Mensagem verde acima do botão, na recuperação de senha |
| Sem rede | **Sem conexão. Confira a internet e tente de novo.** |
| Conferindo a sessão | Rodinha no centro da tela, antes de a plataforma abrir |
| Sem permissão | Não há mensagem: quem não entrou vai para `/login` e quem não é admin vai para `/dashboard` |
| Modo exemplo | O botão **Ver a plataforma com dados de exemplo** aparece na tela de entrada |

## Quem pode fazer o quê

As telas de entrada são iguais para todos. O que muda é o que acontece depois.

| Quem | Pode criar conta | O que abre ao entrar |
|---|---|---|
| Produtor (dono) | Sim, sozinho, por `/register` | A própria fazenda |
| Funcionário | Sim, com o e-mail em que foi convidado | A fazenda de quem convidou, mexendo em tudo menos na equipe |
| Nosso técnico | Sim, com o e-mail em que foi convidado | A fazenda de quem convidou, só olhando e cuidando da central |
| Admin da plataforma | A conta vira admin por um comando no banco, não por esta tela. Veja [Central de admin](13-central-de-admin.md) | A Central de admin |
| Motorista | Não precisa de conta | Só a página da carga, pelo link que recebe |

Quem cria a conta com um e-mail diferente do convite não entra na fazenda de quem convidou: ganha uma **Minha fazenda** vazia.

## No celular e no tablet

![Tela de entrada no celular](img/landing-celular-07-login.webp)

- Em tela estreita e em tablet em pé, a foto com o aviso vira uma faixa no alto e o formulário vem embaixo, ocupando a largura toda.
- O título e o texto do aviso ficam menores.
- Os links do menu de cima vão para a gaveta, aberta pelo botão de menu.
- Os campos e os botões ficam um pouco mais baixos, para caber sem rolar.
- A frase **Ainda não tem conta?** (ou **Já tem conta?**) fica centralizada.
- Em aparelho de toque, a letra dos campos é maior, para o navegador não dar zoom ao tocar.
- Em notebook de tela baixa, título, campos e botões encolhem um pouco para tudo caber.
- Para quem pede menos movimento no aparelho, as fotos trocam sem animação e os avisos não passam sozinhos: a troca é pelos tracinhos.

## Por dentro

Arquivos principais:

| Arquivo | Papel |
|---|---|
| `src/pages/Login.tsx` | Tela de entrada, botão de demonstração e troca para a recuperação (`?modo=recuperar`) |
| `src/pages/Register.tsx` | Tela de criar conta e medidor de senha |
| `src/components/auth/Recover.tsx` | Recuperação de senha |
| `src/components/auth/AuthLayout.tsx` | O desenho comum: menu do site, formulário e quadro de avisos |
| `src/components/auth/AuthCard.tsx` | A caixa do formulário: título, campos, mensagem, botão e link para a outra tela |
| `src/components/auth/Field.tsx` | Campo com o olho da senha e o aviso de Caps Lock |
| `src/components/auth/Notices.tsx` e `photos.ts` | Os cinco avisos e as fotos |
| `src/components/auth/useAuthForm.ts` | Conferência dos campos, envio, erro e ida para `/dashboard` |
| `src/context/AuthContext.tsx` | Quem está logado, entrar, criar conta, sair e a checagem de admin |
| `src/components/ProtectedRoute.tsx` | A regra das rotas protegidas |
| `src/lib/backend/sync.ts` | Abre a fazenda ao entrar, aceita convites e cria **Minha fazenda** |
| `src/App.tsx` | As rotas |

De onde vêm os dados e o que é gravado:

- Com o banco ligado, entrar, criar conta, recuperar e trocar senha usam a autenticação do Supabase (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`). A sessão fica guardada no navegador pelo próprio cliente do Supabase, com renovação automática.
- Sem banco, o usuário de demonstração fica em `localStorage`, na chave `agromonitor_mock_user`, só com identificador e e-mail.
- Os convites são aceitos pela função do banco `claim_invites`, que liga as linhas de `farm_members` em situação "convidado" ao usuário que entrou.
- A fazenda nova é criada pela função do banco `create_farm`, que grava a fazenda em `farms` e a pessoa em `farm_members` como dono ativo.
- A checagem de admin usa a função do banco `is_admin`, que olha a tabela `admins`.
- A fazenda que o admin escolheu ver fica em `localStorage`, na chave `agromonitor_admin_farm`.
- As mensagens de erro do banco são traduzidas em `translateAuthError`, dentro de `AuthContext.tsx`.
- O link de recuperação é pedido com volta para `(endereço do site)/login`.
- Enquanto a pessoa está na tela de entrada, as telas da plataforma já vão sendo baixadas em segundo plano, para abrir mais rápido depois.
- As fotos do quadro de avisos são carregadas direto do Unsplash.

Mais sobre as tabelas e as funções em [Banco de dados](15-banco-de-dados.md).

[Voltar ao índice](Home.md)
