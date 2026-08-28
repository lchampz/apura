#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import {
  ABLATION_BREAKS,
  ABLATION_COMPONENTS,
  clearAblationOverride,
  getRepoRoot,
  runEval,
  runPipeline,
  setAblation,
  type AblationComponent,
} from "@apura/engine";

interface AblationRow {
  component: AblationComponent;
  f1: number;
  deltaF1: number;
  f1Holdout: number;
  deltaF1Holdout: number;
  fieldAccuracy: number | null;
  escalationPct: number;
  whatBreaks: string;
  noImpact: boolean;
}

interface AblationResults {
  generatedAt: string;
  baseline: {
    f1: number;
    f1Holdout: number;
    fieldAccuracy: number | null;
    escalationPct: number;
    f1Train: number;
  };
  rows: AblationRow[];
}

function formatMetric(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return value.toFixed(digits);
}

function formatDelta(value: number): string {
  if (value === 0) {
    return "0.000";
  }
  return `${value > 0 ? "+" : ""}${value.toFixed(3)}`;
}

function buildMarkdownTable(results: AblationResults): string {
  const lines = [
    "| Component off | F1 | Δ F1 | Field acc | Escalation | What breaks without it |",
    "|---|---:|---:|---:|---:|---|",
  ];

  for (const row of results.rows) {
    const marker = row.noImpact ? " *(no impact)*" : "";
    lines.push(
      `| ${row.component}${marker} | ${formatMetric(row.f1)} | ${formatDelta(row.deltaF1)} | ${formatMetric(row.fieldAccuracy)} | ${formatMetric(row.escalationPct, 1)}% | ${row.whatBreaks} |`,
    );
  }

  return lines.join("\n");
}

async function evalRun(dir: string) {
  return runEval({ holdout: true, baselineDir: dir });
}

async function main(): Promise<number> {
  const repoRoot = getRepoRoot();
  const baselineDir = join(repoRoot, "data/solution");
  const outputBase = join(repoRoot, "data/ablation/runs");
  const resultsPath = join(repoRoot, "data/ablation/results.json");

  await mkdir(outputBase, { recursive: true });

  clearAblationOverride();
  delete process.env.APURA_ABLATE;

  const baselineEval = await evalRun(baselineDir);
  const baselineF1 = baselineEval.f1 ?? 0;
  const baselineHoldout = baselineEval.holdout?.holdout.f1 ?? 0;
  const baselineField = baselineEval.fieldAccuracy;
  const baselineEscalation = baselineEval.escalation.escalationPct;
  const baselineTrain = baselineEval.holdout?.train.f1 ?? 0;

  const rows: AblationRow[] = [];

  for (const component of ABLATION_COMPONENTS) {
    clearAblationOverride();
    setAblation(component);
    process.env.APURA_ABLATE = component;

    const runDir = join(outputBase, component);
    await mkdir(runDir, { recursive: true });
    await runPipeline(runDir);

    const evalResult = await evalRun(runDir);
    const f1 = evalResult.f1 ?? 0;
    const f1Holdout = evalResult.holdout?.holdout.f1 ?? 0;
    const deltaF1 = Math.round((f1 - baselineF1) * 1000) / 1000;
    const deltaF1Holdout = Math.round((f1Holdout - baselineHoldout) * 1000) / 1000;
    const noImpact =
      deltaF1 === 0 &&
      deltaF1Holdout === 0 &&
      evalResult.fieldAccuracy === baselineField &&
      evalResult.escalation.escalationPct === baselineEscalation;

    rows.push({
      component,
      f1,
      deltaF1,
      f1Holdout,
      deltaF1Holdout,
      fieldAccuracy: evalResult.fieldAccuracy,
      escalationPct: evalResult.escalation.escalationPct,
      whatBreaks: ABLATION_BREAKS[component],
      noImpact,
    });

    console.log(
      `ablation ${component}: F1=${formatMetric(f1)} Δ=${formatDelta(deltaF1)} holdout=${formatMetric(f1Holdout)} escalation=${formatMetric(evalResult.escalation.escalationPct, 1)}%${noImpact ? " (no impact)" : ""}`,
    );
  }

  clearAblationOverride();
  delete process.env.APURA_ABLATE;

  rows.sort((a, b) => a.deltaF1 - b.deltaF1);

  const results: AblationResults = {
    generatedAt: new Date().toISOString().slice(0, 10),
    baseline: {
      f1: baselineF1,
      f1Holdout: baselineHoldout,
      fieldAccuracy: baselineField,
      escalationPct: baselineEscalation,
      f1Train: baselineTrain,
    },
    rows,
  };

  await writeFile(resultsPath, `${JSON.stringify(results, null, 2)}\n`, "utf-8");

  console.log("\nComponent ablation (sorted by F1 impact, offline eval 2026-08-28):\n");
  console.log(buildMarkdownTable(results));
  console.log(`\nSaved ${resultsPath}`);

  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
