import { describe, expect, it } from "vitest";
import { canChangeRole, canInvite, canRemove, type Member } from "./team";

const team: Member[] = [
  { id: "a", email: "dono@f.com", role: "dono", status: "ativo", me: true },
  { id: "b", email: "func@f.com", role: "funcionario", status: "ativo" },
  { id: "c", email: "tec@agromonitor.com.br", role: "tecnico", status: "ativo" },
  { id: "d", email: "novo@f.com", role: "dono", status: "convidado" },
];

describe("regras da equipe", () => {
  it("o último dono ativo não sai nem perde o papel (convidado não conta)", () => {
    expect(canRemove(team, "a")).toMatch(/pelo menos um dono/);
    expect(canChangeRole(team, "a", "funcionario")).toMatch(/Passe o papel/);
    expect(canRemove(team, "b")).toBeNull();
    expect(canChangeRole(team, "b", "dono")).toBeNull();
  });

  it("com dois donos ativos, um pode sair", () => {
    const two = team.map((m) => (m.id === "d" ? { ...m, status: "ativo" as const } : m));
    expect(canRemove(two, "a")).toBeNull();
    expect(canChangeRole(two, "a", "tecnico")).toBeNull();
  });

  it("convite exige e-mail válido e não repetido", () => {
    expect(canInvite(team, "errado")).toMatch(/e-mail válido/);
    expect(canInvite(team, "FUNC@f.com")).toMatch(/já está/);
    expect(canInvite(team, " maria@f.com ")).toBeNull();
  });
});
