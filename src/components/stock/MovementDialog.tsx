/**
 * Registrar entrada, saída ou ajuste de um silo. Valida contra o espaço e o estoque
 * do silo e avisa quando a umidade passa do seguro para o grão.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, Save } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/app/Field";
import { fmt, Segmented, SOFT_HOVER, SOFT_ITEMS } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { MovementType } from "@/data/farm";
import { safeMoisture } from "@/data/grains";
import { levelFor, tonsAt, type SiloItem } from "@/lib/siloStore";
import { addMovement, MOVEMENT_LABEL, SILO_OPTIONS } from "@/lib/stockStore";
import { signed, tons as fmtTons } from "./stockUtils";

const TYPES = Object.keys(MOVEMENT_LABEL) as MovementType[];

const toNumber = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || Number.isNaN(n) ? undefined : n;
};

interface FormProps {
  items: SiloItem[];
  siloId?: string;
  onClose: () => void;
}

function Form({ items, siloId: initialSilo, onClose }: FormProps) {
  const [type, setType] = useState<MovementType>("entrada");
  const [siloId, setSiloId] = useState(initialSilo ?? items[0]?.silo.id ?? "");
  const [tonsText, setTonsText] = useState("");
  const [moisture, setMoisture] = useState("");
  const [impurity, setImpurity] = useState("");
  const [plate, setPlate] = useState("");
  const [ticket, setTicket] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);

  const item = items.find((i) => i.silo.id === siloId);
  const stock = item ? tonsAt(item.silo, item.settings) : 0;
  const free = item ? Math.max(0, item.silo.capacityT - stock) : 0;
  const tons = toNumber(tonsText);
  const moistureN = toNumber(moisture);

  const error = useMemo(() => {
    if (!item) return "Escolha o silo.";
    if (tons === undefined) return "Informe as toneladas.";
    if (type !== "ajuste" && tons <= 0) return "As toneladas precisam ser maiores que zero.";
    if (type === "ajuste" && tons === 0) return "Um ajuste de zero não muda nada.";
    if (type === "saida" && tons > stock) return `Só tem ${fmtTons(stock)} t no ${item.silo.name}: a saída não pode passar disso.`;
    if (type === "entrada" && tons > free) return `Só cabem mais ${fmtTons(free)} t no ${item.silo.name}.`;
    if (type === "ajuste" && stock + tons < 0) return `O ajuste tira mais do que tem (${fmtTons(stock)} t).`;
    if (type === "ajuste" && stock + tons > item.silo.capacityT) return `O ajuste passa da capacidade (${fmtTons(item.silo.capacityT)} t).`;
    return undefined;
  }, [item, tons, type, stock, free]);

  const wet = item && moistureN !== undefined && moistureN > safeMoisture(item.silo.grain);

  const save = () => {
    setTouched(true);
    if (error || !item || tons === undefined) return;
    addMovement({
      type,
      siloId,
      tons: Math.round(tons * 100) / 100,
      moisture: moistureN,
      impurity: toNumber(impurity),
      plate: plate.trim() || undefined,
      ticket: ticket.trim() || undefined,
      note: note.trim() || undefined,
    });
    const delta = type === "saida" ? -tons : tons;
    const after = Math.max(0, stock + delta);
    const level = levelFor(item.silo, after);
    toast.success(`${MOVEMENT_LABEL[type]} registrad${type === "saida" || type === "entrada" ? "a" : "o"} no ${item.silo.name}`, {
      description: `${signed(delta)} t · nível agora ${fmt(level)} m (${fmtTons(tonsAt(item.silo, { level, state: after > 0 ? "armazenando" : "vazio" }))} t)`,
    });
    onClose();
  };

  return (
    <form
      className="flex flex-col gap-4 p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="border-b-2 border-primary pb-2.5 pr-8">
        <DialogTitle className="text-lg">Registrar movimento</DialogTitle>
        <DialogDescription>Entrada, saída ou acerto de estoque. O nível do silo acompanha.</DialogDescription>
      </div>

      <Field label="Tipo">
        <Segmented<MovementType> label="Tipo" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: MOVEMENT_LABEL[t] }))} />
      </Field>

      <div className="grid gap-3 border-t-2 border-primary/35 pt-3 sm:grid-cols-2">
        <Field label="Silo" hint={item ? <span className="whitespace-nowrap tabular-nums">{`${fmtTons(stock)} t de ${fmtTons(item.silo.capacityT)} t · cabem mais ${fmtTons(free)} t`}</span> : undefined} className="sm:col-span-2">
          <Select value={siloId} onValueChange={setSiloId}>
            <SelectTrigger aria-label="Silo" className="h-9">
              <SelectValue placeholder="Escolha o silo" />
            </SelectTrigger>
            <SelectContent className={SOFT_ITEMS}>
              {SILO_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Toneladas" htmlFor="mv-tons" error={touched ? error : undefined} hint={type === "ajuste" ? "Positivo soma, negativo tira" : type === "entrada" ? "Peso líquido da carga que entrou" : "Peso líquido do ticket da balança"}>
          <Input id="mv-tons" type="number" inputMode="decimal" step={0.1} min={type === "ajuste" ? undefined : 0} value={tonsText} onChange={(e) => setTonsText(e.target.value)} placeholder="0,0" className="h-9 tabular-nums" autoFocus />
        </Field>
        <Field label="Umidade (%)" htmlFor="mv-moisture" hint={item ? `Seguro para ${item.silo.grain}: até ${safeMoisture(item.silo.grain)} %` : undefined}>
          <Input id="mv-moisture" type="number" inputMode="decimal" step={0.1} min={0} max={40} value={moisture} onChange={(e) => setMoisture(e.target.value)} placeholder="13,5" className="h-9 tabular-nums" />
        </Field>
        <Field label="Impureza (%)" htmlFor="mv-impurity" hint="Opcional">
          <Input id="mv-impurity" type="number" inputMode="decimal" step={0.1} min={0} max={20} value={impurity} onChange={(e) => setImpurity(e.target.value)} placeholder="1,0" className="h-9 tabular-nums" />
        </Field>
        <Field label="Placa" htmlFor="mv-plate" hint="Opcional">
          <Input id="mv-plate" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="BRA2E19" maxLength={8} className="h-9 uppercase" />
        </Field>
        <Field label="Ticket da balança" htmlFor="mv-ticket" hint="Opcional">
          <Input id="mv-ticket" value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="48251" className="h-9 tabular-nums" />
        </Field>
        <Field label="Observação" htmlFor="mv-note" className="sm:col-span-2">
          <Textarea id="mv-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Talhão, motorista, motivo do ajuste…" className="min-h-0 resize-none" />
        </Field>
      </div>

      {wet && item && (
        <p role="status" className="flex items-start gap-2 rounded-md bg-[#fbb315]/20 px-2.5 py-1.5 text-sm text-[#6b4a00] dark:bg-[#fbb315]/25 dark:text-[#fcd270]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>Umidade acima do seguro para {item.silo.grain}: secar ou aerar antes de guardar.</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-2 border-primary/35 pt-3">
        <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
          {item && tons !== undefined && !error ? (
            <>
              Depois: <b className="font-semibold text-foreground">{fmtTons(Math.max(0, stock + (type === "saida" ? -tons : tons)))} t</b> no {item.silo.name}
            </>
          ) : (
            "Fica no diário do silo."
          )}
        </p>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" size="sm" className={`h-9 ${SOFT_HOVER}`} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm" className="h-9">
            <Save /> Registrar {MOVEMENT_LABEL[type].toLowerCase()}
          </Button>
        </div>
      </div>
    </form>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: SiloItem[];
  /** silo já escolhido (vem do botão da linha ou de `?silo=`) */
  siloId?: string;
}

const MovementDialog = ({ open, onOpenChange, items, siloId }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[95dvh] w-[calc(100%-1.5rem)] max-w-lg gap-0 overflow-y-auto rounded-lg p-0">
      {/* key: o formulário recomeça limpo a cada abertura */}
      {open && <Form key={siloId ?? "novo"} items={items} siloId={siloId} onClose={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>
);

export default MovementDialog;
