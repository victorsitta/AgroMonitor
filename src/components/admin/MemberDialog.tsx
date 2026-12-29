/** quem entra numa fazenda: adicionar por e-mail com papel, ou trocar papel e situação de quem já está */
import { useEffect, useState } from "react";
import { Check, UserPlus } from "lucide-react";
import Field from "@/components/app/Field";
import { Segmented, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminSetMember, type AdminMember, type MemberRole, type MemberStatus } from "@/lib/backend/admin";
import { ROLE_HINT, ROLE_LABEL, ROLES } from "@/lib/backend/team";
import { runAdmin, validEmail } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  farmName: string;
  /** editando quem já está; sem ele, adiciona */
  member?: AdminMember;
  onSaved?: () => void;
}

const MemberDialog = ({ open, onOpenChange, farmId, farmName, member, onSaved }: Props) => {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("funcionario");
  const [status, setStatus] = useState<MemberStatus>("ativo");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail(member?.email ?? "");
    setRole(member?.role ?? "funcionario");
    setStatus(member?.status ?? "ativo");
    setTried(false);
  }, [open, member]);

  const problem = validEmail(email) ? undefined : "Digite um e-mail válido";

  const save = async () => {
    setTried(true);
    if (problem) return;
    setSaving(true);
    const ok = await runAdmin(
      () => adminSetMember(farmId, email, role, status),
      { title: member ? "Pessoa atualizada" : "Pessoa adicionada", description: `${email.trim().toLowerCase()} é ${ROLE_LABEL[role].toLowerCase()} na ${farmName}.` },
      member ? "Não deu para atualizar" : "Não deu para adicionar",
    );
    setSaving(false);
    if (ok) {
      onSaved?.();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{member ? "Mudar papel ou situação" : "Adicionar pessoa à fazenda"}</DialogTitle>
          <DialogDescription>{member ? `${member.email} na ${farmName}.` : "Se a pessoa ainda não tem conta, entra como convidada e vira ativa quando criar a conta com este e-mail."}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="E-mail" htmlFor="md-email" error={tried ? problem : undefined}>
            <Input id="md-email" type="email" inputMode="email" autoComplete="off" placeholder="nome@fazenda.com.br" value={email} onChange={(e) => setEmail(e.target.value)} disabled={Boolean(member)} className="h-9" autoFocus={!member} onKeyDown={(e) => e.key === "Enter" && void save()} />
          </Field>
          <Field label="Papel" hint={ROLE_HINT[role]}>
            <Segmented<MemberRole> label="Papel" value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />
          </Field>
          <Field label="Situação" hint={status === "ativo" ? "Já entra na fazenda" : "Espera a pessoa criar a conta"}>
            <Segmented<MemberStatus>
              label="Situação"
              value={status}
              onChange={setStatus}
              options={[
                { value: "ativo", label: "Ativo" },
                { value: "convidado", label: "Convidado" },
              ]}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={() => void save()} disabled={saving}>
            {member ? <Check /> : <UserPlus />} {saving ? "Salvando…" : member ? "Salvar" : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MemberDialog;
