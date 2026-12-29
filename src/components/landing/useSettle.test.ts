import { describe, expect, it } from "vitest";
import { settleTarget } from "./useSettle";

// três telas de 900, com a do meio ocupando três telas de rolagem
const tops = [0, 900, 3600];
const at = (y: number, down: boolean) => settleTarget(tops, 3600, 900, y, down);

describe("encaixe da rolagem", () => {
  it("segue na direção de quem rola", () => {
    expect(at(150, true)).toBe(900);
    expect(at(750, false)).toBe(0);
  });
  it("volta quando o movimento foi só um esbarrão", () => {
    expect(at(30, true)).toBe(0);
    expect(at(870, false)).toBe(900);
  });
  it("deixa livre dentro da seção mais alta que a tela", () => {
    expect(at(1700, true)).toBeNull();
    expect(at(2900, true)).toBe(3600);
    expect(at(3400, false)).toBe(2700);
  });
  it("não mexe no que já está encaixado", () => {
    expect(at(900, true)).toBeNull();
    expect(at(3600, true)).toBeNull();
  });
});
