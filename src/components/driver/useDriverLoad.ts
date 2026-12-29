/**
 * A carga que o link abre, nos dois modos:
 * - exemplo (sem banco): lê e grava nos stores deste navegador; a Expedição aberta ao lado vê na hora;
 * - ao vivo: lê e grava pelas funções do banco (`driver_load`, `driver_event`, `driver_position`).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchDriverLoad, sendDriverEvent, sendDriverPosition, sendDriverUndo, summarize, type DriverLoad, type LoadSummary } from "@/lib/backend/driver";
import { isLive } from "@/lib/backend/supabase";
import { addEvent, addPosition, currentStage, eventsFor, lastPosition, nextStage, stageIndex, undoEvent, useDriverData, type LoadEvent, type LoadPosition, type Stage } from "@/lib/driverStore";
import { useLogistics } from "@/lib/logisticsStore";
import { useSettings } from "@/lib/settingsStore";

export interface DriverView {
  token: string;
  loadId: string;
  summary: LoadSummary;
  events: LoadEvent[];
  position?: LoadPosition;
  current?: Stage;
  next?: Stage;
  /** veio do banco (true) ou deste navegador (false) */
  live: boolean;
}

export interface StageInput {
  lat?: number;
  lon?: number;
  note?: string;
  ticketNo?: string;
  netT?: number;
}

export type DriverState = { kind: "loading" } | { kind: "missing" } | { kind: "error"; message: string } | { kind: "ok"; view: DriverView };

function viewFrom(data: DriverLoad): DriverView {
  const current = currentStage(data.summary.status, data.events);
  return { token: data.token, loadId: data.loadId, summary: data.summary, events: data.events, position: data.position, current, next: nextStage(current), live: true };
}

export function useDriverLoad(token: string) {
  const live = isLive();
  const [remote, setRemote] = useState<DriverState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);

  // ao vivo: busca uma vez e de novo quando a aba volta a aparecer
  const refresh = useCallback(async () => {
    if (!live) return;
    try {
      const data = await fetchDriverLoad(token);
      setRemote(data ? { kind: "ok", view: viewFrom(data) } : { kind: "missing" });
    } catch (e) {
      setRemote({ kind: "error", message: e instanceof Error ? e.message : "Sem resposta do banco." });
    }
  }, [live, token]);

  useEffect(() => {
    if (!live) return;
    void refresh();
    const onShow = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [live, refresh]);

  // exemplo: tudo vem dos stores locais e muda junto com eles
  const logistics = useLogistics();
  const driverData = useDriverData();
  useSettings();
  const local = useMemo<DriverState>(() => {
    if (live) return { kind: "loading" };
    const load = logistics.loads.find((l) => l.token === token.toUpperCase());
    if (!load) return { kind: "missing" };
    const events = eventsFor(driverData, load.id);
    const current = currentStage(load.status, events);
    return { kind: "ok", view: { token: load.token, loadId: load.id, summary: summarize(load), events, position: lastPosition(load.id, driverData), current, next: nextStage(current), live: false } };
  }, [live, logistics, driverData, token]);

  const state = live ? remote : local;
  const view = state.kind === "ok" ? state.view : undefined;

  const advance = useCallback(
    async (stage: Stage, input: StageInput = {}) => {
      if (!view || busy) return false;
      // nunca pula etapa nem volta: só a próxima
      if (stageIndex(stage) !== stageIndex(view.current) + 1) return false;
      setBusy(true);
      try {
        if (live) {
          const data = await sendDriverEvent(view.token, { stage, ...input });
          setRemote({ kind: "ok", view: viewFrom(data) });
        } else {
          addEvent({ loadId: view.loadId, stage, ...input });
        }
        return true;
      } finally {
        setBusy(false);
      }
    },
    [view, busy, live],
  );

  const undo = useCallback(async () => {
    if (!view || busy) return false;
    setBusy(true);
    try {
      if (live) {
        const data = await sendDriverUndo(view.token);
        setRemote({ kind: "ok", view: viewFrom(data) });
        return true;
      }
      return undoEvent(view.loadId) !== undefined;
    } finally {
      setBusy(false);
    }
  }, [view, busy, live]);

  const sendPosition = useCallback(
    async (pos: { lat: number; lon: number; speed?: number; accuracy?: number }) => {
      if (!view) return;
      if (live) await sendDriverPosition(view.token, pos);
      else addPosition({ loadId: view.loadId, at: Date.now(), ...pos });
    },
    [view, live],
  );

  return { state, view, busy, advance, undo, sendPosition, refresh };
}
