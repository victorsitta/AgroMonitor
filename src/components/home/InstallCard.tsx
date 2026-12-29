/** cartão discreto no Início, só no celular e só quando o navegador oferece instalar o app */
import { Download, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useInstallPrompt } from "@/lib/pwa";

const InstallCard = () => {
  const { canInstall, install } = useInstallPrompt();
  if (!canInstall) return null;
  const onInstall = async () => {
    const ok = await install();
    if (ok) toast.success("AgroMonitor instalado", { description: "Procure o ícone na tela inicial do celular." });
  };
  return (
    <div className="flex items-center gap-3 rounded-lg border border-primary/40 bg-card px-3 py-2 text-sm lg:hidden">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
        <Smartphone className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block leading-tight">Instalar no celular</b>
        <span className="text-xs text-muted-foreground">Abre direto, sem navegador, e guarda a última leitura.</span>
      </span>
      <Button size="sm" className="h-8" onClick={() => void onInstall()}>
        <Download /> Instalar
      </Button>
    </div>
  );
};

export default InstallCard;
