#!/usr/bin/env node
import { generateEdition } from "@apura/engine";

async function main(): Promise<number> {
  const dest = await generateEdition();
  console.log(`Boletim: ${dest}`);
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
