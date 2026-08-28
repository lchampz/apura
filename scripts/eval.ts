#!/usr/bin/env node
import pc from "picocolors";
import { runEval } from "@apura/engine";

function formatMetric(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return value.toFixed(digits);
}

function printTable(rows: Array<[string, string]>, title: string): void {
  const labelWidth = Math.max(...rows.map(([label]) => label.length), "Metric".length);
  const valueWidth = Math.max(...rows.map(([, value]) => value.length), "Value".length);

  console.log(pc.bold(title));
  console.log(`${pc.dim("Metric".padEnd(labelWidth))}  ${pc.dim("Value".padEnd(valueWidth))}`);
  for (const [label, value] of rows) {
    console.log(`${label.padEnd(labelWidth)}  ${value}`);
  }
}

async function main(): Promise<number> {
  const holdout = process.argv.includes("--holdout");
  const result = await runEval({ holdout });

  const rows: Array<[string, string]> = [
    ["Status", result.status],
    ["Cases downloaded", String(result.casesDownloaded)],
    ["Gabaritos", String(result.gabaritos)],
    ["Cases covered", String(result.casesCovered ?? "—")],
    ["Expected acts (gabarito)", String(result.expectedActs ?? "—")],
    ["Detected acts (baseline)", String(result.detectedActs ?? "—")],
    ["F1", formatMetric(result.f1)],
    ["Field accuracy", formatMetric(result.fieldAccuracy)],
    [
      "Human escalation",
      `${formatMetric(result.escalation.escalationPct, 1)}% (${result.escalation.actsUnderReview}/${result.escalation.totalClassifiedActs} acts)`,
    ],
  ];

  if (holdout && result.holdout) {
    const ho = result.holdout;
    rows.push(["—", "—"]);
    rows.push(["F1 train", `${formatMetric(ho.train.f1)} (${ho.train.cases} cases)`]);
    rows.push(["F1 holdout", `${formatMetric(ho.holdout.f1)} (${ho.holdout.cases} cases)`]);
    for (const failure of ho.holdoutFailures.slice(0, 8)) {
      rows.push([
        `  holdout ↓ ${failure.caseId}`,
        `F1=${formatMetric(failure.f1)} (${failure.obtained}/${failure.expected} acts)`,
      ]);
    }
  }

  if (result.message) {
    rows.push(["Note", result.message]);
  }

  printTable(rows, "Apura — Eval Harness");
  return 0;
}

main().catch((error: unknown) => {
  console.error(pc.red(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
