#!/usr/bin/env node
import { runBaseline } from "@apura/engine";
import { readFile } from "node:fs/promises";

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
  const paths = await runBaseline({ forceOffline: forceOffline ? true : null });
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
