import { describe, expect, it } from "vitest";
import { newSiloCode } from "./silos";

describe("código do silo novo no banco", () => {
  it("sai do nome, sem acento nem espaço", () => {
    expect(newSiloCode("Silo do Açude", [])).toBe("silo-do-acude");
    expect(newSiloCode("Silo G", [])).toBe("silo-g");
  });
  it("não repete um que a fazenda já tem", () => {
    expect(newSiloCode("G", ["silo-g", "silo-g-2"])).toBe("silo-g-3");
  });
  it("não usa os códigos reservados do exemplo", () => {
    expect(newSiloCode("A", [])).toBe("silo-a-2");
  });
});
