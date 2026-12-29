import { describe, expect, it } from "vitest";
import { EMAIL_TEMPLATE_LABEL, EMAIL_TEMPLATES, fmtNum, renderEmail, sampleEmailData, type EmailDataMap } from "../../supabase/functions/_shared/emailTemplates";

const common = { farmName: "Fazenda Santa Luzia", appUrl: "https://agromonitor.com.br/" };

describe("modelos de e-mail", () => {
  it.each(EMAIL_TEMPLATES)("%s renderiza assunto, HTML em tabela e texto sem tags", (t) => {
    const mail = renderEmail(t, sampleEmailData(t, common));
    expect(mail.subject.length).toBeGreaterThan(5);
    expect(mail.html).toContain("<!DOCTYPE html>");
    expect(mail.html).toContain("<table");
    expect(mail.html).toContain("AgroMonitor");
    expect(mail.html).toContain("Fazenda Santa Luzia");
    expect(mail.html).toContain("Ajustar avisos");
    expect(mail.html).not.toMatch(/undefined|NaN|\[object/);
    expect(mail.text).not.toMatch(/<[a-z!/][^>]*>/i);
    expect(mail.text).not.toContain("undefined");
    expect(mail.text).toContain("Fazenda Santa Luzia");
    expect(EMAIL_TEMPLATE_LABEL[t]).toBeTruthy();
  });

  it("o aviso leva a situação em palavra, os passos numerados e o botão para o silo", () => {
    const data = sampleEmailData("aviso-alerta", common);
    const mail = renderEmail("aviso-alerta", { ...data, level: "critico", siloId: "silo d" });
    expect(mail.subject).toMatch(/^Crítico: /);
    expect(mail.html).toContain(">Crítico<");
    expect(mail.html).toContain("1.");
    expect(mail.html).toContain("/dashboard/silos/silo%20d");
    expect(mail.text).toContain("O que fazer:");
    expect(mail.text).toContain("1. Avise o responsável técnico agora");
  });

  it("escapa HTML vindo dos dados e tira a barra final do endereço", () => {
    const mail = renderEmail("teste", { ...common, farmName: "Fazenda <b>X</b> & Cia", mode: "exemplo" });
    expect(mail.html).not.toContain("<b>X</b>");
    expect(mail.html).toContain("Fazenda &lt;b&gt;X&lt;/b&gt; &amp; Cia");
    expect(mail.html).toContain("https://agromonitor.com.br/dashboard/settings?aba=emails");
    expect(mail.html).not.toContain("agromonitor.com.br//");
  });

  it("o resumo lista cada silo e diz que sem aviso não é tudo certo", () => {
    const data: EmailDataMap["resumo-diario"] = { ...common, date: "segunda-feira, 5 de janeiro", silos: [{ name: "Silo A", grain: "Soja", maxTemp: 22.84, situation: "normal", openAlerts: 0 }], loads: [], todo: [] };
    const mail = renderEmail("resumo-diario", data);
    expect(mail.subject).toBe("Resumo de segunda-feira, 5 de janeiro · Fazenda Santa Luzia");
    expect(mail.html).toContain("Silo A");
    expect(mail.html).toContain("22,8 °C");
    expect(mail.html).toContain("Nenhuma carga marcada para hoje");
    expect(mail.html).toMatch(/Sem aviso não quer dizer tudo certo/);
    expect(mail.text).toContain("- Silo A (Soja): 22,8 °C · Normal · 0 aviso(s) aberto(s)");
  });

  it("formata números em português", () => {
    expect(fmtNum(36.92)).toBe("36,9");
    expect(fmtNum(37)).toBe("37");
    expect(fmtNum(1480.5)).toBe("1.480,5");
    expect(fmtNum(Number.NaN)).toBe("—");
  });

  it("modelo desconhecido dá erro claro", () => {
    expect(() => renderEmail("nada" as never, {} as never)).toThrow(/desconhecido/);
  });
});
