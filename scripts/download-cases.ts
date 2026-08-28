#!/usr/bin/env node
/**
 * Baixa 4 edições por município listado em data/cases/SELECAO.json:
 * 2 de agosto/2026 + 2 históricas. Reutiliza packages/engine/src/collector/.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  downloadGazette,
  getCasesDir,
  searchGazettes,
  type Gazette,
} from "@apura/engine";

interface SelecaoFile {
  municipalities: Array<{
    territory_id: string;
    territory_name: string;
    state_code: string;
  }>;
}

const AUGUST_SINCE = "2026-08-01";
const MIN_CHARS = 5_000;
const MAX_CHARS = 60_000;
const API_DELAY_MS = 300;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pickEditions(territoryId: string): Promise<Gazette[]> {
  const august = await searchGazettes(territoryId, {
    publishedSince: AUGUST_SINCE,
    size: 10,
  });
  const historical = await searchGazettes(territoryId, {
    publishedUntil: "2026-07-31",
    size: 10,
  });

  const augustPicked = august.slice(0, 2);
  const historicalPicked = historical
    .filter((g) => !augustPicked.some((a) => a.date === g.date))
    .slice(0, 2);

  if (augustPicked.length < 2) {
    throw new Error(`${territoryId}: apenas ${augustPicked.length} edição(ões) em agosto/2026`);
  }
  if (historicalPicked.length < 2) {
    throw new Error(`${territoryId}: apenas ${historicalPicked.length} edição(ões) históricas`);
  }

  return [...augustPicked, ...historicalPicked];
}

async function main(): Promise<void> {
  const casesDir = getCasesDir();
  const selecaoPath = resolve(casesDir, "SELECAO.json");
  const raw = await readFile(selecaoPath, "utf-8");
  const selecao = JSON.parse(raw) as SelecaoFile;

  let totalChars = 0;
  let downloaded = 0;
  let outOfRange = 0;
  const outOfRangeCases: string[] = [];

  for (const mun of selecao.municipalities) {
    await sleep(API_DELAY_MS);
    const editions = await pickEditions(mun.territory_id);
    for (const gazette of editions) {
      const paths = await downloadGazette(gazette, casesDir);
      downloaded += 1;
      let chars = 0;
      if (paths.txt) {
        chars = (await readFile(paths.txt, "utf-8")).length;
      }
      totalChars += chars;
      const slug = `${gazette.territoryId}_${gazette.date}`;
      if (chars < MIN_CHARS || chars > MAX_CHARS) {
        outOfRange += 1;
        outOfRangeCases.push(`${slug} (${chars.toLocaleString("pt-BR")} chars)`);
      }
      console.log(`  ✓ ${slug} — ${chars.toLocaleString("pt-BR")} chars`);
    }
  }

  console.log("─".repeat(48));
  console.log(`Edições baixadas: ${downloaded}`);
  console.log(`Total de caracteres (TXT): ${totalChars.toLocaleString("pt-BR")}`);
  console.log(`Fora da faixa ${MIN_CHARS}–${MAX_CHARS}: ${outOfRange}`);
  if (outOfRangeCases.length > 0) {
    for (const item of outOfRangeCases) {
      console.log(`  ↳ ${item}`);
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Erro: ${message}`);
  process.exit(1);
});
