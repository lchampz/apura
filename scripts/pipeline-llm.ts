#!/usr/bin/env node
import { getSolutionLlmDir, runPipeline } from "@apura/engine";
import { readFile } from "node:fs/promises";

async function main(): Promise<number> {
  const destDir = getSolutionLlmDir();
  const paths = await runPipeline({ extractor: "llm", destDir });
  let modo = "?";
  if (paths.length > 0) {
    const first = JSON.parse(await readFile(paths[0]!, "utf-8")) as { modo?: string };
    modo = first.modo ?? "?";
  }
  console.log(`Pipeline LLM: ${paths.length} caso(s) → data/solution-llm/ (modo=${modo}, extractor=llm)`);
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
