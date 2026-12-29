/**
 * Previsão do tempo de verdade, sem chave: Open-Meteo (temperatura e umidade do ar por hora,
 * 2 dias para trás e 2 para a frente) e a busca de cidade. Fica 1 h em cache no navegador.
 * Sem rede ou sem coordenadas, devolve `undefined` e as telas seguem com o ar de exemplo.
 */
import { useEffect, useSyncExternalStore } from "react";
import { settingsStore } from "./settingsStore";

export interface WeatherHour {
  at: number;
  /** temperatura do ar a 2 m (°C) */
  temp: number;
  /** umidade relativa (%) */
  hum: number;
}

export interface Forecast {
  lat: number;
  lon: number;
  fetchedAt: number;
  hours: WeatherHour[];
}

export interface Place {
  name: string;
  /** estado ("São Paulo") */
  admin?: string;
  lat: number;
  lon: number;
  /** "Ribeirão Preto, São Paulo" */
  label: string;
}

export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const CACHE_MS = 60 * 60_000;
export const FETCH_TIMEOUT_MS = 8_000;
const CACHE_PREFIX = "agromonitor_weather_";

const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

export const cacheKey = (lat: number, lon: number) => `${CACHE_PREFIX}${round(lat)}_${round(lon)}`;

type Fetch = typeof fetch;

/** fetch que desiste depois de `FETCH_TIMEOUT_MS`; qualquer erro vira `undefined` */
async function getJson(url: string, fetchImpl: Fetch = fetch): Promise<unknown> {
  const controller = typeof AbortController === "undefined" ? undefined : new AbortController();
  const timer = setTimeout(() => controller?.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { signal: controller?.signal });
    if (!res.ok) return undefined;
    return await res.json();
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

interface ForecastResponse {
  hourly?: { time?: string[]; temperature_2m?: (number | null)[]; relative_humidity_2m?: (number | null)[] };
}

/** a resposta da Open-Meteo no formato das telas; `undefined` se vier vazia ou torta */
export function parseForecast(json: unknown, lat: number, lon: number, fetchedAt = Date.now()): Forecast | undefined {
  const hourly = (json as ForecastResponse | undefined)?.hourly;
  if (!hourly?.time || !hourly.temperature_2m || !hourly.relative_humidity_2m) return undefined;
  const hours: WeatherHour[] = [];
  hourly.time.forEach((t, i) => {
    const temp = hourly.temperature_2m?.[i];
    const hum = hourly.relative_humidity_2m?.[i];
    if (temp === null || temp === undefined || hum === null || hum === undefined) return;
    // a API devolve "2026-12-29T14:00" já no fuso pedido; o Date lê como hora local
    const at = new Date(t).getTime();
    if (Number.isNaN(at)) return;
    hours.push({ at, temp, hum });
  });
  if (!hours.length) return undefined;
  return { lat, lon, fetchedAt, hours };
}

function readCache(lat: number, lon: number, now = Date.now()): Forecast | undefined {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(cacheKey(lat, lon));
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as Forecast;
    if (now - saved.fetchedAt > CACHE_MS) return undefined;
    return saved;
  } catch {
    return undefined;
  }
}

function writeCache(forecast: Forecast) {
  try {
    localStorage.setItem(cacheKey(forecast.lat, forecast.lon), JSON.stringify(forecast));
  } catch {
    // sem espaço: fica só na memória
  }
}

export function forecastUrl(lat: number, lon: number) {
  const q = new URLSearchParams({
    latitude: String(round(lat, 4)),
    longitude: String(round(lon, 4)),
    hourly: "temperature_2m,relative_humidity_2m",
    past_days: "2",
    forecast_days: "2",
    timezone: "America/Sao_Paulo",
  });
  return `${FORECAST_URL}?${q}`;
}

/** previsão para o ponto, do cache (1 h) ou da rede; `undefined` quando não dá */
export async function fetchForecast(lat: number, lon: number, fetchImpl: Fetch = fetch, now = Date.now()): Promise<Forecast | undefined> {
  const cached = readCache(lat, lon, now);
  if (cached) return cached;
  const json = await getJson(forecastUrl(lat, lon), fetchImpl);
  const parsed = parseForecast(json, lat, lon, now);
  if (parsed) writeCache(parsed);
  return parsed;
}

interface GeocodeResponse {
  results?: { name: string; admin1?: string; latitude: number; longitude: number }[];
}

/** cidades do Brasil com esse nome, até 5 */
export async function geocode(name: string, fetchImpl: Fetch = fetch): Promise<Place[]> {
  const q = name.trim();
  if (q.length < 2) return [];
  const url = `${GEOCODE_URL}?${new URLSearchParams({ name: q, country: "BR", language: "pt", count: "5" })}`;
  const json = (await getJson(url, fetchImpl)) as GeocodeResponse | undefined;
  return (json?.results ?? []).map((r) => ({
    name: r.name,
    admin: r.admin1,
    lat: r.latitude,
    lon: r.longitude,
    label: r.admin1 ? `${r.name}, ${r.admin1}` : r.name,
  }));
}

/** temperatura e umidade na hora mais perto de `at` (até 90 min de distância) */
export function weatherAt(forecast: Forecast | undefined, at: number): WeatherHour | undefined {
  if (!forecast?.hours.length) return undefined;
  let best = forecast.hours[0];
  for (const h of forecast.hours) if (Math.abs(h.at - at) < Math.abs(best.at - at)) best = h;
  return Math.abs(best.at - at) <= 90 * 60_000 ? best : undefined;
}

/* ---------- o estado compartilhado pelas telas ---------- */

export type WeatherStatus = "sem-local" | "carregando" | "ok" | "sem-rede";

export interface WeatherState {
  status: WeatherStatus;
  forecast?: Forecast;
  /** nome do lugar, vindo de Configurações */
  place?: string;
}

let state: WeatherState = { status: "sem-local" };
const listeners = new Set<() => void>();
let loadingFor: string | undefined;

const emit = () => listeners.forEach((l) => l());

function location() {
  const { lat, lon, place } = settingsStore.get().farm;
  return lat !== undefined && lon !== undefined && Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon, place } : undefined;
}

/** busca (ou reaproveita) a previsão do lugar configurado; chamada pelas telas ao abrir */
export async function ensureForecast(fetchImpl: Fetch = fetch) {
  const loc = location();
  if (!loc) {
    if (state.status !== "sem-local") {
      state = { status: "sem-local" };
      emit();
    }
    return;
  }
  const key = cacheKey(loc.lat, loc.lon);
  const fresh = state.forecast && cacheKey(state.forecast.lat, state.forecast.lon) === key && Date.now() - state.forecast.fetchedAt <= CACHE_MS;
  if (fresh) {
    if (state.place !== loc.place) {
      state = { ...state, place: loc.place };
      emit();
    }
    return;
  }
  if (loadingFor === key) return;
  loadingFor = key;
  state = { status: "carregando", forecast: state.forecast, place: loc.place };
  emit();
  const forecast = await fetchForecast(loc.lat, loc.lon, fetchImpl);
  loadingFor = undefined;
  // o produtor pode ter trocado de lugar enquanto a rede respondia
  const current = location();
  if (!current || cacheKey(current.lat, current.lon) !== key) return;
  state = forecast ? { status: "ok", forecast, place: current.place } : { status: "sem-rede", place: current.place };
  emit();
}

// trocou a fazenda de lugar em Configurações: busca de novo
let lastLoc = JSON.stringify(location() ?? null);
const watchSettings = () => {
  const next = JSON.stringify(location() ?? null);
  if (next !== lastLoc) {
    lastLoc = next;
    void ensureForecast();
  }
};

export const weatherState = () => state;

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** a previsão nas telas: pede ao abrir e acompanha a troca de lugar */
export function useWeather(): WeatherState {
  const current = useSyncExternalStore(subscribe, weatherState, weatherState);
  const farm = settingsStore.use().farm;
  useEffect(() => {
    watchSettings();
    void ensureForecast();
  }, [farm.lat, farm.lon, farm.place]);
  return current;
}

/** texto curto para a legenda das telas: de onde veio o ar de fora */
export function weatherSourceLabel(w: WeatherState) {
  if (w.status === "ok") return `previsão: ${w.place ?? "sua localização"}`;
  if (w.status === "carregando") return "buscando previsão…";
  if (w.status === "sem-rede") return "sem rede: previsão de exemplo";
  return "previsão de exemplo · defina o lugar em Configurações";
}

/** só nos testes: volta ao estado inicial */
export function resetWeatherForTests() {
  state = { status: "sem-local" };
  loadingFor = undefined;
  lastLoc = JSON.stringify(location() ?? null);
}
