/**
 * Aviso de versão nova do aplicativo instalado: o service worker baixou a atualização e espera
 * o produtor aceitar (registro em modo "prompt"), para não trocar a tela no meio de uma leitura.
 */
import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Button } from "@/components/ui/button";

const HOUR = 60 * 60 * 1000;

const UpdatePrompt = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // confere de hora em hora se saiu versão nova, mesmo com o app aberto o dia todo
      if (registration) setInterval(() => void registration.update(), HOUR);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    toast("Pronto para abrir sem internet", { description: "A última leitura fica guardada neste aparelho." });
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady]);

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg border border-primary/40 border-l-4 border-l-primary bg-card p-3 text-sm shadow-lg lg:bottom-4 lg:left-auto lg:right-4 lg:mx-0 print:hidden"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        <b className="block leading-tight">Tem versão nova</b>
        <span className="text-xs text-muted-foreground">Atualize para pegar as melhorias. Leva um segundo.</span>
      </span>
      <Button size="sm" className="h-8" onClick={() => void updateServiceWorker(true)}>
        Atualizar
      </Button>
      <Button size="sm" variant="ghost" className="h-8 hover:bg-primary/10 hover:text-foreground" onClick={() => setNeedRefresh(false)}>
        Depois
      </Button>
    </div>
  );
};

export default UpdatePrompt;
