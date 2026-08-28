import { describe, expect, it } from "vitest";

import { fiscalRelevanceScore, limitDiaryActs } from "./index.js";

describe("fiscalRelevanceScore", () => {
  it("prefers contract extract with value", () => {
    const extract = {
      tipo: "dispensa_licitacao",
      valor: 421_947.4,
      contratado_cnpj: "07.137.727/0001-64",
      evidencia_trecho: "EXTRATO DO CONTRATO Nº 005/2021",
    };
    const amendment = {
      tipo: "dispensa_licitacao",
      valor: null,
      evidencia_trecho: "TERMO ADITIVO Nº 003 AO CONTRATO Nº 085/2019",
    };
    expect(fiscalRelevanceScore(extract)).toBeGreaterThan(fiscalRelevanceScore(amendment));
  });
});

describe("limitDiaryActs", () => {
  it("caps dense gazette to top 3 fiscal acts", () => {
    const acts = [
      { tipo: "dispensa_licitacao", valor: 10.0, evidencia_trecho: "TERMO ADITIVO" },
      { tipo: "dispensa_licitacao", valor: 500_000.0, evidencia_trecho: "EXTRATO DO CONTRATO Nº 1" },
      { tipo: "dispensa_licitacao", valor: 400_000.0, evidencia_trecho: "EXTRATO DO CONTRATO Nº 2" },
      { tipo: "dispensa_licitacao", valor: 300_000.0, evidencia_trecho: "EXTRATO DO CONTRATO Nº 3" },
      { tipo: "dispensa_licitacao", valor: 200_000.0, evidencia_trecho: "EXTRATO DO CONTRATO Nº 4" },
      { tipo: "dispensa_licitacao", valor: 100_000.0, evidencia_trecho: "EXTRATO DO CONTRATO Nº 5" },
    ];
    const out = limitDiaryActs(acts, { charsDiario: 90_000 });
    expect(out).toHaveLength(3);
    expect(out.every((act) => act.evidencia_trecho!.includes("EXTRATO DO CONTRATO"))).toBe(true);
  });

  it("does not cap short gazettes", () => {
    const acts = Array.from({ length: 6 }, () => ({
      tipo: "dispensa_licitacao",
      valor: 1.0,
      evidencia_trecho: "EXTRATO DO CONTRATO",
    }));
    expect(limitDiaryActs(acts, { charsDiario: 2_000 })).toHaveLength(6);
  });
});
