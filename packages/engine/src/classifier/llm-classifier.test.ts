import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getFixturesDir } from "../paths.js";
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

  it("uses fixture LLM when block text matches cached prompt", async () => {
    process.env.APURA_USE_FIXTURES = "1";
    delete process.env.LLM_API_KEY;

    const fixturePath = join(getFixturesDir(), "51d90e178e4951ae.json");
    const payload = JSON.parse(await readFile(fixturePath, "utf-8")) as {
      prompt: string;
      response: string;
    };
    const blockText = payload.prompt.split("Bloco:\n")[1]?.replace(/\n$/, "") ?? "";
    const expected = JSON.parse(payload.response.match(/\{[\s\S]*\}/)![0]) as {
      tipo: string;
      relevante: boolean;
    };

    const out = await classifyBlockHybrid({ indice: 0, texto: blockText }, { gazetteDate: "2021-10-11" });
    expect(out.llm_usado).toBe(true);
    expect(out.classificador).toBe("llm_hibrido");
    expect(out.tipo).toBe(expected.tipo);
    expect(out.relevante).toBe(expected.relevante);
  });
});
