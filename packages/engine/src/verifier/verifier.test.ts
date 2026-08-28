import { describe, expect, it } from "vitest";

import { verifyAct } from "./index.js";

describe("verifyAct", () => {
  it("accepts literal evidence", () => {
    const text = "2º Termo Aditivo ao Contrato nº 001/2022 – Dispensa nº 001/2022";
    const act = {
      relevante: true,
      tipo: "dispensa_licitacao",
      confianca: 0.7,
      evidencia_trecho: "2º Termo Aditivo ao Contrato nº 001/2022",
    };
    const out = verifyAct(act, text);
    expect(out.verificado).toBe(true);
    expect(out.confianca).toBeGreaterThan(0.7);
    expect(out.similaridade_score).toBeDefined();
  });

  it("flags low similarity as under review", () => {
    const text = "PORTARIA DE NOMEAÇÃO do servidor João Silva";
    const act = {
      relevante: true,
      tipo: "nomeacao",
      confianca: 0.55,
      evidencia_trecho: "DISPENSA DE LICITAÇÃO contrato emergencial",
    };
    const out = verifyAct(act, text);
    expect(out.verificado).toBe(false);
    expect(out.em_apuracao).toBe(true);
  });

  it("drops confidence when evidence is missing", () => {
    const act = {
      relevante: true,
      confianca: 0.8,
      evidencia_trecho: "texto inventado que não existe no diário",
    };
    const out = verifyAct(act, "conteúdo real do diário oficial");
    expect(out.verificado).toBe(false);
    expect(out.confianca!).toBeLessThan(0.5);
  });
});
