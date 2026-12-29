/**
 * Suporte à mão em toda tela: abre uma gaveta com WhatsApp e e-mail, com a mensagem já começada
 * (fazenda, e o silo com a situação quando a tela é de um silo).
 */
import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { LifeBuoy, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { WHATSAPP, WHATSAPP_LABEL } from "@/components/landing/company";
import { useBackendStatus } from "@/lib/backend/status";
import { useSettings } from "@/lib/settingsStore";
import { LEVEL_LABEL } from "@/lib/siloRules";
import { useSiloItems } from "@/lib/siloStore";
import { cn } from "@/lib/utils";

/** TROCAR ANTES DE PUBLICAR: endereço de exemplo do suporte. */
export const SUPPORT_EMAIL = "suporte@agromonitor.com.br";

/** o texto que já vai pronto na mensagem, para o suporte saber de quem e de qual silo se trata */
function useSupportMessage() {
  const { pathname } = useLocation();
  const { farm } = useSettings();
  const backend = useBackendStatus();
  const [now] = useState(() => Date.now());
  const items = useSiloItems(now);
  const siloId = pathname.match(/^\/dashboard\/silos\/([^/]+)/)?.[1];
  const item = siloId ? items.find((i) => i.silo.id === siloId) : undefined;
  const lines = [`Olá! Sou da ${backend.farmName ?? farm.name}${farm.city ? ` (${farm.city}/${farm.state})` : ""}.`];
  if (item) {
    const situation = item.situation === "vazio" ? "vazio" : item.situation === "sem-medicao" ? "sem medição" : LEVEL_LABEL[item.situation].toLowerCase();
    const hot = item.evaluation.hottest ? `, ponto mais quente ${item.evaluation.hottest.value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} °C` : "";
    lines.push(`Estou vendo o ${item.silo.name} (${item.silo.grain}, ${situation}${hot}).`);
  }
  lines.push(backend.mode === "ao-vivo" ? "Preciso de ajuda com: " : "Ainda estou com os dados de exemplo. Preciso de ajuda com: ");
  return { text: lines.join(" "), silo: item?.silo.name };
}

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SupportSheet({ open, onOpenChange }: SheetProps) {
  const { text, silo } = useSupportMessage();
  const whatsapp = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : undefined;
  const mail = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Suporte AgroMonitor${silo ? ` · ${silo}` : ""}`)}&body=${encodeURIComponent(text)}`;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="app w-full sm:max-w-md">
        <SheetHeader className="border-b-2 border-primary pb-2 text-left">
          <SheetTitle className="flex items-center gap-2 text-base">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-primary/10 text-primary">
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
            </span>
            Suporte
          </SheetTitle>
          <SheetDescription>Fale com a gente. A mensagem já vai com o nome da fazenda{silo ? " e do silo" : ""}, para achar rápido.</SheetDescription>
        </SheetHeader>
        <div className="mt-3 space-y-3 text-sm">
          <p className="rounded-md border border-primary/25 bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">{text}…</p>
          <div className="flex flex-col gap-2">
            {whatsapp ? (
              <Button className="h-9 justify-start" asChild>
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  <MessageCircle /> Falar no WhatsApp <span className="ml-auto text-xs font-normal opacity-80">{WHATSAPP_LABEL}</span>
                </a>
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">WhatsApp do suporte ainda não configurado.</p>
            )}
            <Button variant="outline" className="h-9 justify-start hover:bg-primary/10 hover:text-foreground" asChild>
              <a href={mail}>
                <Mail /> Mandar e-mail <span className="ml-auto truncate text-xs font-normal text-muted-foreground">{SUPPORT_EMAIL}</span>
              </a>
            </Button>
          </div>
          <p className="border-t-2 border-primary/35 pt-3 text-xs text-muted-foreground">Um aviso de grão esquentando não espera o suporte: siga o que a tela de Alertas manda fazer e confira o silo por outro meio.</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface ButtonProps {
  className?: string;
  children?: ReactNode;
  /** só o ícone (barra lateral recolhida); o nome vai no title */
  iconOnly?: boolean;
}

/** o botão do rodapé do menu lateral */
const SupportButton = ({ className, children, iconOnly }: ButtonProps) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={iconOnly ? "Suporte" : undefined}
        aria-label={iconOnly ? "Suporte" : undefined}
        className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60", className)}
      >
        <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden />
        {!iconOnly && (children ?? "Suporte")}
      </button>
      <SupportSheet open={open} onOpenChange={setOpen} />
    </>
  );
};

export default SupportButton;
