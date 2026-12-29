/** nome e lugar da fazenda, mais os silos: aqui o produtor cria, edita e remove */
import { useEffect, useState } from "react";
import { Boxes, Check, CloudSun, Crosshair, Eye, MapPin, Pencil, Plus, Search, Trash2, Warehouse } from "lucide-react";
import { toast } from "sonner";
import Chip from "@/components/app/Chip";
import Empty from "@/components/app/Empty";
import Field from "@/components/app/Field";
import MoreMenu from "@/components/app/MoreMenu";
import { DataTable, Td, Th, THead, Tr } from "@/components/app/Table";
import Panel from "@/components/silo/Panel";
import { GrainChip, SOFT_HOVER } from "@/components/silo/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Silo } from "@/data/siloData";
import { setFarmLocation, updateSettings, useSettings } from "@/lib/settingsStore";
import { deleteSilo } from "@/lib/backend/silos";
import { useSilos } from "@/lib/siloStore";
import { cn } from "@/lib/utils";
import { geocode, useWeather, weatherSourceLabel, type Place } from "@/lib/weather";
import SiloFormDialog from "./SiloFormDialog";

const int = (n: number) => n.toLocaleString("pt-BR");
const sensors = (s: Silo) => s.cables.reduce((n, c) => n + c.points.length, 0);

function FarmPanel() {
  const { farm } = useSettings();
  const [draft, setDraft] = useState(farm);
  const changed = draft.name !== farm.name || draft.city !== farm.city || draft.state !== farm.state;
  const valid = draft.name.trim().length > 0 && draft.state.trim().length === 2;

  const save = () => {
    const next = { ...farm, name: draft.name.trim(), city: draft.city.trim(), state: draft.state.trim().toUpperCase() };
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
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-primary/35 pt-3">
        <Button size="sm" className="h-8" onClick={save} disabled={!changed || !valid}>
          <Check /> Salvar
        </Button>
        <span className="text-xs text-muted-foreground">{changed ? "Há mudanças sem salvar." : "O nome aparece no menu, nos e-mails e nos relatórios."}</span>
      </div>
    </Panel>
  );
}

const coord = (n: number | undefined) => (n === undefined ? "" : n.toLocaleString("pt-BR", { maximumFractionDigits: 4 }));
const parseCoord = (s: string) => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() === "" || Number.isNaN(n) ? undefined : n;
};

/** onde a fazenda fica, para a previsão do tempo: busca por cidade, GPS do aparelho ou os números */
function LocationPanel() {
  const { farm } = useSettings();
  const weather = useWeather();
  const [query, setQuery] = useState(farm.city);
  const [results, setResults] = useState<Place[] | undefined>();
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [lat, setLat] = useState(coord(farm.lat));
  const [lon, setLon] = useState(coord(farm.lon));
  useEffect(() => {
    setLat(coord(farm.lat));
    setLon(coord(farm.lon));
  }, [farm.lat, farm.lon]);

  const search = async () => {
    setSearching(true);
    const found = await geocode(query);
    setSearching(false);
    setResults(found);
    if (!found.length) toast.error("Nenhuma cidade com esse nome", { description: "Confira a grafia ou use as coordenadas." });
  };

  const choose = (p: Place) => {
    setFarmLocation({ lat: p.lat, lon: p.lon, place: p.label });
    setResults(undefined);
    toast.success("Lugar da fazenda salvo", { description: `${p.label}. A previsão do tempo passa a usar este lugar.` });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error("Este aparelho não informa a localização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const la = Math.round(pos.coords.latitude * 10000) / 10000;
        const lo = Math.round(pos.coords.longitude * 10000) / 10000;
        setFarmLocation({ lat: la, lon: lo, place: "sua posição" });
        toast.success("Localização salva", { description: `${coord(la)}, ${coord(lo)}` });
      },
      () => {
        setLocating(false);
        toast.error("Não deu para pegar a localização", { description: "Permita o acesso à localização ou busque a cidade." });
      },
      { timeout: 10_000 },
    );
  };

  const saveNumbers = () => {
    const la = parseCoord(lat);
    const lo = parseCoord(lon);
    if (la === undefined || lo === undefined || Math.abs(la) > 90 || Math.abs(lo) > 180) {
      toast.error("Coordenadas inválidas", { description: "Latitude entre −90 e 90, longitude entre −180 e 180." });
      return;
    }
    setFarmLocation({ lat: la, lon: lo, place: `${coord(la)}, ${coord(lo)}` });
    toast.success("Coordenadas salvas");
  };
  const numbersChanged = parseCoord(lat) !== farm.lat || parseCoord(lon) !== farm.lon;

  return (
    <Panel
      icon={CloudSun}
      title="Localização e previsão do tempo"
      side={
        <Chip tone={weather.status === "ok" ? "green" : weather.status === "carregando" ? "blue" : "amber"} icon={weather.status === "ok" ? Check : undefined}>
          {weatherSourceLabel(weather).replace(" · defina o lugar em Configurações", "")}
        </Chip>
      }
      bodyClassName=""
    >
      <div className="grid gap-3 p-3 md:grid-cols-[1fr_auto] md:divide-x-2 md:divide-primary/35 md:[&>div+div]:pl-3">
        <div>
          <Field label="Buscar cidade" htmlFor="farm-search" hint="A previsão do tempo usa o lugar escolhido (Open-Meteo, sem cadastro).">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void search();
              }}
            >
              <Input id="farm-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ribeirão Preto" className="h-9" />
              <Button type="submit" size="sm" className="h-9" disabled={searching || query.trim().length < 2}>
                <Search /> {searching ? "Buscando…" : "Buscar"}
              </Button>
            </form>
          </Field>
          {results && results.length > 0 && (
            <ul className="mt-2 divide-y divide-primary/25 overflow-hidden rounded-md border border-primary/40" aria-label="Cidades encontradas">
              {results.map((p) => (
                <li key={`${p.lat}-${p.lon}`}>
                  <button type="button" onClick={() => choose(p)} className="flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm outline-none hover:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {p.label}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {coord(p.lat)}, {coord(p.lon)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-primary/35 pt-3">
            <Button size="sm" variant="outline" className={cn("h-8", SOFT_HOVER)} onClick={locate} disabled={locating}>
              <Crosshair /> {locating ? "Localizando…" : "Usar minha localização"}
            </Button>
            <span className="text-xs text-muted-foreground">{farm.place ? `Lugar atual: ${farm.place}` : "Nenhum lugar definido: a previsão do tempo é de exemplo."}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 md:w-64 md:grid-cols-1">
          <Field label="Latitude" htmlFor="farm-lat">
            <Input id="farm-lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="−21,17" className="h-9 tabular-nums" />
          </Field>
          <Field label="Longitude" htmlFor="farm-lon">
            <Input id="farm-lon" inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="−47,81" className="h-9 tabular-nums" />
          </Field>
          <Button size="sm" variant="outline" className={cn("col-span-full h-8", SOFT_HOVER)} onClick={saveNumbers} disabled={!numbersChanged}>
            <Check /> Salvar coordenadas
          </Button>
        </div>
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
  const confirmRemove = async () => {
    if (!removing) return;
    const { id, name } = removing;
    setRemoving(undefined);
    try {
      await deleteSilo(id);
      toast.success(`${name} removido`, { description: "Saiu do Início e das outras telas." });
    } catch (e) {
      toast.error("Não deu para remover o silo", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const actions = (s: Silo) => (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      <Button size="sm" variant="outline" className={cn("h-7 text-xs", SOFT_HOVER)} onClick={() => openEdit(s)}>
        <Pencil /> Editar
      </Button>
      <MoreMenu
        title={s.name}
        label={`Mais ações do ${s.name}`}
        className="h-7 w-7"
        items={[
          { label: "Ver silo", icon: Eye, to: `/dashboard/silos/${s.id}` },
          { label: "Registrar movimento de grão", icon: Boxes, to: `/dashboard/stock?novo=1&silo=${s.id}` },
          "sep",
          { label: s.custom ? "Remover" : "Remover (silo de exemplo)", icon: Trash2, danger: true, disabled: !s.custom, onSelect: () => setRemoving(s) },
        ]}
      />
    </div>
  );

  const totalT = silos.reduce((n, s) => n + s.capacityT, 0);

  return (
    <Panel
      icon={Warehouse}
      title="Silos"
      side={
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums max-sm:hidden">
            {silos.length} {silos.length === 1 ? "silo" : "silos"} · {int(totalT)} t de capacidade
          </span>
          <Button size="sm" className="h-7 text-xs" onClick={openNew}>
            <Plus /> Adicionar silo
          </Button>
        </div>
      }
      bodyClassName=""
    >
      {silos.length === 0 ? (
        <Empty
          icon={Warehouse}
          title="Nenhum silo cadastrado"
          text="Cadastre o primeiro: nome, grão e medidas bastam."
          action={
            <Button size="sm" className="h-8" onClick={openNew}>
              <Plus /> Adicionar silo
            </Button>
          }
        />
      ) : (
        <>
          {/* celular: um cartão por silo */}
          <ul className="divide-y divide-primary/25 md:hidden">
            {silos.map((s) => (
              <li key={s.id} className="px-3 py-2">
                <div className="flex items-start gap-2">
                  <GrainChip grain={s.grain} className="mt-0.5" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold">{s.name}</span>
                      <span className="text-muted-foreground">{s.grain}</span>
                      {s.custom && <Chip tone="blue">Criado por você</Chip>}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {int(s.capacityT)} t · {s.height} × {s.diameter} m · {s.cables.length} {s.cables.length === 1 ? "cabo" : "cabos"}, {sensors(s)} sensores
                    </p>
                  </div>
                </div>
                <div className="mt-2">{actions(s)}</div>
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <DataTable>
              <THead>
                <tr>
                  <Th>Silo</Th>
                  <Th right>Capacidade</Th>
                  <Th right>Altura × diâmetro</Th>
                  <Th right>Cabos</Th>
                  <Th right>Sensores</Th>
                  <Th right />
                </tr>
              </THead>
              <tbody>
                {silos.map((s) => (
                  <Tr key={s.id} onClick={() => openEdit(s)}>
                    <Td>
                      <span className="flex items-center gap-2">
                        <GrainChip grain={s.grain} />
                        <span className="min-w-0 leading-tight">
                          <span className="flex items-center gap-2 font-semibold">
                            {s.name}
                            {s.custom && <Chip tone="blue">Criado por você</Chip>}
                          </span>
                          <span className="block text-xs text-muted-foreground">{s.grain}</span>
                        </span>
                      </span>
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {int(s.capacityT)} <span className="text-xs text-muted-foreground">t</span>
                    </Td>
                    <Td num className="whitespace-nowrap">
                      {s.height} × {s.diameter} <span className="text-xs text-muted-foreground">m</span>
                    </Td>
                    <Td num>{s.cables.length}</Td>
                    <Td num>{sensors(s)}</Td>
                    <Td right>{actions(s)}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
        </>
      )}
      <p className="border-t-2 border-primary/35 px-3 py-1.5 text-xs text-muted-foreground">Cabos e sensores são parte da instalação: para mudar, fale com o suporte. Os silos de exemplo não se removem.</p>

      <SiloFormDialog open={dialog} onOpenChange={setDialog} silo={editing} />
      <AlertDialog open={Boolean(removing)} onOpenChange={(o) => !o && setRemoving(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>O silo some do Início, dos alertas e dos relatórios, e as leituras dele são apagadas. Não dá para desfazer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={SOFT_HOVER}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <Trash2 className="h-4 w-4" aria-hidden /> Remover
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
    <LocationPanel />
    <SilosPanel />
  </div>
);

export default FarmTab;
