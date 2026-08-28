#!/usr/bin/env node
// Verifica que cada evidencia_trecho de data/prelabel/*.json é substring LITERAL
// do respectivo data/cases/<case_id>.txt. Com --fix, realinha o excerto para o
// texto exato do diário quando só houver divergência de espaçamento/quebra.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";

const repoRoot = new URL("..", import.meta.url).pathname;
const prelabelDir = join(repoRoot, "data/prelabel");
const casesDir = join(repoRoot, "data/cases");
const fix = process.argv.includes("--fix");
const only = process.argv.find((a) => a.startsWith("--case="))?.slice(7);

// Mapeia cada caractere não-espaço do texto para seu índice original.
function index(text) {
  const chars = [];
  const positions = [];
  for (let i = 0; i < text.length; i++) {
    if (!/\s/.test(text[i])) {
      chars.push(text[i]);
      positions.push(i);
    }
  }
  return { compact: chars.join(""), positions };
}

let checked = 0;
let exact = 0;
let repaired = 0;
const failures = [];

for (const file of (await readdir(prelabelDir)).filter((f) => f.endsWith(".json"))) {
  const caseId = basename(file, ".json");
  if (only && caseId !== only) continue;
  let raw;
  try {
    raw = await readFile(join(casesDir, `${caseId}.txt`), "utf-8");
  } catch {
    continue;
  }
  const idx = index(raw);
  const data = JSON.parse(await readFile(join(prelabelDir, file), "utf-8"));
  let changed = false;

  for (const ato of data.atos_propostos ?? []) {
    const trecho = ato.evidencia_trecho;
    if (typeof trecho !== "string" || !trecho) continue;
    checked++;
    if (raw.includes(trecho)) {
      exact++;
      continue;
    }
    const needle = index(trecho).compact;
    const at = idx.compact.indexOf(needle);
    if (at === -1) {
      failures.push(`${caseId}:${ato.id} — não encontrado nem normalizado`);
      continue;
    }
    const start = idx.positions[at];
    const end = idx.positions[at + needle.length - 1] + 1;
    const literal = raw.slice(start, end);
    if (fix) {
      ato.evidencia_trecho = literal;
      changed = true;
      repaired++;
    } else {
      failures.push(`${caseId}:${ato.id} — divergência de espaçamento (reparável com --fix)`);
    }
  }

  if (changed) {
    await writeFile(join(prelabelDir, file), `${JSON.stringify(data, null, 2)}\n`, "utf-8");
  }
}

console.log(`excertos verificados: ${checked} | exatos: ${exact} | reparados: ${repaired} | falhas: ${failures.length}`);
for (const f of failures) console.log(`  ✗ ${f}`);
process.exit(failures.length > 0 ? 1 : 0);
