/** novo cliente: a pessoa, a fazenda e, se quiser, os dados de exemplo; sem senha sai um link de convite */
import { useState } from "react";
import { Copy, UserPlus } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminCall, ADMIN_PASSWORD_MIN, adminErrorText } from "@/lib/backend/admin";
import { copyText, validEmail } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** depois de criar: relê as listas */
  onCreated?: (farmId: string) => void;
}

const EMPTY = { email: "", name: "", farm: "", password: "", demo: false };

const NewClientDialog = ({ open, onOpenChange, onCreated }: Props) => {
  const [v, setV] = useState(EMPTY);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [invite, setInvite] = useState<{ url: string; email: string } | undefined>();

  const errors = {
    email: validEmail(v.email) ? undefined : "Digite um e-mail válido",
    farm: v.farm.trim() ? undefined : "Dê um nome para a fazenda",
    password: !v.password || v.password.length >= ADMIN_PASSWORD_MIN ? undefined : `Pelo menos ${ADMIN_PASSWORD_MIN} caracteres (ou deixe vazio)`,
  };
  const set = <K extends keyof typeof EMPTY>(k: K, value: (typeof EMPTY)[K]) => setV((s) => ({ ...s, [k]: value }));

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setV(EMPTY);
      setTried(false);
      setInvite(undefined);
    }
  };

  const save = async () => {
    setTried(true);
    if (errors.email || errors.farm || errors.password) return;
    setSaving(true);
    try {
      const out = await adminCall("create_client", {
        email: v.email.trim().toLowerCase(),
        password: v.password || undefined,
        name: v.name.trim() || undefined,
        farm_name: v.farm.trim(),
        demo: v.demo,
      });
      onCreated?.(out.farm_id);
      if (out.invite_url) {
        setInvite({ url: out.invite_url, email: v.email.trim().toLowerCase() });
        toast.success("Cliente criado", { description: "Mande o link de convite para a pessoa escolher a senha." });
      } else {
        toast.success("Cliente criado", { description: `${v.email.trim().toLowerCase()} já entra com a senha que você definiu.` });
        close(false);
      }
    } catch (e) {
      toast.error("Não deu para criar o cliente", { description: adminErrorText(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-lg">
        {invite ? (
          <>
            <DialogHeader>
              <DialogTitle>Link de convite</DialogTitle>
              <DialogDescription>Mande este link para {invite.email}. Ao abrir, a pessoa escolhe a senha e já entra na fazenda.</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-muted/40 p-2">
              <code className="min-w-0 flex-1 truncate text-xs">{invite.url}</code>
              <Button size="sm" className="h-8 shrink-0" onClick={() => void copyText(invite.url, "Link copiado")}>
                <Copy /> Copiar
              </Button>
            </div>
            <DialogFooter>
              <Button className="h-9" onClick={() => close(false)}>
                Pronto
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Novo cliente</DialogTitle>
              <DialogDescription>Cria a conta da pessoa, a fazenda dela e a coloca como dona.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="E-mail da pessoa" htmlFor="nc-email" error={tried ? errors.email : undefined}>
                <Input id="nc-email" type="email" inputMode="email" autoComplete="off" placeholder="nome@fazenda.com.br" value={v.email} onChange={(e) => set("email", e.target.value)} className="h-9" autoFocus />
              </Field>
              <Field label="Nome da pessoa" htmlFor="nc-name" hint="Opcional">
                <Input id="nc-name" autoComplete="off" placeholder="João da Silva" value={v.name} onChange={(e) => set("name", e.target.value)} className="h-9" />
              </Field>
              <Field label="Nome da fazenda" htmlFor="nc-farm" error={tried ? errors.farm : undefined} className="sm:col-span-2">
                <Input id="nc-farm" autoComplete="off" placeholder="Fazenda Boa Vista" value={v.farm} onChange={(e) => set("farm", e.target.value)} className="h-9" />
              </Field>
              <Field label="Senha" htmlFor="nc-pass" hint={v.password ? "A pessoa entra com esta senha" : "Vazio: sai um link de convite para a pessoa escolher a senha"} error={tried ? errors.password : undefined} className="sm:col-span-2">
                <Input id="nc-pass" type="password" autoComplete="new-password" value={v.password} onChange={(e) => set("password", e.target.value)} className="h-9" />
              </Field>
              <label htmlFor="nc-demo" className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-primary/40 px-3 py-2 text-sm sm:col-span-2">
                <span>
                  <span className="block font-medium">Começar com dados de exemplo</span>
                  <span className="block text-xs text-muted-foreground">Silos, estoque e cargas da Fazenda Santa Luzia, para mostrar a plataforma</span>
                </span>
                <Switch id="nc-demo" checked={v.demo} onCheckedChange={(c) => set("demo", c)} />
              </label>
            </div>
            <DialogFooter>
              <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button className="h-9" onClick={() => void save()} disabled={saving}>
                <UserPlus /> {saving ? "Criando…" : "Criar cliente"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NewClientDialog;
