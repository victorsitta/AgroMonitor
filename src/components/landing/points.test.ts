import { describe, expect, it } from "vitest";
import { minPoints, soyVolume, spreadPoints } from "./points";

describe("pontos de medição", () => {
  it("bate com o exemplo do site: 500 t, 650 m³, 5 pontos", () => {
    expect(soyVolume(500)).toBe(650);
    expect(minPoints(500)).toBe(5);
  });

  it("o desenho mostra exatamente os pontos da conta", () => {
    for (let tons = 100; tons <= 3000; tons += 100) {
      const points = minPoints(tons);
      expect(spreadPoints(points).reduce((a, b) => a + b, 0)).toBe(points);
    }
  });
});
