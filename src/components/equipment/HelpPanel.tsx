/** o que o produtor precisa saber de segurança e do equipamento, em poucas linhas */
import { LifeBuoy, MessageCircle } from "lucide-react";
import Panel from "@/components/silo/Panel";
import { WHATSAPP, WHATSAPP_LABEL } from "@/components/landing/company";
import { Button } from "@/components/ui/button";

const BLOCKS: { title: string; lines: string[] }[] = [
  {
    title: "Segurança no silo",
    lines: ["Nunca entre com o grão em movimento ou em expurgo.", "Avise alguém antes de subir e nunca suba sozinho.", "Não ligue a aeração durante o expurgo: espalha o gás.", "Crosta na superfície pode esconder um vazio embaixo."],
  },
  {
    title: "Quando a central não envia",
    lines: ["Veja se a central está ligada e a tomada tem energia.", "Confira a antena e o sinal no painel da central.", "Reinicie pela chave e espere 15 min.", "Se seguir sem contato, chame o suporte."],
  },
  {
    title: "Como funciona a instalação",
    lines: ["Cabos com sensores ficam dentro do silo, do fundo ao topo.", "O módulo do silo fica na parede, por fora, e recebe os cabos.", "A central fica no galpão e manda tudo para a nuvem.", "Nossa equipe instala, testa e deixa funcionando."],
  },
];

const HelpPanel = () => (
  <Panel icon={LifeBuoy} title="Ajuda e segurança" bodyClassName="">
    <div className="grid divide-y-2 divide-primary/35 md:grid-cols-3 md:divide-x-2 md:divide-y-0">
      {BLOCKS.map((b) => (
        <section key={b.title} className="p-3">
          <h3 className="text-sm font-semibold">{b.title}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">
            {b.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
    <div className="flex flex-wrap items-center gap-2 border-t-2 border-primary/35 p-3 text-sm">
      <span className="text-muted-foreground">Qualquer dúvida com o equipamento, fale com a gente:</span>
      <Button asChild size="sm" className="h-8">
        <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
          <MessageCircle /> WhatsApp {WHATSAPP_LABEL}
        </a>
      </Button>
    </div>
  </Panel>
);

export default HelpPanel;
