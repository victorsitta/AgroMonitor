/** o sininho: um resumo dos avisos no cantinho; clicar num aviso abre ele em Alertas */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, BellOff, BellRing, CheckCircle2, ChevronRight, Eye, Hand } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import { ago, LEVEL_COLOR, LEVEL_ICON } from "@/components/silo/ui";
import { LEVEL_LABEL } from "@/lib/siloRules";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isPending, type AlertItem } from "@/lib/alerts";
import { disableNotify, enableNotify, useNotify } from "@/lib/notify";
import { cn } from "@/lib/utils";

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span aria-hidden className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#dc3c3d] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-card">
      {count > 9 ? "9+" : count}
    </span>
  );
}

/** ligar e desligar o aviso neste aparelho; a permissão só é pedida ao apertar o botão */
function NotifyRow() {
  const { supported, enabled, permission } = useNotify();
  if (!supported) return null;
  const turnOn = async () => {
    const p = await enableNotify();
    if (p === "granted") toast.success("Avisos ligados neste aparelho", { description: "Com o app aberto, um aviso novo aparece aqui também." });
    else if (p === "denied") toast.error("O navegador bloqueou os avisos", { description: "Libere nas configurações do site e tente de novo." });
  };
  return (
    <div className="border-t-2 border-primary/35 px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        {enabled ? (
          <>
            <Chip tone="green" icon={BellRing}>Avisando neste aparelho</Chip>
            <Button variant="ghost" size="sm" className="ml-auto h-7 px-2 text-xs text-muted-foreground hover:bg-primary/10 hover:text-foreground" onClick={disableNotify}>
              <BellOff className="h-3.5 w-3.5" /> Desligar
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs hover:bg-primary/10 hover:text-foreground" onClick={() => void turnOn()} disabled={permission === "denied"}>
            <BellRing className="h-3.5 w-3.5" /> Avisar neste aparelho
          </Button>
        )}
      </div>
      <p className="mt-1 text-muted-foreground">
        {permission === "denied" && !enabled ? "O navegador bloqueou os avisos; libere nas configurações do site." : "Com o app fechado, o aviso chega por WhatsApp, e-mail ou ligação."}
      </p>
    </div>
  );
}

const AlertBell = ({ alerts }: { alerts: AlertItem[] }) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const pending = alerts.filter(isPending);
  const unseen = pending.filter((a) => a.status === "aberto").length;
  const resolved = alerts.length - pending.length;
  const go = (a: AlertItem) => {
    setOpen(false);
    navigate(`/dashboard/alerts?aviso=${encodeURIComponent(a.key)}`);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Avisos: ${unseen} sem ninguém, ${pending.length} abertos`}>
          <Bell className="h-[18px] w-[18px]" />
          <Badge count={unseen} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[22rem] max-w-[calc(100vw-1rem)] overflow-hidden p-0">
        <header className="flex items-center gap-2 border-b-2 border-primary px-3 py-2">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-primary/10 text-primary">
            <Bell className="h-3.5 w-3.5" aria-hidden />
          </span>
          <h2 className="text-sm font-semibold">Avisos</h2>
          <span className="ml-auto text-xs text-muted-foreground">
            {pending.length ? `${pending.length} ${pending.length === 1 ? "aberto" : "abertos"}` : "nenhum aberto"}
            {unseen > 0 && ` · ${unseen} sem ninguém`}
          </span>
        </header>
        {pending.length === 0 ? (
          <p className="flex items-center gap-2 px-3 py-4 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: LEVEL_COLOR.normal }} aria-hidden />
            <span>
              <b className="block">Nenhum aviso aberto</b>
              <span className="text-muted-foreground">Um foco longe dos cabos pode não aparecer: siga as vistorias.</span>
            </span>
          </p>
        ) : (
          <ul className="max-h-[60vh] divide-y divide-primary/25 overflow-y-auto">
            {pending.slice(0, 8).map((a) => {
              const Icon = LEVEL_ICON[a.level];
              return (
                <li key={a.key}>
                  <button type="button" onClick={() => go(a)} className="relative flex w-full items-start gap-2 py-2 pl-4 pr-2 text-left outline-none transition-colors hover:bg-primary/[0.05] focus-visible:bg-primary/[0.05]">
                    <span aria-hidden className="absolute inset-y-2 left-1.5 w-1 rounded-full" style={{ backgroundColor: LEVEL_COLOR[a.level] }} />
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: LEVEL_COLOR[a.level] }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold leading-tight">
                        {a.title} <span className="font-medium text-muted-foreground">· {a.item.silo.name}</span>
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="font-medium" style={{ color: LEVEL_COLOR[a.level] }}>{LEVEL_LABEL[a.level]}</span>
                        <span>· aberto {ago((Date.now() - a.openedAt) / 60_000)}</span>
                        {a.status === "visto" && <Chip tone="slate" icon={Eye}>Visto</Chip>}
                        {a.status === "cuidando" && <Chip tone="blue" icon={Hand}>Alguém cuidando</Chip>}
                      </span>
                    </span>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <NotifyRow />
        <footer className={cn("flex items-center justify-between border-t-2 border-primary/35 px-3 py-2 text-xs")}>
          <span className="text-muted-foreground">{resolved ? `${resolved} ${resolved === 1 ? "resolvido" : "resolvidos"}` : "Avisos de exemplo"}</span>
          <Link to="/dashboard/alerts" onClick={() => setOpen(false)} className="font-semibold text-primary hover:underline">
            Ver todos os avisos
          </Link>
        </footer>
      </PopoverContent>
    </Popover>
  );
};

export default AlertBell;
