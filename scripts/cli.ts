#!/usr/bin/env node
import { downloadTestGazettes, runEval, runPipeline } from "@apura/engine";

const [, , command, ...args] = process.argv;

function printUsage(): void {
  console.log(`Usage: npm run <command>

Commands:
  pipeline   Run stub pipeline on data/cases → data/solution
  baseline   Alias for pipeline
  eval       Compare baseline vs ground truth (F1 table)
  collect    Download test gazettes from Querido Diário API

Options (eval):
  --holdout  Report train vs holdout split

Options (collect):
  --territory <id>   IBGE territory id (default: 2700706 Batalha AL)
  --quantity <n>     Number of gazettes (default: 3)
`);
}

function formatMetric(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined) return "—";
  return value.toFixed(digits);
}

async function runEvalCommand(): Promise<number> {
  const holdout = args.includes("--holdout");
  const result = await runEval({ holdout });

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

async function main(): Promise<number> {
  if (!command || command === "help" || command === "--help") {
    printUsage();
    return 0;
  }

  switch (command) {
    case "pipeline":
    case "baseline": {
      const outputs = await runPipeline();
      console.log(`Pipeline complete — ${outputs.length} case(s) written to data/solution/`);
      return 0;
    }
    case "eval":
      return runEvalCommand();
    case "collect": {
      const territoryFlag = args.findIndex((arg) => arg === "--territory");
      const territoryId = territoryFlag >= 0 ? args[territoryFlag + 1] ?? "2700706" : "2700706";
      const quantityFlag = args.findIndex((arg) => arg === "--quantity");
      const quantity = quantityFlag >= 0 ? Number(args[quantityFlag + 1] ?? 3) : 3;
      const paths = await downloadTestGazettes(territoryId, quantity);
      console.log(`Downloaded ${paths.length} gazette(s) for territory ${territoryId}`);
      for (const item of paths) {
        console.log(`  pdf: ${item.pdf}`);
        if (item.txt) console.log(`  txt: ${item.txt}`);
      }
      return 0;
    }
    default:
      console.error(`Unknown command: ${command}`);
      printUsage();
      return 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
