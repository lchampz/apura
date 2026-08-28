import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyTypeCorrections,
  filterActs,
  isFalsePositive,
  loadMemory,
  saveMemory,
} from "./index.js";

const TERESINA = "2211001";

describe("loadMemory", () => {
  it("loads Teresina seed memory", async () => {
    const mem = await loadMemory(TERESINA);
    expect(mem.territory_id).toBe(TERESINA);
    expect(mem.false_positive_patterns.length).toBeGreaterThanOrEqual(3);
    expect(
      mem.layout_hints.some(
        (hint) => hint.toLowerCase().includes("designação") || hint.toLowerCase().includes("designacao"),
      ),
    ).toBe(true);
  });

  it("returns empty memory for unknown municipality", async () => {
    const mem = await loadMemory("9999999");
    expect(mem.false_positive_patterns).toEqual([]);
    expect(mem.layout_hints).toEqual([]);
  });
});

describe("saveMemory", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = join(tmpdir(), `apura-memoria-${Date.now()}`);
    await mkdir(tempDir, { recursive: true });
    vi.stubEnv("APURA_MEMORIA_DIR", tempDir);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("persists and reloads memory", async () => {
    await saveMemory("1234567", {
      false_positive_patterns: ["(?i)teste fp"],
      layout_hints: ["hint layout"],
      corrected_types: [{ when_pattern: "(?i)x", tipo: "expediente" }],
    });
    const loaded = await loadMemory("1234567");
    expect(loaded.false_positive_patterns).toEqual(["(?i)teste fp"]);
    expect(loaded.layout_hints).toEqual(["hint layout"]);
    await writeFile(join(tempDir, "1234567.json"), "");
  });
});

describe("isFalsePositive", () => {
  it("filters fiscal designation ordinance", async () => {
    const mem = await loadMemory(TERESINA);
    const act = {
      tipo: "dispensa_licitacao",
      evidencia_trecho:
        "PORTARIA Nº 05/2021. Dispõe sobre a designação de Gestor e Fiscal do Contrato nº 03/2021",
    };
    const result = isFalsePositive(act, mem, { gazetteDate: "2021-05-05" });
    expect(result.suppress).toBe(true);
    expect(result.reason).toBe("designacao_fiscal_contrato");
  });

  it("keeps legitimate contract extract", async () => {
    const mem = await loadMemory(TERESINA);
    const act = {
      tipo: "dispensa_licitacao",
      evidencia_trecho:
        "EXTRATO DO CONTRATO Nº 005/2021 – SDU/LESTE-PMT. CONCORRÊNCIA Nº 024/2020",
    };
    const result = isFalsePositive(act, mem, { gazetteDate: "2021-05-05" });
    expect(result.suppress).toBe(false);
  });

  it("filters generic republication by year", () => {
    const mem = {
      territory_id: "x",
      false_positive_patterns: [{ kind: "republicacao_ano_anterior", reason: "republicacao" }],
      layout_hints: [],
      corrected_types: [],
    };
    const act = {
      tipo: "nomeacao",
      evidencia_trecho: "2 DOM - Teresina - Ano 2017 - nº 2.141 aposentadoria",
    };
    const result = isFalsePositive(act, mem, { gazetteDate: "2021-10-11" });
    expect(result.suppress).toBe(true);
    expect(result.reason).toBe("republicacao");
  });
});

describe("filterActs", () => {
  it("splits kept and suppressed acts", async () => {
    const acts = [
      {
        tipo: "dispensa_licitacao",
        evidencia_trecho: "EXTRATO DO CONTRATO Nº 001/2021",
      },
      {
        tipo: "dispensa_licitacao",
        evidencia_trecho: "Dispõe sobre a designação de Gestor e Fiscal do Contrato",
      },
    ];
    const { kept, suppressed } = await filterActs(acts, TERESINA, {
      gazetteDate: "2021-05-05",
      log: false,
    });
    expect(kept).toHaveLength(1);
    expect(suppressed).toHaveLength(1);
    expect(suppressed[0]!.motivo_memoria).toBe("designacao_fiscal_contrato");
  });
});

describe("applyTypeCorrections", () => {
  it("corrects collaboration term type", async () => {
    const mem = await loadMemory(TERESINA);
    const act = {
      tipo: "dispensa_licitacao",
      evidencia_trecho: "TERMO DE COLABORAÇÃO Nº 03/2020",
    };
    const out = applyTypeCorrections(act, mem);
    expect(out.tipo).toBe("outros_relevantes");
    expect(out.tipo_corrigido_memoria).toBe(true);
  });
});
