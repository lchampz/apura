import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";

import { getGabaritoDir, getRepoRoot, getSolutionDir } from "../paths.js";
import { EditionSchema, GabaritoSchema } from "../types/index.js";
import {
  TRAIN_CASES,
  calculateF1,
  calculateF1Acts,
  calculateFieldAccuracy,
  calculateSilenceMetrics,
  pairActs,
  runEval,
} from "./run.js";
import { relevantActs } from "./match.js";

async function listGabaritoCaseIds(): Promise<string[]> {
  const entries = await readdir(getGabaritoDir());
  return entries
    .filter((name) => name.endsWith(".json") && name !== "HOLDOUT.json")
    .map((name) => basename(name, ".json"))
    .sort();
}

async function expectedSilenceMetrics(baselineDir?: string) {
  const repoRoot = getRepoRoot();
  const evalDir = baselineDir
    ? baselineDir.startsWith("/")
      ? baselineDir
      : join(repoRoot, baselineDir)
    : getSolutionDir();
  const details = [];

  for (const caseId of await listGabaritoCaseIds()) {
    const gabaritoRaw = JSON.parse(
      await readFile(join(getGabaritoDir(), `${caseId}.json`), "utf-8"),
    );
    const gabarito = GabaritoSchema.parse(gabaritoRaw);
    const expected = relevantActs(gabarito.atos).length;
    let obtained = 0;

    try {
      const editionRaw = JSON.parse(await readFile(join(evalDir, `${caseId}.json`), "utf-8"));
      obtained = EditionSchema.parse(editionRaw).atos.length;
    } catch {
      obtained = 0;
    }

    details.push({ caseId, f1: 0, expected, obtained });
  }

  return calculateSilenceMetrics(details);
}

describe("runEval holdout split", () => {
  it("reports train and holdout partitions", async () => {
    const result = await runEval({ holdout: true });
    expect(result.holdout).toBeDefined();
    expect(TRAIN_CASES.size).toBe(5);
    expect(result.holdout!.train.cases).toBe(TRAIN_CASES.size);
    expect(result.holdout!.holdout.cases).toBe(result.gabaritos - TRAIN_CASES.size);
    expect(result.holdout!.train.cases + result.holdout!.holdout.cases).toBe(result.gabaritos);
  });
});

describe("calculateF1Acts", () => {
  it("returns perfect F1 for identical evidence", () => {
    const expected = { evidencia_trecho: "contrato aditivo dispensa 001" };
    const obtained = { evidencia_trecho: "contrato aditivo dispensa 001" };
    const expectedKeys = new Set(["contrato aditivo dispensa 001"]);
    const obtainedKeys = new Set(["contrato aditivo dispensa 001"]);

    expect(calculateF1(expectedKeys, obtainedKeys)).toBe(1.0);
    expect(pairActs([expected], [obtained])).toHaveLength(1);
  });

  it("penalizes false positives", () => {
    const expected = [
      {
        evidencia_trecho: "contrato aditivo dispensa 001",
        contratado_cnpj: "11.111.111/0001-11",
      },
    ];
    const obtained = [
      {
        evidencia_trecho: "contrato aditivo dispensa 001",
        contratado_cnpj: "11.111.111/0001-11",
      },
      {
        evidencia_trecho: "falso positivo aposentadoria",
        contratado_cnpj: null,
      },
    ];
    const f1 = calculateF1Acts(expected, obtained);
    expect(f1).toBeGreaterThan(0.5);
    expect(f1).toBeLessThan(0.75);
  });

  it("handles empty partitions", () => {
    expect(calculateF1Acts([], [{ evidencia_trecho: "fp1" }])).toBe(0.0);
    expect(calculateF1Acts([], [])).toBe(1.0);
  });
});

describe("calculateFieldAccuracy", () => {
  it("scores CNPJ and fundamento overlap", () => {
    const gabarito = {
      atos: [
        {
          tipo: "dispensa_licitacao",
          contratado_cnpj: "06.121.325/0001-09",
          fundamento: "Lei 14.133/2021",
          evidencia_trecho: "inexigibilidade serquip",
          relevante: true,
        },
      ],
    };
    const output = {
      atos: [
        {
          tipo: "dispensa_licitacao",
          contratado_cnpj: "06.121.325/0001-09",
          fundamento: "Lei Federal nº 14.133/2021 (art. 74, inciso II)",
          evidencia_trecho: "inexigibilidade serquip resíduos",
        },
      ],
    };

    const accuracy = calculateFieldAccuracy(gabarito, output);
    expect(accuracy).not.toBeNull();
    expect(accuracy!).toBeGreaterThanOrEqual(0.66);
  });
});

describe("calculateSilenceMetrics", () => {
  it("counts empty gabarito days and false-positive acts", () => {
    const metrics = calculateSilenceMetrics([
      { caseId: "a", f1: 1.0, expected: 0, obtained: 0 },
      { caseId: "b", f1: 0.0, expected: 0, obtained: 2 },
      { caseId: "c", f1: 1.0, expected: 2, obtained: 2 },
    ]);

    expect(metrics.emptyGabaritoCases).toBe(2);
    expect(metrics.falsePositiveActs).toBe(2);
    expect(metrics.correctSilenceCases).toBe(1);
    expect(metrics.correctSilenceRate).toBe(0.5);
  });
});

describe("runEval", () => {
  it("returns global metrics against existing gabarito", async () => {
    const result = await runEval();
    expect(result.gabaritos).toBeGreaterThan(0);
    expect(result.f1).not.toBeNull();
    expect(result.status).toBe("ok");
  });

  it("reports silence metrics for solution and baseline", async () => {
    const expectedSolutionSilence = await expectedSilenceMetrics();
    const expectedBaselineSilence = await expectedSilenceMetrics("data/baseline-llm");
    const solution = await runEval();
    const baseline = await runEval({ baselineDir: "data/baseline-llm" });

    expect(solution.silence).toEqual(expectedSolutionSilence);
    expect(baseline.silence).toEqual(expectedBaselineSilence);
    expect(solution.silence.emptyGabaritoCases).toBeGreaterThan(0);
    expect(solution.silence.correctSilenceRate).toBeGreaterThanOrEqual(
      baseline.silence.correctSilenceRate,
    );
  });
});
