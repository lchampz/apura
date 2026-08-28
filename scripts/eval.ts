#!/usr/bin/env node
import { runEval } from "@apura/engine";

function formatMetric(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined) return "—";
  return value.toFixed(digits);
}

function parseBaselineDir(): string | undefined {
  const index = process.argv.indexOf("--baseline-dir");
  if (index === -1) {
    return undefined;
  }
  return process.argv[index + 1];
}

async function main(): Promise<number> {
  const holdout = process.argv.includes("--holdout");
  const baselineDir = parseBaselineDir();
  const result = await runEval({ holdout, baselineDir });

  console.log("Apura — Eval Harness");
  console.log("─".repeat(48));
  console.log(`Status              ${result.status}`);
  console.log(`Cases downloaded    ${result.casesDownloaded}`);
  console.log(`Gabaritos           ${result.gabaritos}`);
  console.log(`Cases covered       ${result.casesCovered ?? "—"}`);
  console.log(`Expected acts       ${result.expectedActs ?? "—"}`);
  console.log(`Detected acts       ${result.detectedActs ?? "—"}`);
  console.log(`F1                  ${formatMetric(result.f1)}`);
  console.log(`Field accuracy      ${formatMetric(result.fieldAccuracy)}`);
  console.log(
    `Human escalation    ${formatMetric(result.escalation.escalationPct, 1)}% (${result.escalation.actsUnderReview}/${result.escalation.totalClassifiedActs} acts)`,
  );
  console.log(`Empty-gab cases       ${result.silence.emptyGabaritoCases}`);
  console.log(`FP acts (empty days)  ${result.silence.falsePositiveActs}`);
  console.log(
    `Correct silence rate  ${formatMetric(result.silence.correctSilenceRate)} (${result.silence.correctSilenceCases}/${result.silence.emptyGabaritoCases})`,
  );

  if (holdout && result.holdout) {
    const ho = result.holdout;
    console.log("─".repeat(48));
    console.log(`F1 train            ${formatMetric(ho.train.f1)} (${ho.train.cases} cases)`);
    console.log(`F1 holdout          ${formatMetric(ho.holdout.f1)} (${ho.holdout.cases} cases)`);
    for (const failure of ho.holdoutFailures.slice(0, 8)) {
      console.log(
        `  holdout ↓ ${failure.caseId}`.padEnd(28) +
          `F1=${formatMetric(failure.f1)} (${failure.obtained}/${failure.expected} acts)`,
      );
    }
  }

  if (result.message) {
    console.log(`Note                ${result.message}`);
  }

  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
