/** peças que as telas da central dividem: leitura do banco com estado, selos, textos de tempo */
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowUpRight, Check, Clock, FlaskConical, Mail, Radio, RadioTower, RefreshCw, RotateCcw, ShieldCheck, XCircle, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import Chip, { type Tone } from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import { ago, LevelBadge, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminErrorText, type AlertLevel, type EmailStatus, type MemberRole, type MemberStatus } from "@/lib/backend/admin";
import { EMAIL_TEMPLATE_LABEL } from "@/lib/backend/email";
import { ROLE_HINT, ROLE_LABEL } from "@/lib/backend/team";
import { viewFarmAsAdmin } from "@/lib/backend/sync";
import { fmtDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

/* ---------- ler do banco ---------- */

export interface AdminQuery<T> {
  data: T | undefined;
  /** primeira leitura ainda não chegou */
  loading: boolean;
  /** relendo (já tem dados na tela) */
  fetching: boolean;
  error?: string;
  refresh: () => Promise<unknown>;
}

/** uma leitura da central: sem tentar de novo sozinha, erro em texto de produtor */
export function useAdminQuery<T>(key: readonly unknown[], fn: () => Promise<T>, enabled = true): AdminQuery<T> {
  const q = useQuery({ queryKey: ["admin", ...key], queryFn: fn, retry: false, refetchOnWindowFocus: false, staleTime: 15_000, enabled });
  return {
    data: q.data,
    loading: enabled && q.isPending,
    fetching: q.isFetching,
    error: q.error ? adminErrorText(q.error) : undefined,
    refresh: () => q.refetch(),
  };
}

/** depois de mudar algo no banco: as leituras da central relêem (todas ou só algumas) */
export function useInvalidateAdmin() {
  const client = useQueryClient();
  return (...keys: readonly unknown[]) => client.invalidateQueries({ queryKey: ["admin", ...keys] });
}

/** roda uma ação do banco com o erro em toast; devolve se deu certo */
export async function runAdmin(action: () => Promise<unknown>, done: { title: string; description?: string }, failTitle = "Não deu para fazer isso"): Promise<boolean> {
  try {
    await action();
    toast.success(done.title, { description: done.description });
    return true;
  } catch (e) {
    toast.error(failTitle, { description: adminErrorText(e) });
    return false;
  }
}

export function LoadingRows({ n = 4, className }: { n?: number; className?: string }) {
  return (
    <div className={cn("divide-y divide-primary/15", className)} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Skeleton className="h-4 w-4 rounded-full" />
          <Skeleton className="h-3.5 flex-1" style={{ maxWidth: `${70 - (i % 3) * 12}%` }} />
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

interface StateProps {
  loading: boolean;
  error?: string;
  onRetry?: () => void;
  /** lista vazia (sem erro) */
  empty?: boolean;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyText?: ReactNode;
  emptyAction?: ReactNode;
  rows?: number;
  children: ReactNode;
}

/** carregando, erro, vazio ou o conteúdo: o mesmo desenho em toda tela da central */
export function QueryState({ loading, error, onRetry, empty, emptyIcon = Mail, emptyTitle = "Nada por aqui", emptyText, emptyAction, rows, children }: StateProps) {
  if (loading) return <LoadingRows n={rows} />;
  if (error)
    return (
      <Empty
        icon={AlertTriangle}
        title="Não deu para ler do banco"
        text={error}
        action={
          onRetry && (
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={onRetry}>
              <RotateCcw /> Tentar de novo
            </Button>
          )
        }
      />
    );
  if (empty) return <Empty icon={emptyIcon} title={emptyTitle} text={emptyText} action={emptyAction} />;
  return <>{children}</>;
}

export function RefreshButton({ onClick, loading, className, label = "Atualizar" }: { onClick: () => void; loading?: boolean; className?: string; label?: string }) {
  return (
    <Button size="sm" variant="outline" className={cn("h-8 w-8 p-0", SOFT_HOVER, className)} onClick={onClick} disabled={loading} aria-label={label} title={label}>
      <RefreshCw className={loading ? "animate-spin motion-reduce:animate-none" : undefined} />
    </Button>
  );
}

/* ---------- tempo e números ---------- */

export const minutesSince = (iso: string | null | undefined) => (iso ? Math.max(0, (Date.now() - new Date(iso).getTime()) / 60_000) : undefined);

/** "há 12 min", "há 3 h", "há 4 dias"; sem data, "nunca" */
export function sinceText(iso: string | null | undefined, never = "nunca") {
  const m = minutesSince(iso);
  return m === undefined ? never : ago(m);
}

/** "29/12, 14:05"; sem data, "—" */
export const whenText = (iso: string | null | undefined) => (iso ? fmtDateTime(new Date(iso).getTime()) : "—");

export const fmtInt = (n: number | null | undefined) => (n ?? 0).toLocaleString("pt-BR");

export const plural = (n: number, one: string, many: string) => `${fmtInt(n)} ${n === 1 ? one : many}`;

export const validEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim());

/** copia para a área de transferência e avisa */
export async function copyText(text: string, what = "Copiado") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(what, { description: "Está na área de transferência." });
  } catch {
    toast.error("Não deu para copiar", { description: "Selecione o texto e copie à mão." });
  }
}

/* ---------- selos ---------- */

export function OnlineChip({ online, lastSeen, className }: { online: boolean; lastSeen?: string | null; className?: string }) {
  const title = lastSeen ? `Última vez que a central falou: ${whenText(lastSeen)}` : "A central nunca falou com o banco";
  return online ? (
    <Chip tone="green" icon={Radio} title={title} className={className}>
      Em contato
    </Chip>
  ) : (
    <Chip tone={lastSeen ? "amber" : "slate"} icon={RadioTower} title={title} className={className}>
      {lastSeen ? "Muda" : "Nunca falou"}
    </Chip>
  );
}

export function LevelChip({ level }: { level: AlertLevel }) {
  return <LevelBadge level={level} />;
}

const EMAIL_TONE: Record<EmailStatus, Tone> = { enviado: "green", simulado: "blue", erro: "red" };
const EMAIL_LABEL: Record<EmailStatus, string> = { enviado: "Enviado", simulado: "Simulado", erro: "Não saiu" };
const EMAIL_ICON: Record<EmailStatus, LucideIcon> = { enviado: Check, simulado: FlaskConical, erro: XCircle };

export function EmailStatusChip({ status, error }: { status: EmailStatus | null; error?: string | null }) {
  if (!status)
    return (
      <Chip tone="slate" icon={Clock}>
        Sem situação
      </Chip>
    );
  return (
    <Chip tone={EMAIL_TONE[status]} icon={EMAIL_ICON[status]} title={error ?? undefined}>
      {EMAIL_LABEL[status]}
    </Chip>
  );
}

export const emailKindLabel = (kind: string | null | undefined) => (kind ? ((EMAIL_TEMPLATE_LABEL as Record<string, string>)[kind] ?? kind) : "—");

const ROLE_TONE: Record<MemberRole, Tone> = { dono: "green", funcionario: "blue", tecnico: "teal" };

export function RoleChip({ role }: { role: MemberRole }) {
  return (
    <Chip tone={ROLE_TONE[role]} title={ROLE_HINT[role]}>
      {ROLE_LABEL[role]}
    </Chip>
  );
}

export function MemberStatusChip({ status }: { status: MemberStatus }) {
  return status === "ativo" ? (
    <Chip tone="green" icon={Check}>
      Ativo
    </Chip>
  ) : (
    <Chip tone="amber" icon={Mail} title="Convite feito, aguardando a pessoa criar a conta">
      Convidado
    </Chip>
  );
}

export function AdminChip() {
  return (
    <Chip tone="green" icon={ShieldCheck} title="Admin da plataforma: vê e mexe em todas as fazendas">
      Admin
    </Chip>
  );
}

/** "silo-d/geral" → "Silo D · geral" */
export function alertText(key: string) {
  const [silo, ...rest] = key.split("/");
  const code = silo.replace(/^silo-/, "");
  const name = code.length <= 2 ? `Silo ${code.toUpperCase()}` : silo.startsWith("silo-") ? `Silo ${code}` : silo;
  return rest.length ? `${name} · ${rest.join("/")}` : name;
}

/** link discreto para a tela da fazenda na central */
export function FarmLink({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <Link to={`/admin/fazendas/${id}`} className={cn("inline-flex min-w-0 items-center gap-0.5 font-medium underline-offset-2 hover:underline", className)}>
      <span className="truncate">{name}</span>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

/** abre a fazenda na plataforma como se fosse o cliente */
export function useViewAsClient() {
  const navigate = useNavigate();
  return async (farmId: string, farmName: string) => {
    const farm = await viewFarmAsAdmin(farmId);
    if (!farm) {
      toast.error("Não deu para abrir a fazenda", { description: "O banco não devolveu essa fazenda. Tente de novo." });
      return;
    }
    toast(`Vendo a ${farmName} como admin`, { description: "Para voltar, use \u201cSair da fazenda\u201d na faixa do topo." });
    navigate("/dashboard");
  };
}
