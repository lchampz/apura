#!/usr/bin/env node
import { distribute } from "@apura/engine";

async function main(): Promise<number> {
  const paths = await distribute();
  console.log("Distribuição:");
  for (const [key, path] of Object.entries(paths)) {
    console.log(`  ${key}: ${path}`);
  }
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
