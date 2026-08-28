import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getCasesDir } from "../paths.js";
import { segment } from "../reader/index.js";
import { StubLlmClassifier, classifyBlockHybrid, isAmbiguous } from "./llm-classifier.js";

describe("isAmbiguous", () => {
  it("returns true for mid-range confidence", () => {
    const act = { confianca: 0.5, tipo: "expediente", texto: "texto neutro" };
    expect(isAmbiguous(act)).toBe(true);
  });

  it("returns false for high confidence dispensa", () => {
    const act = { confianca: 0.9, tipo: "dispensa_licitacao", texto: "dispensa" };
    expect(isAmbiguous(act)).toBe(false);
  });
});

describe("StubLlmClassifier", () => {
  it("keeps rule result offline", async () => {
    const block = {
      indice: 0,
      texto:
        "2º Termo Aditivo ao Contrato nº 001/2022 – Procedimento de Contratação: " +
        "Dispensa nº 001/2022 – Contratado: Matias Ltda (CNPJ nº 14.813.501/0001-00)",
    };
    const stub = new StubLlmClassifier();
    const out = await stub.classifyAmbiguous(block, { dataDiario: "2024-02-29" });
    expect(out.llm_usado).toBe(false);
    expect(out.classificador).toBe("regras_stub");
    expect(out.relevante).toBe(true);
  });
});

describe("classifyBlockHybrid", () => {
  it("classifies clear dispensa without LLM", async () => {
    const block = {
      indice: 0,
      texto: "DISPENSA DE LICITAÇÃO nº 001/2024. Contrato firmado.",
    };
    const out = await classifyBlockHybrid(block, { gazetteDate: "2024-02-29" });
    expect(out.tipo).toBe("dispensa_licitacao");
    expect(out.llm_usado).toBe(false);
  });

  it("uses fixture LLM for Teresina ambiguous block", async () => {
    process.env.APURA_USE_FIXTURES = "1";
    delete process.env.LLM_API_KEY;

    const text = await readFile(join(getCasesDir(), "2211001_2021-10-11.txt"), "utf-8");
    const block = segment(text)[10]!;
    const out = await classifyBlockHybrid(block, { gazetteDate: "2021-10-11" });
    expect(out.llm_usado).toBe(true);
    expect(out.classificador).toBe("llm_hibrido");
    expect(out.tipo).toBe("dispensa_licitacao");
    expect(out.relevante).toBe(true);
  });
});
