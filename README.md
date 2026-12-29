<div align="center">

<img src="public/favicon.svg" width="72" alt="">

# AgroMonitor

**O grão esquenta por dentro. Você fica sabendo.**

Monitoramento de grão armazenado: cabos medem a temperatura dentro do silo,<br>
a central envia as leituras e o produtor vê onde está o problema e o que fazer.

[**Abrir o site**](https://agromonitor.joaositta28.workers.dev) · [Ver o vídeo](docs/video/agromonitor.mp4) · [Wiki: cada tela e cada botão](docs/wiki/Home.md) · [Rodar no computador](#rodar-no-computador)

![React](https://img.shields.io/badge/React_18-1f7a4d?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-1f7a4d?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-1f7a4d?logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-1f7a4d?logo=threedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-1f7a4d?logo=supabase&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-1f7a4d?logo=cloudflareworkers&logoColor=white)

<a href="docs/video/agromonitor.mp4"><img src="docs/video/previa.webp" width="860" alt="Prévia animada: o site, o mapa do silo, a expedição e a central de admin"></a>

<sub>Clique na prévia para abrir o vídeo completo, com narração. Todos os dados das telas são simulados.</sub>

</div>

## O problema

Um foco de calor nasce no meio da massa de grão, onde ninguém vê. Quando o cheiro ou o mofo aparecem, parte da carga já se perdeu. O AgroMonitor mostra a temperatura ponto a ponto, avisa quando ela sobe e junta no mesmo lugar o que vem depois: aeração, estoque, cargas e contratos.

## As telas

### Dentro do silo

Cada quadrado é um sensor no lugar em que ele está no cabo. O ponto mais quente vem marcado, com a curva dos últimos dias e o que fazer.

<img src="docs/imagens/silo-mapa.webp" alt="Mapa de temperatura do Silo D, com o foco de calor no cabo Centro a 3 metros">

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/inicio.webp" alt="Início, com os seis silos e o que fazer agora"><br><b>Início.</b> O silo que precisa de alguém aparece primeiro.</td>
    <td width="50%"><img src="docs/imagens/alertas.webp" alt="Lista de alertas com o primeiro aberto"><br><b>Alertas.</b> Onde fica, desde quando e quem está cuidando.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/historico.webp" alt="Gráficos de temperatura, umidade e CO₂"><br><b>Histórico.</b> Temperatura, umidade e CO₂, com a aeração marcada.</td>
    <td><img src="docs/imagens/expedicao-rota.webp" alt="Mapa com os caminhões na estrada e os contratos ao lado"><br><b>Expedição.</b> Cargas, contratos, motoristas e o caminhão no mapa.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/calendario.webp" alt="Calendário do mês com vistorias, aeração e cargas"><br><b>Calendário.</b> Vistoria, aeração, expurgo e cargas no mesmo mês.</td>
    <td><img src="docs/imagens/relatorios.webp" alt="Relatório mensal por silo"><br><b>Relatórios.</b> O mês por silo, em PDF, para o agrônomo.</td>
  </tr>
</table>

### No celular

<table>
  <tr>
    <td width="25%"><img src="docs/imagens/celular-inicio.webp" alt="Início no celular"></td>
    <td width="25%"><img src="docs/imagens/celular-alertas.webp" alt="Alertas no celular"></td>
    <td width="25%"><img src="docs/imagens/celular-contratos.webp" alt="Contratos no celular"></td>
    <td width="25%"><img src="docs/imagens/celular-motorista.webp" alt="Área do motorista no celular"></td>
  </tr>
  <tr>
    <td align="center">Início</td>
    <td align="center">Alertas</td>
    <td align="center">Contratos</td>
    <td align="center">Área do motorista</td>
  </tr>
</table>

O motorista não precisa de conta: recebe um link da carga, marca cada etapa e, se permitir, manda a posição do caminhão.

### Central de admin

Quem presta o serviço vê todos os clientes: qual central parou de falar, quais avisos estão abertos, que e-mails saíram. Dá para abrir a fazenda e ver exatamente o que o cliente vê.

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/admin-visao-geral.webp" alt="Visão geral da central de admin"></td>
    <td width="50%"><img src="docs/imagens/admin-fazendas.webp" alt="Lista de fazendas da central de admin"></td>
  </tr>
</table>

### O site

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/site-abertura.webp" alt="Abertura do site"></td>
    <td width="50%"><img src="docs/imagens/site-por-dentro.webp" alt="Silo em 3D aberto, com os cabos dentro do grão"></td>
  </tr>
</table>

## Documentação

A [wiki](docs/wiki/Home.md) explica o AgroMonitor tela por tela: para que serve cada uma, o que faz cada botão e de onde vem cada número. Tem também a parte técnica.

| Para quem usa | Para quem mexe no código |
| --- | --- |
| [Início](docs/wiki/02-inicio.md) · [Silo](docs/wiki/03-silo.md) · [Alertas](docs/wiki/04-alertas.md) | [Banco de dados](docs/wiki/15-banco-de-dados.md) |
| [Estoque](docs/wiki/05-estoque.md) · [Expedição](docs/wiki/06-expedicao.md) · [Área do motorista](docs/wiki/07-area-do-motorista.md) | [Servidor e central](docs/wiki/16-servidor-e-central.md) |
| [Calendário](docs/wiki/08-calendario.md) · [Relatórios](docs/wiki/09-relatorios.md) · [Equipamentos](docs/wiki/10-equipamentos.md) | [Regras de aviso](docs/wiki/17-regras-de-aviso.md) |
| [Configurações](docs/wiki/11-configuracoes.md) · [Central de admin](docs/wiki/13-central-de-admin.md) | [Código e comandos](docs/wiki/18-codigo-e-comandos.md) · [Ligar o banco](docs/banco.md) |

## Como funciona

```mermaid
flowchart LR
  A[Cabos e sensores<br>no silo] --> B[Central]
  B -->|POST com a chave do silo| C[Função ingest]
  C --> D[(Postgres<br>Supabase)]
  D -->|tempo real| E[Plataforma]
  D --> F[Função notify]
  F -->|e-mail, WhatsApp, ligação| G[Quem cuida do silo]
  E --> H[Área do motorista]
```

- **Cada fazenda só enxerga o que é dela.** As regras ficam no banco (RLS), não na tela.
- **Com o banco ligado, a tela não inventa número.** Sem leitura, ela diz que não há leitura.
- **Várias pessoas ao mesmo tempo.** O que um muda aparece na hora para os outros.

## Tecnologias

| Parte | O que usa |
| --- | --- |
| Interface | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Gráficos, mapa e 3D | SVG próprio, Recharts, Leaflet, Three.js (React Three Fiber) |
| Banco e login | Supabase: Postgres, RLS, Realtime, Auth |
| Servidor | Edge Functions (Deno): `ingest`, `notify`, `send-email`, `admin` |
| Relatórios | jsPDF |
| Publicação | Cloudflare Workers, a cada envio para o `main` |
| Testes | Vitest |

## Rodar no computador

Precisa do Node 20 ou mais novo.

```bash
git clone https://github.com/victorsitta/AgroMonitor.git
cd AgroMonitor
npm install
npm run dev
```

Sem banco, a plataforma abre com uma fazenda de exemplo guardada no navegador. Para usar com banco, login e tempo real, no computador ou na nuvem, siga [docs/banco.md](docs/banco.md).

| Comando | O que faz |
| --- | --- |
| `npm run dev` | abre em modo de desenvolvimento |
| `npm run build` | monta a versão de publicação em `dist/` |
| `npm test` | roda os testes |
| `npm run db:start` | sobe o Supabase local no Docker, com a fazenda de exemplo |
| `npm run db:colar` | gera o SQL e as funções prontos para colar no painel do Supabase |

## Pastas

```
src/
  pages/              uma tela por arquivo (admin/ tem as da central)
  components/         peças das telas, separadas por assunto
  lib/                regras do silo, avisos, estoque e ligação com o banco
  data/               a fazenda de exemplo
supabase/
  0N_*.sql            tabelas, regras de acesso, consultas e dados de exemplo
  functions/          as quatro funções do servidor
  colar/              tudo pronto para colar no painel, com passo a passo
docs/                 wiki, guia do banco, imagens e vídeo
plano/                planejamento do produto
```

## Em que pé está

- **Funciona:** site, plataforma, central de admin, área do motorista, banco com regras de acesso, recebimento de leituras e uma central simulada que alimenta a fazenda de exemplo.
- **Depende de chave de fora:** e-mail (Resend), WhatsApp e ligação. Sem elas, o envio fica registrado como simulado.
- **Falta:** os limites de temperatura são uma proposta e ainda serão validados por agrônomo. O programa da central (firmware) não está neste repositório.
