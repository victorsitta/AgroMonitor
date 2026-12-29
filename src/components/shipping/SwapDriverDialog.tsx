/** trocar só o motorista de uma carga, com a mesma sugestão "quem leva mais" */
import { useEffect, useMemo, useState } from "react";
import { UserRoundCog } from "lucide-react";
import { toast } from "sonner";
import type { Driver, Load } from "@/data/farm";
import { siloName } from "@/data/siloData";
import { relativeDay } from "@/lib/dates";
import { driverName, suggestDrivers, updateLoad } from "@/lib/logisticsStore";
import DriverSuggestions from "./DriverSuggestions";
import FormDialog from "./FormDialog";
import { fmtT } from "./shared";

interface Props {
  load?: Load;
  drivers: Driver[];
  loads: Load[];
  onClose: () => void;
}

const SwapDriverDialog = ({ load, drivers, loads, onClose }: Props) => {
  const [driverId, setDriverId] = useState<string | undefined>();
  useEffect(() => setDriverId(load?.driverId), [load]);
  const suggestions = useMemo(() => (load ? suggestDrivers(load.day, loads.filter((l) => l.id !== load.id), drivers) : []), [load, loads, drivers]);

  const save = () => {
    if (!load) return;
    updateLoad(load.id, { driverId });
    onClose();
    toast.success(`Carga ${load.id}: ${driverId ? driverName(drivers, driverId) : "sem motorista"}`, { description: `${fmtT(load.plannedT)} t do ${siloName(load.siloId)}, ${relativeDay(load.day).toLowerCase()}` });
  };

  return (
    <FormDialog
      open={Boolean(load)}
      onOpenChange={(o) => !o && onClose()}
      title={load ? `Quem leva a carga ${load.id}` : "Trocar motorista"}
      description={load ? `${fmtT(load.plannedT)} t do ${siloName(load.siloId)}, ${relativeDay(load.day).toLowerCase()}. Quem está livre vem primeiro.` : undefined}
      saveLabel={load?.driverId ? "Trocar motorista" : "Definir motorista"}
      saveIcon={UserRoundCog}
      onSave={save}
      saveDisabled={!load || driverId === load.driverId}
      footer={driverId === undefined && load?.driverId ? "Sem motorista: a carga continua marcada, mas ninguém leva." : undefined}
    >
      <DriverSuggestions suggestions={suggestions} value={driverId} onChange={setDriverId} tons={load?.plannedT} />
    </FormDialog>
  );
};

export default SwapDriverDialog;
