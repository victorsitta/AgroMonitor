/** molde dos formulários da Expedição e do Calendário: título com traço verde, campos e dois botões */
import type { ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** rótulo do botão principal */
  saveLabel?: ReactNode;
  /** ícone do botão principal (padrão: check) */
  saveIcon?: LucideIcon;
  onSave: () => void;
  saveDisabled?: boolean;
  /** o que fica à esquerda dos botões (aviso, resumo) */
  footer?: ReactNode;
  wide?: boolean;
}

const FormDialog = ({ open, onOpenChange, title, description, children, saveLabel = "Salvar", saveIcon: SaveIcon = Check, onSave, saveDisabled, footer, wide }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={cn("max-h-[95dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-lg p-0", wide ? "max-w-3xl" : "max-w-lg")}>
      <div className="border-b-2 border-primary px-4 pb-2.5 pr-10 pt-4 sm:px-5">
        <DialogTitle className="text-lg leading-tight">{title}</DialogTitle>
        <DialogDescription className={cn("mt-0.5", !description && "sr-only")}>{description ?? title}</DialogDescription>
      </div>
      <form
        className="flex flex-col gap-4 p-4 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!saveDisabled) onSave();
        }}
      >
        {children}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-primary/35 pt-3">
          <div className="min-w-0 text-xs text-muted-foreground">{footer}</div>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="ghost" size="sm" className={cn("h-9", SOFT_HOVER)} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" className="h-9" disabled={saveDisabled}>
              <SaveIcon /> {saveLabel}
            </Button>
          </div>
        </div>
      </form>
    </DialogContent>
  </Dialog>
);

export default FormDialog;
