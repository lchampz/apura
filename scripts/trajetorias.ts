#!/usr/bin/env node
import { exportTrajectories, getTrajetoriasDir } from "@apura/engine";

async function main(): Promise<number> {
  const paths = await exportTrajectories();
  console.log(`Trajetórias: ${paths.length} arquivo(s) → ${getTrajetoriasDir()}`);
  for (const path of paths) {
    console.log(`  ${path.split("/").pop()}`);
  }
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
