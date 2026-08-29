#!/usr/bin/env node
import { getSolutionLlmDir, resolveExtractorMode, runPipeline } from "@apura/engine";
import { readFile } from "node:fs/promises";

function parseExtractorFlag(): "rules" | "llm" | undefined {
  const index = process.argv.indexOf("--extractor");
  if (index === -1) {
    return undefined;
  }
  const value = process.argv[index + 1];
  if (value === "rules" || value === "llm") {
    return value;
  }
  throw new Error("--extractor requer 'rules' ou 'llm'");
}

function parseOutputDir(): string | undefined {
  const index = process.argv.indexOf("--output");
  if (index === -1) {
    return undefined;
  }
  return process.argv[index + 1];
}

function parseAblationFlag(): void {
  const index = process.argv.indexOf("--ablate");
  if (index === -1) {
    return;
  }
  const component = process.argv[index + 1];
  if (component) {
    process.env.APURA_ABLATE = component;
  }
}

async function main(): Promise<number> {
  parseAblationFlag();
  const forceOffline = process.argv.includes("--offline");
  const extractor = parseExtractorFlag();
  const outputDir = parseOutputDir();

  if (forceOffline) {
    const mode = resolveExtractorMode(extractor);
    const paths = await runPipeline({
      extractor: mode,
      destDir: outputDir ?? (mode === "llm" ? getSolutionLlmDir() : undefined),
    });
    let modo = "?";
    if (paths.length > 0) {
      const first = JSON.parse(await readFile(paths[0]!, "utf-8")) as { modo?: string };
      modo = first.modo ?? "?";
    }
    const dest =
      outputDir ?? (mode === "llm" ? "data/solution-llm" : "data/solution");
    console.log(`Pipeline: ${paths.length} caso(s) → ${dest} (modo=${modo}, extractor=${mode})`);
    return 0;
  }

  const { runBaseline } = await import("@apura/engine");
  const paths = await runBaseline({ forceOffline: false });
  let modo = "?";
  if (paths.length > 0) {
    const first = JSON.parse(await readFile(paths[0]!, "utf-8")) as { modo?: string };
    modo = first.modo ?? "?";
  }
  console.log(`Pipeline: ${paths.length} caso(s) → data/solution/ (modo=${modo})`);
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
