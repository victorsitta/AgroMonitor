/** nome e lugar da fazenda, mais os silos: aqui o produtor cria, edita e remove */
import { useState } from "react";
import { Boxes, Check, Eye, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Field from "@/components/app/Field";
import MoreMenu from "@/components/app/MoreMenu";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { GrainChip } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Silo } from "@/data/siloData";
import { updateSettings, useSettings } from "@/lib/settingsStore";
import { removeSilo, useSilos } from "@/lib/siloStore";
import SiloFormDialog from "./SiloFormDialog";

const int = (n: number) => n.toLocaleString("pt-BR");
const sensors = (s: Silo) => s.cables.reduce((n, c) => n + c.points.length, 0);

function FarmPanel() {
  const { farm } = useSettings();
  const [draft, setDraft] = useState(farm);
  const changed = draft.name !== farm.name || draft.city !== farm.city || draft.state !== farm.state;
  const valid = draft.name.trim().length > 0 && draft.state.trim().length === 2;

  const save = () => {
    const next = { name: draft.name.trim(), city: draft.city.trim(), state: draft.state.trim().toUpperCase() };
    updateSettings({ farm: next });
    setDraft(next);
    toast.success("Fazenda salva", { description: `${next.name}${next.city ? ` · ${next.city}` : ""}${next.state ? `/${next.state}` : ""}` });
  };

  return (
    <Panel icon={MapPin} title="Fazenda">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_5rem]">
        <Field label="Nome" htmlFor="farm-name">
          <Input id="farm-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-9" />
        </Field>
        <Field label="Cidade" htmlFor="farm-city">
          <Input id="farm-city" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className="h-9" />
        </Field>
        <Field label="UF" htmlFor="farm-state" error={draft.state.trim().length > 0 && draft.state.trim().length !== 2 ? "2 letras" : undefined}>
          <Input id="farm-state" value={draft.state} maxLength={2} onChange={(e) => setDraft({ ...draft, state: e.target.value.toUpperCase() })} className="h-9 uppercase" />
        </Field>
      </div>
      <div className="mt-3 flex items-center gap-2 border-t-2 border-primary/35 pt-3">
        <Button size="sm" className="h-8" onClick={save} disabled={!changed || !valid}>
          <Check /> Salvar
        </Button>
        <span className="text-xs text-muted-foreground">O nome aparece no menu e nos relatórios.</span>
      </div>
    </Panel>
  );
}

function SilosPanel() {
  const silos = useSilos();
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<Silo | undefined>();
  const [removing, setRemoving] = useState<Silo | undefined>();

  const openNew = () => {
    setEditing(undefined);
    setDialog(true);
  };
  const openEdit = (s: Silo) => {
    setEditing(s);
    setDialog(true);
  };
  const confirmRemove = () => {
    if (!removing) return;
    removeSilo(removing.id);
    toast.success(`${removing.name} removido`, { description: "Saiu do Início e das outras telas." });
    setRemoving(undefined);
  };

  return (
    <Panel
      icon={Boxes}
      title="Silos"
      side={
        <Button size="sm" className="h-7 text-xs" onClick={openNew}>
          <Plus /> Adicionar silo
        </Button>
      }
      bodyClassName=""
    >
      <DataTable>
        <THead>
          <tr>
            <Th>Silo</Th>
            <Th>Grão</Th>
            <Th right>Capacidade</Th>
            <Th right>Altura</Th>
            <Th right>Diâmetro</Th>
            <Th right>Cabos</Th>
            <Th right>Sensores</Th>
            <Th right />
          </tr>
        </THead>
        <tbody>
          {silos.map((s) => (
            <Tr key={s.id}>
              <Td>
                <span className="flex items-center gap-2 font-medium">
                  {s.name}
                  {s.custom && <Chip tone="blue">Seu</Chip>}
                </span>
              </Td>
              <Td>
                <span className="flex items-center gap-2">
                  <GrainChip grain={s.grain} /> {s.grain}
                </span>
              </Td>
              <Td num>{int(s.capacityT)} t</Td>
              <Td num>{s.height} m</Td>
              <Td num>{s.diameter} m</Td>
              <Td num>{s.cables.length}</Td>
              <Td num>{sensors(s)}</Td>
              <Td right>
                <MoreMenu
                  title={s.name}
                  label={`Mais ações do ${s.name}`}
                  items={[
                    { label: "Editar", icon: Pencil, onSelect: () => openEdit(s) },
                    { label: "Ver silo", icon: Eye, to: `/dashboard/silos/${s.id}` },
                    "sep",
                    { label: s.custom ? "Remover" : "Remover (silo de exemplo)", icon: Trash2, danger: true, disabled: !s.custom, onSelect: () => setRemoving(s) },
                  ]}
                />
              </Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">Cabos e sensores são instalados pela nossa equipe: para mudar, fale com o suporte. Os silos de exemplo não se removem.</p>

      <SiloFormDialog open={dialog} onOpenChange={setDialog} silo={editing} />
      <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>O silo some do Início, dos alertas e dos relatórios. Não dá para desfazer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}

const FarmTab = () => (
  <div className="space-y-3">
    <FarmPanel />
    <SilosPanel />
  </div>
);

export default FarmTab;
