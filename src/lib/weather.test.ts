import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CACHE_MS, cacheKey, fetchForecast, forecastUrl, geocode, parseForecast, weatherAt } from "@/lib/weather";

const sample = {
  hourly: {
    time: ["2026-12-29T10:00", "2026-12-29T11:00", "2026-12-29T12:00"],
    temperature_2m: [21.4, 23.1, null],
    relative_humidity_2m: [70, 64, 60],
  },
};

const okResponse = (json: unknown) => ({ ok: true, json: async () => json }) as Response;

describe("previsão do tempo (Open-Meteo)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("lê a resposta por hora e pula horas sem valor", () => {
    const f = parseForecast(sample, -21.17, -47.81, 1000);
    expect(f?.hours).toHaveLength(2);
    expect(f?.hours[0]).toMatchObject({ temp: 21.4, hum: 70, at: new Date("2026-12-29T10:00").getTime() });
    expect(f?.fetchedAt).toBe(1000);
  });

  it("devolve undefined para resposta vazia ou torta", () => {
    expect(parseForecast(undefined, 0, 0)).toBeUndefined();
    expect(parseForecast({ hourly: {} }, 0, 0)).toBeUndefined();
    expect(parseForecast({ hourly: { time: [], temperature_2m: [], relative_humidity_2m: [] } }, 0, 0)).toBeUndefined();
  });

  it("pede 2 dias para trás e 2 para a frente no fuso de São Paulo", () => {
    const url = new URL(forecastUrl(-21.1704, -47.8103));
    expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect(url.searchParams.get("past_days")).toBe("2");
    expect(url.searchParams.get("forecast_days")).toBe("2");
    expect(url.searchParams.get("timezone")).toBe("America/Sao_Paulo");
    expect(url.searchParams.get("hourly")).toBe("temperature_2m,relative_humidity_2m");
  });

  it("busca uma vez e usa o cache por 1 h", async () => {
    const fetchMock = vi.fn(async () => okResponse(sample));
    const now = Date.now();
    const first = await fetchForecast(-21.17, -47.81, fetchMock as unknown as typeof fetch, now);
    const second = await fetchForecast(-21.17, -47.81, fetchMock as unknown as typeof fetch, now + 10 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second?.hours).toEqual(first?.hours);
    expect(localStorage.getItem(cacheKey(-21.17, -47.81))).toBeTruthy();
    // passou 1 h: busca de novo
    await fetchForecast(-21.17, -47.81, fetchMock as unknown as typeof fetch, now + CACHE_MS + 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sem rede devolve undefined e não grava cache", async () => {
    const failing = vi.fn(async () => {
      throw new Error("offline");
    });
    expect(await fetchForecast(-10, -50, failing as unknown as typeof fetch)).toBeUndefined();
    expect(localStorage.getItem(cacheKey(-10, -50))).toBeNull();
    const notOk = vi.fn(async () => ({ ok: false, json: async () => ({}) }) as Response);
    expect(await fetchForecast(-10, -50, notOk as unknown as typeof fetch)).toBeUndefined();
  });

  it("acha a hora mais perto, até 90 min de distância", () => {
    const f = parseForecast(sample, 0, 0)!;
    const t10 = new Date("2026-12-29T10:00").getTime();
    expect(weatherAt(f, t10 + 20 * 60_000)?.temp).toBe(21.4);
    expect(weatherAt(f, t10 + 40 * 60_000)?.temp).toBe(23.1);
    expect(weatherAt(f, t10 + 5 * 3_600_000)).toBeUndefined();
    expect(weatherAt(undefined, t10)).toBeUndefined();
  });

  it("lista cidades do Brasil com estado", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toContain("country=BR");
      expect(url).toContain("name=Ribeir");
      return okResponse({ results: [{ name: "Ribeirão Preto", admin1: "São Paulo", latitude: -21.17, longitude: -47.81 }] });
    });
    const places = await geocode("Ribeirão Preto", fetchMock as unknown as typeof fetch);
    expect(places).toEqual([{ name: "Ribeirão Preto", admin: "São Paulo", lat: -21.17, lon: -47.81, label: "Ribeirão Preto, São Paulo" }]);
    expect(await geocode("a", fetchMock as unknown as typeof fetch)).toEqual([]);
  });
});
