import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";

import { getBaselineDir, getCasesDir, getGabaritoDir, getRepoRoot } from "../paths.js";
import { EditionSchema, GabaritoSchema, type Act } from "../types/index.js";
import {
  TRAIN_CASES,
  calculateF1Acts,
  calculateFieldAccuracy,
  relevantActs,
} from "./match.js";

export { TRAIN_CASES } from "./match.js";
export {
  actsMatch,
  calculateF1,
  calculateF1Acts,
  calculateFieldAccuracy,
  pairActs,
} from "./match.js";

export interface CaseEvalDetail {
  caseId: string;
  f1: number;
  expected: number;
  obtained: number;
}

export interface PartitionEvalResult {
  gabaritos: number;
  casesCovered: number;
  expectedActs: number;
  detectedActs: number;
  f1: number;
  f1PerCase: number[];
  fieldAccuracy: number | null;
  missingBaseline: boolean;
  details: CaseEvalDetail[];
}

export interface EscalationMetrics {
  totalClassifiedActs: number;
  actsUnderReview: number;
  escalationPct: number;
}

export interface HoldoutEvalResult {
  train: {
    cases: number;
    f1: number;
    fieldAccuracy: number | null;
    expectedActs: number;
    detectedActs: number;
  };
  holdout: {
    cases: number;
    f1: number;
    fieldAccuracy: number | null;
    expectedActs: number;
    detectedActs: number;
  };
  trainCaseIds: string[];
  holdoutFailures: CaseEvalDetail[];
}

export interface EvalResult {
  status: string;
  casesDownloaded: number;
  gabaritos: number;
  casesCovered?: number;
  expectedActs?: number;
  detectedActs?: number;
  f1: number | null;
  f1PerCase?: number[];
  fieldAccuracy: number | null;
  escalation: EscalationMetrics;
  message: string | null;
  holdout?: HoldoutEvalResult;
}

function average(values: number[]): number | null {
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

async function listGabaritoFiles(gabaritoDir = getGabaritoDir()): Promise<string[]> {
  const entries = await readdir(gabaritoDir);
  return entries
    .filter((name) => name.endsWith(".json") && name !== "HOLDOUT.json")
    .sort()
    .map((name) => join(gabaritoDir, name));
}

function resolveBaselineDir(baselineDir?: string): string {
  if (!baselineDir) {
    return getBaselineDir();
  }
  return baselineDir.startsWith("/") ? baselineDir : join(getRepoRoot(), baselineDir);
}

async function loadBaseline(caseId: string, baselineDir?: string) {
  const dir = resolveBaselineDir(baselineDir);
  try {
    const raw = await readFile(join(dir, `${caseId}.json`), "utf-8");
    return EditionSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function countCases(casesDir = getCasesDir()): Promise<number> {
  const entries = await readdir(casesDir);
  return entries.filter((name) => name.endsWith(".txt")).length;
}

function escalationFromBaseline(acts: Act[]): { total: number; escalated: number } {
  const total = acts.length;
  const escalated = acts.filter((act) => act.em_apuracao === true || act.verificado === false).length;
  return { total, escalated };
}

async function evaluatePartition(
  gabaritoPaths: string[],
  baselineDir?: string,
): Promise<PartitionEvalResult> {
  const f1PerCase: number[] = [];
  const fieldAccuracyPerCase: number[] = [];
  let casesCovered = 0;
  let expectedActs = 0;
  let detectedActs = 0;
  let missingBaseline = false;
  const details: CaseEvalDetail[] = [];

  for (const gabaritoPath of gabaritoPaths) {
    const caseId = basename(gabaritoPath, ".json");
    const gabaritoRaw = JSON.parse(await readFile(gabaritoPath, "utf-8"));
    const gabarito = GabaritoSchema.parse(gabaritoRaw);
    const baseline = await loadBaseline(caseId, baselineDir);
    const expectedList = relevantActs(gabarito.atos);
    const obtainedList = baseline?.atos ?? [];

    if (!baseline) {
      missingBaseline = true;
    }
    if (expectedList.length > 0 || obtainedList.length > 0) {
      casesCovered += 1;
    }

    expectedActs += expectedList.length;
    detectedActs += obtainedList.length;
    const f1 = calculateF1Acts(expectedList, obtainedList);
    f1PerCase.push(f1);
    details.push({
      caseId,
      f1,
      expected: expectedList.length,
      obtained: obtainedList.length,
    });

    if (baseline && expectedList.length > 0) {
      const accuracy = calculateFieldAccuracy(gabarito, baseline);
      if (accuracy !== null) {
        fieldAccuracyPerCase.push(accuracy);
      }
    }
  }

  return {
    gabaritos: gabaritoPaths.length,
    casesCovered,
    expectedActs,
    detectedActs,
    f1: average(f1PerCase) ?? 0,
    f1PerCase,
    fieldAccuracy: average(fieldAccuracyPerCase),
    missingBaseline,
    details,
  };
}

async function computeGlobalEscalation(
  gabaritoPaths: string[],
  baselineDir?: string,
): Promise<EscalationMetrics> {
  let totalClassifiedActs = 0;
  let actsUnderReview = 0;

  for (const gabaritoPath of gabaritoPaths) {
    const caseId = basename(gabaritoPath, ".json");
    const baseline = await loadBaseline(caseId, baselineDir);
    const metrics = escalationFromBaseline(baseline?.atos ?? []);
    totalClassifiedActs += metrics.total;
    actsUnderReview += metrics.escalated;
  }

  const escalationPct =
    totalClassifiedActs > 0
      ? Math.round((100.0 * actsUnderReview) / totalClassifiedActs * 10) / 10
      : 0;

  return {
    totalClassifiedActs,
    actsUnderReview,
    escalationPct,
  };
}

export async function runEval(
  options: { holdout?: boolean; baselineDir?: string } = {},
): Promise<EvalResult> {
  const baselineDir = options.baselineDir;
  const gabaritoPaths = await listGabaritoFiles();
  const casesDownloaded = await countCases();

  if (gabaritoPaths.length === 0) {
    return {
      status: "placeholder",
      casesDownloaded,
      gabaritos: 0,
      f1: null,
      fieldAccuracy: null,
      escalation: {
        totalClassifiedActs: 0,
        actsUnderReview: 0,
        escalationPct: 0,
      },
      message: "Manual gabarito pending — see docs/09 - Gabarito e Rotulagem.md",
    };
  }

  const globalEval = await evaluatePartition(gabaritoPaths, baselineDir);
  const escalation = await computeGlobalEscalation(gabaritoPaths, baselineDir);

  let status = "ok";
  let message: string | null = null;

  const totalActsInGabarito = await Promise.all(
    gabaritoPaths.map(async (path) => {
      const raw = JSON.parse(await readFile(path, "utf-8"));
      return (raw.atos as Act[] | undefined)?.length ?? 0;
    }),
  ).then((counts) => counts.reduce((sum, count) => sum + count, 0));

  const labelingPending = totalActsInGabarito === 0 && globalEval.expectedActs === 0;
  if (labelingPending) {
    status = "awaiting_labeling";
    message = "Gabaritos exist but atos[] empty — F1=0 baseline until manual labeling";
  } else if (globalEval.missingBaseline) {
    status = "awaiting_baseline";
    message = "Gabarito labeled — run npm run baseline before eval";
  }

  const result: EvalResult = {
    status,
    casesDownloaded,
    gabaritos: globalEval.gabaritos,
    casesCovered: globalEval.casesCovered,
    expectedActs: globalEval.expectedActs,
    detectedActs: globalEval.detectedActs,
    f1: globalEval.f1,
    f1PerCase: globalEval.f1PerCase,
    fieldAccuracy: globalEval.fieldAccuracy,
    escalation,
    message,
  };

  if (options.holdout) {
    const trainPaths = gabaritoPaths.filter((path) => TRAIN_CASES.has(basename(path, ".json")));
    const holdoutPaths = gabaritoPaths.filter((path) => !TRAIN_CASES.has(basename(path, ".json")));
    const trainEval = await evaluatePartition(trainPaths, baselineDir);
    const holdoutEval = await evaluatePartition(holdoutPaths, baselineDir);

    result.holdout = {
      train: {
        cases: trainPaths.length,
        f1: trainEval.f1,
        fieldAccuracy: trainEval.fieldAccuracy,
        expectedActs: trainEval.expectedActs,
        detectedActs: trainEval.detectedActs,
      },
      holdout: {
        cases: holdoutPaths.length,
        f1: holdoutEval.f1,
        fieldAccuracy: holdoutEval.fieldAccuracy,
        expectedActs: holdoutEval.expectedActs,
        detectedActs: holdoutEval.detectedActs,
      },
      trainCaseIds: [...TRAIN_CASES].sort(),
      holdoutFailures: holdoutEval.details.filter((detail) => detail.f1 < 1.0),
    };
  }

  return result;
}
