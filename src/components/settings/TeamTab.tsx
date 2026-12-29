/** a equipe da fazenda: quem entra, com que papel; convidar por e-mail, trocar papel, remover */
import { useState } from "react";
import { Check, Mail, RefreshCw, Shield, Trash2, UserCog, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Field from "@/components/app/Field";
import MoreMenu, { type MenuItem } from "@/components/app/MoreMenu";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { appUrl, sendEmail } from "@/lib/backend/email";
import { useBackendStatus } from "@/lib/backend/status";
import { canInvite, ROLE_HINT, ROLE_LABEL, ROLES, useTeam, type Member, type Role } from "@/lib/backend/team";
import { useSettings } from "@/lib/settingsStore";
import { cn } from "@/lib/utils";

const ROLE_TONE: Record<Role, Tone> = { dono: "green", funcionario: "blue", tecnico: "teal" };

function InviteDialog({ open, onOpenChange, members, onInvite }: { open: boolean; onOpenChange: (o: boolean) => void; members: Member[]; onInvite: (email: string, role: Role) => Promise<string | null> }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("funcionario");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const problem = canInvite(members, email);

  const send = async () => {
    setTried(true);
    if (problem) return;
    setSending(true);
    const err = await onInvite(email, role);
    setSending(false);
    if (err) {
      toast.error("Não deu para convidar", { description: err });
      return;
    }
    onOpenChange(false);
    setEmail("");
    setRole("funcionario");
    setTried(false);
    toast.success("Convite feito", { description: `${email.trim()} entra como ${ROLE_LABEL[role].toLowerCase()} quando criar a conta com esse e-mail.` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Convidar para a equipe</DialogTitle>
          <DialogDescription>A pessoa cria a conta com este e-mail e já entra na fazenda.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="E-mail" htmlFor="invite-email" error={tried ? problem ?? undefined : undefined}>
            <Input id="invite-email" type="email" inputMode="email" placeholder="nome@fazenda.com.br" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void send()} className="h-9" autoFocus />
          </Field>
          <Field label="Papel" hint={ROLE_HINT[role]}>
            <Segmented<Role> label="Papel" value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void send()} disabled={sending}>
            <UserPlus /> {sending ? "Enviando…" : "Convidar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const TeamTab = () => {
  const { user } = useAuth();
  const team = useTeam(user);
  const backend = useBackendStatus();
  const { farm } = useSettings();
  const [inviting, setInviting] = useState(false);

  // convidou: a pessoa recebe o e-mail "convite-equipe" (de exemplo, sem banco; de verdade com o Resend)
  const inviteAndMail = async (email: string, role: Role) => {
    const err = await team.invite(email, role);
    if (err) return err;
    const address = email.trim().toLowerCase();
    const result = await sendEmail({
      to: [address],
      template: "convite-equipe",
      data: { farmName: backend.farmName ?? farm.name, appUrl: appUrl(), invitedBy: user?.email ?? "Alguém da fazenda", role: ROLE_LABEL[role], roleHint: ROLE_HINT[role], email: address },
    });
    if (result.status === "enviado") toast.success("Convite enviado", { description: `${address} recebeu o e-mail com o botão para entrar na fazenda.` });
    else if (result.status === "simulado") toast("Convite de exemplo registrado", { description: `O e-mail para ${address} ficou em Configurações › E-mails.` });
    else toast.error("O convite valeu, mas o e-mail não saiu", { description: result.error });
    return null;
  };
  const [removing, setRemoving] = useState<Member | undefined>();

  const changeRole = async (m: Member, role: Role) => {
    const err = await team.setRole(m.id, role);
    if (err) toast.error("Não deu para trocar o papel", { description: err });
    else toast.success("Papel trocado", { description: `${m.email} agora é ${ROLE_LABEL[role].toLowerCase()}.` });
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const err = await team.remove(removing.id);
    if (err) toast.error("Não deu para remover", { description: err });
    else toast.success("Pessoa removida", { description: `${removing.email} não entra mais na fazenda.` });
    setRemoving(undefined);
  };

  const owners = team.members.filter((m) => m.role === "dono" && m.status === "ativo").length;
  const invited = team.members.filter((m) => m.status === "convidado").length;

  const statusChip = (m: Member) =>
    m.status === "ativo" ? (
      <Chip tone="green" icon={Check}>
        Ativo
      </Chip>
    ) : (
      <Chip tone="amber" icon={Mail} title="Convite feito, aguardando a pessoa criar a conta">
        Convidado
      </Chip>
    );

  const menuFor = (m: Member) => {
    const lastOwner = m.role === "dono" && owners <= 1;
    const items: (MenuItem | "sep")[] = [
      ...ROLES.filter((r) => r !== m.role).map<MenuItem>((r) => ({
        label: `Tornar ${ROLE_LABEL[r].toLowerCase()}`,
        icon: r === "dono" ? Shield : UserCog,
        disabled: lastOwner,
        onSelect: () => void changeRole(m, r),
      })),
      "sep",
      { label: m.me ? "Sair da fazenda" : "Remover da equipe", icon: Trash2, danger: true, disabled: lastOwner, onSelect: () => setRemoving(m) },
    ];
    return team.canManage ? <MoreMenu title={m.email} label={`Mais ações de ${m.email}`} className="h-7 w-7" items={items} /> : <span className="text-xs text-muted-foreground">só o dono mexe</span>;
  };

  return (
    <div className="space-y-3">
      <Panel
        icon={Users}
        title="Quem entra na fazenda"
        side={
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground tabular-nums max-sm:hidden">
              {team.members.length} {team.members.length === 1 ? "pessoa" : "pessoas"}
              {invited ? ` · ${invited} ${invited === 1 ? "convite pendente" : "convites pendentes"}` : ""}
            </span>
            <Button size="sm" className="h-7 text-xs" onClick={() => setInviting(true)} disabled={!team.canManage}>
              <UserPlus /> Convidar
            </Button>
            {team.live && (
              <Button size="sm" variant="outline" className={cn("h-7 w-7 p-0", SOFT_HOVER)} onClick={() => void team.refresh()} disabled={team.loading} aria-label="Atualizar a equipe" title="Atualizar">
                <RefreshCw className={team.loading ? "animate-spin motion-reduce:animate-none" : undefined} />
              </Button>
            )}
          </div>
        }
        bodyClassName=""
      >
        {team.error ? (
          <p className="px-3 py-2 text-sm text-muted-foreground">{team.error}</p>
        ) : team.members.length === 0 ? (
          <Empty
            icon={Users}
            title={team.loading ? "Lendo a equipe…" : "Só você por enquanto"}
            text={team.loading ? undefined : "Convide quem trabalha na fazenda e o nosso técnico."}
            action={
              team.loading ? undefined : (
                <Button size="sm" className="h-8" onClick={() => setInviting(true)} disabled={!team.canManage}>
                  <UserPlus /> Convidar
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* celular: um cartão por pessoa */}
            <ul className="divide-y divide-primary/25 sm:hidden">
              {team.members.map((m) => (
                <li key={m.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex flex-wrap items-center gap-x-1.5">
                      <span className="truncate font-medium">{m.email}</span>
                      {m.me && <Chip tone="slate">você</Chip>}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <Chip tone={ROLE_TONE[m.role]} title={ROLE_HINT[m.role]}>
                        {ROLE_LABEL[m.role]}
                      </Chip>
                      {statusChip(m)}
                    </p>
                  </div>
                  {menuFor(m)}
                </li>
              ))}
            </ul>
            <div className="hidden sm:block">
              <DataTable dense>
                <THead>
                  <tr>
                    <Th>Pessoa</Th>
                    <Th>Papel</Th>
                    <Th>Situação</Th>
                    <Th right />
                  </tr>
                </THead>
                <tbody>
                  {team.members.map((m) => (
                    <Tr key={m.id}>
                      <Td>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{m.email}</span>
                          {m.me && <Chip tone="slate">você</Chip>}
                        </span>
                      </Td>
                      <Td>
                        <Chip tone={ROLE_TONE[m.role]} title={ROLE_HINT[m.role]}>
                          {ROLE_LABEL[m.role]}
                        </Chip>
                      </Td>
                      <Td>{statusChip(m)}</Td>
                      <Td right>
                        <div className="flex justify-end">{menuFor(m)}</div>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          </>
        )}
        <p className="border-t-2 border-primary/35 px-3 py-2 text-xs text-muted-foreground">
          {team.live
            ? "O convite vale quando a pessoa cria a conta com esse e-mail; ela entra sem precisar de link. A fazenda sempre fica com pelo menos um dono."
            : "Equipe de exemplo, guardada só neste navegador. Com o banco ligado, o convite vale quando a pessoa criar a conta com esse e-mail."}
        </p>
      </Panel>

      <Panel icon={Shield} title="O que cada papel pode" bodyClassName="">
        <ul className="grid divide-y-2 divide-primary/35 text-sm md:grid-cols-3 md:divide-x-2 md:divide-y-0">
          {ROLES.map((r) => (
            <li key={r} className="px-3 py-2.5">
              <Chip tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Chip>
              <p className="mt-1.5 text-muted-foreground">{ROLE_HINT[r]}.</p>
            </li>
          ))}
        </ul>
      </Panel>

      <InviteDialog open={inviting} onOpenChange={setInviting} members={team.members} onInvite={inviteAndMail} />

      <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{removing?.me ? "Sair da fazenda?" : `Remover ${removing?.email}?`}</AlertDialogTitle>
            <AlertDialogDescription>{removing?.me ? "Você deixa de ver esta fazenda. Outro dono pode convidar você de novo." : "Essa pessoa deixa de entrar na fazenda. Dá para convidar de novo depois."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmRemove()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <Trash2 className="h-4 w-4" aria-hidden /> {removing?.me ? "Sair" : "Remover"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TeamTab;
