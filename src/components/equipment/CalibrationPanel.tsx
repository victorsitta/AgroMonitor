/**
 * Calibração do sensor de CO₂ de cada módulo: quando foi a última, se venceu (180 dias)
 * e o diálogo que grava a nova (sensor 10 min ao ar livre, leitura, ajuste para 420 ppm).
 */
import { useMemo, useState } from "react";
import { AlertTriangle, Check, Eye, Gauge, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import MoreMenu from "@/components/app/MoreMenu";
import Pager, { usePager } from "@/components/app/Pager";
import Field from "@/components/app/Field";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import { WHATSAPP } from "@/components/landing/company";
import Panel from "@/components/silo/Panel";
import { GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { nodes, type Node } from "@/data/equipment";
import { airSample } from "@/data/siloData";
import { dayKey, fmtDay } from "@/lib/dates";
import { CALIBRATION_MAX_DAYS, CALIBRATION_WAIT_MIN, calibrateCo2, calibrationAgeDays, calibrationOverdue, FRESH_AIR_PPM, useEquipment, type Co2Calibration } from "@/lib/equipmentStore";
import type { SiloItem } from "@/lib/siloStore";

/** "calibrado há 40 dias" / "nunca calibrado" */
export function calibrationText(c: Co2Calibration | undefined, now: number) {
  const days = calibrationAgeDays(c, now);
  if (days === undefined) return "nunca calibrado";
  if (days === 0) return "calibrado hoje";
  if (days === 1) return "calibrado ontem";
  return `calibrado há ${days} dias`;
}

function CalibrateDialog({ node, item, now, open, onOpenChange }: { node: Node; item: SiloItem; now: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user } = useAuth();
  // o que o sensor marca agora no topo do silo serve de ponto de partida para digitar
  const suggested = airSample(now, item.silo, 0).co2;
  const [raw, setRaw] = useState(String(suggested));
  const ppm = Number(raw.replace(",", "."));
  const valid = Number.isFinite(ppm) && ppm >= 200 && ppm <= 2000;
  const offset = valid ? FRESH_AIR_PPM - Math.round(ppm) : 0;

  const save = () => {
    if (!valid) return;
    calibrateCo2(node.id, Math.round(ppm), user?.email);
    onOpenChange(false);
    toast.success(`CO₂ do ${item.silo.name} calibrado`, { description: `Marcava ${Math.round(ppm)} ppm ao ar livre; ajuste de ${offset > 0 ? "+" : ""}${offset} ppm gravado no diário.` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Calibrar CO₂ · {item.silo.name}</DialogTitle>
          <DialogDescription>Módulo {node.id}. O ar livre tem {FRESH_AIR_PPM} ppm: é a referência.</DialogDescription>
        </DialogHeader>
        <ol className="space-y-1 text-sm">
          {[
            `Tire o sensor de CO₂ do grão e deixe ao ar livre, na sombra, por ${CALIBRATION_WAIT_MIN} min.`,
            "Leia o valor que ele marca no visor do módulo (ou aqui, no Ar agora do silo).",
            `Digite abaixo e confirme: a leitura passa a valer ${FRESH_AIR_PPM} ppm.`,
          ].map((step, i) => (
            <li key={step} className="flex gap-2">
              <span className="font-semibold tabular-nums text-muted-foreground">{i + 1}.</span> {step}
            </li>
          ))}
        </ol>
        <Field label="O sensor marca, ao ar livre" htmlFor="co2-raw" hint={valid ? `Ajuste: ${offset > 0 ? "+" : ""}${offset} ppm em todas as leituras deste módulo` : "Entre 200 e 2 000 ppm"} error={raw && !valid ? "Digite um valor entre 200 e 2 000 ppm" : undefined}>
          <div className="flex items-center gap-2">
            <Input id="co2-raw" inputMode="numeric" value={raw} onChange={(e) => setRaw(e.target.value)} className="h-9 w-32 tabular-nums" />
            <span className="text-sm text-muted-foreground">ppm</span>
          </div>
        </Field>
        <DialogFooter>
          <Button variant="ghost" className={`h-9 ${SOFT_HOVER}`} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-9" onClick={save} disabled={!valid}>
            <Check /> Calibrar para {FRESH_AIR_PPM} ppm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const CalibrationPanel = ({ items, now }: { items: SiloItem[]; now: number }) => {
  const { co2 } = useEquipment();
  const [calibrating, setCalibrating] = useState<{ node: Node; item: SiloItem } | undefined>();
  const rows = useMemo(
    () =>
      nodes.flatMap((node) => {
        const item = items.find((i) => i.silo.id === node.siloId);
        return item ? [{ node, item, cal: co2[node.id] as Co2Calibration | undefined }] : [];
      }),
    [items, co2],
  );
  const pager = usePager(rows, 10, rows.length);
  const overdue = rows.filter((r) => calibrationOverdue(r.cal, now)).length;
  return (
    <Panel
      icon={Gauge}
      title="Calibração do CO₂"
      side={
        overdue ? (
          <Chip tone="amber" icon={AlertTriangle}>
            {overdue === 1 ? "1 vencida" : `${overdue} vencidas`}
          </Chip>
        ) : (
          <span className="text-xs text-muted-foreground">todas em dia</span>
        )
      }
      bodyClassName=""
    >
      <DataTable>
        <THead>
          <tr>
            <Th>Silo e módulo</Th>
            <Th className="hidden sm:table-cell">Última calibração</Th>
            <Th right className="hidden lg:table-cell">
              Ajuste
            </Th>
            <Th>Situação</Th>
            <Th right />
          </tr>
        </THead>
        <tbody>
          {pager.slice.map(({ node, item, cal }) => {
            const late = calibrationOverdue(cal, now);
            return (
              <Tr key={node.id}>
                <Td className="whitespace-nowrap">
                  <span className="flex items-center gap-2 font-semibold">
                    <GrainChip grain={item.silo.grain} /> {item.silo.name}
                  </span>
                  <span className="block pl-8 text-xs text-muted-foreground">
                    <span className="font-mono">{node.id}</span> · {node.co2Sensors} {node.co2Sensors === 1 ? "sensor de CO₂" : "sensores de CO₂"}
                  </span>
                </Td>
                <Td className="hidden whitespace-nowrap sm:table-cell">
                  {calibrationText(cal, now)}
                  {cal && (
                    <span className="block text-xs text-muted-foreground">
                      {fmtDay(dayKey(cal.at))} · {cal.by}
                    </span>
                  )}
                </Td>
                <Td num className="hidden text-muted-foreground lg:table-cell">
                  {cal ? `${cal.offset > 0 ? "+" : ""}${cal.offset} ppm` : "—"}
                </Td>
                <Td>
                  {late ? (
                    <Chip tone="amber" icon={AlertTriangle}>
                      {cal ? "Vencida" : "Nunca feita"}
                    </Chip>
                  ) : (
                    <Chip tone="green" icon={Check}>
                      Em dia
                    </Chip>
                  )}
                </Td>
                <Td right>
                  <div className="flex items-center justify-end gap-1">
                    <Button size="sm" variant={late ? "default" : "outline"} className={`h-7 whitespace-nowrap text-xs ${late ? "" : SOFT_HOVER}`} onClick={() => setCalibrating({ node, item })}>
                      <Gauge /> Calibrar
                    </Button>
                    <MoreMenu
                      title={`${item.silo.name} · ${node.id}`}
                      label={`Mais ações da calibração do ${item.silo.name}`}
                      className="h-7 w-7"
                      items={[
                        { label: "Ver CO₂ do silo", icon: Eye, to: `/dashboard/silos/${item.silo.id}?medida=co2` },
                        "sep",
                        { label: "Falar com o suporte", icon: MessageCircle, href: `https://wa.me/${WHATSAPP}` },
                      ]}
                    />
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </DataTable>
      <Pager page={pager.page} pages={pager.pages} onPage={pager.setPage} total={pager.total} from={pager.from} to={pager.to} label="módulos" />
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">
        Calibre a cada {CALIBRATION_MAX_DAYS} dias: o sensor de CO₂ desvia com o tempo. "Vencida" = passou de {CALIBRATION_MAX_DAYS} dias. O ajuste gravado entra nas leituras de CO₂ do silo e fica no diário.
      </p>
      {calibrating && <CalibrateDialog key={calibrating.node.id} node={calibrating.node} item={calibrating.item} now={now} open onOpenChange={(o) => !o && setCalibrating(undefined)} />}
    </Panel>
  );
};

export default CalibrationPanel;
