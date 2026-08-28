#!/usr/bin/env node
/**
 * Seleciona 20 municípios novos (fora do corpus AL/MA/PI congelado) via API Querido Diário.
 * Grava data/cases/SELECAO.json e data/cases/SELECAO.md
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  fetchTxtCharCount,
  getCasesDir,
  searchGazettesWithTotal,
} from "@apura/engine";

const EXISTING_TERRITORIES = new Set([
  "2700706",
  "2700904",
  "2701209",
  "2100105",
  "2100303",
  "2211001",
  "2103000",
]);
const EXISTING_UFS = new Set(["AL", "MA", "PI"]);
const MIN_CHARS = 5_000;
const MAX_CHARS = 60_000;
const TARGET_COUNT = 20;
const MIN_UFS = 10;
const MAX_PER_UF = 2;
const AUGUST_SINCE = "2026-08-01";
const CONCURRENCY = 3;
const API_DELAY_MS = 250;

/** Capitais estaduais (IBGE) — evitar diários gigantes. */
const STATE_CAPITALS = new Set([
  "1200401", "2704302", "1302603", "1600303", "2927408", "2304400", "5300108",
  "3205309", "5208707", "2111300", "3106200", "5002704", "5103403", "1501402",
  "2507507", "2611606", "2211001", "4106902", "3304557", "2408102", "1100205",
  "1400100", "4314902", "4205407", "2800308", "3550308", "1721000",
]);

interface AugustCandidate {
  territoryId: string;
  territoryName: string;
  stateCode: string;
  augustDate: string;
  txtUrl: string | null;
}

interface ScoredCandidate extends AugustCandidate {
  charCount: number;
  totalEditions: number;
  historicalEditions: number;
  population: number | null;
  score: number;
  justification: string;
}

async function fetchAugustUniverse(): Promise<Map<string, AugustCandidate>> {
  const byTerritory = new Map<string, AugustCandidate>();
  let offset = 0;
  const pageSize = 100;

  while (true) {
    const { gazettes, totalGazettes } = await searchGazettesWithTotal(undefined, {
      publishedSince: AUGUST_SINCE,
      size: pageSize,
      offset,
    });
    if (gazettes.length === 0) {
      break;
    }
    for (const g of gazettes) {
      if (EXISTING_TERRITORIES.has(g.territoryId)) {
        continue;
      }
      if (!byTerritory.has(g.territoryId)) {
        byTerritory.set(g.territoryId, {
          territoryId: g.territoryId,
          territoryName: g.territoryName,
          stateCode: g.stateCode,
          augustDate: g.date,
          txtUrl: g.txtUrl,
        });
      }
    }
    offset += pageSize;
    if (offset >= totalGazettes) {
      break;
    }
    await sleep(API_DELAY_MS);
  }
  return byTerritory;
}

async function fetchPopulation(territoryId: string): Promise<number | null> {
  const url =
    `https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/2022` +
    `/variaveis/9324?localidades=N6[${territoryId}]`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as Array<{
      resultados: Array<{ series: Array<{ serie: Record<string, string> }> }>;
    }>;
    const raw = data[0]?.resultados?.[0]?.series?.[0]?.serie?.["2022"];
    return raw ? Number.parseInt(raw, 10) : null;
  } catch {
    return null;
  }
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    results.push(...(await Promise.all(chunk.map(fn))));
  }
  return results;
}

async function enrichCandidate(candidate: AugustCandidate): Promise<ScoredCandidate | null> {
  const charCount = await fetchTxtCharCount(candidate.txtUrl);
  if (charCount < MIN_CHARS || charCount > MAX_CHARS) {
    return null;
  }

  await sleep(API_DELAY_MS);
  const historical = await searchGazettesWithTotal(candidate.territoryId, {
    size: 1,
    publishedUntil: "2026-07-31",
  });
  if (historical.totalGazettes === 0) {
    return null;
  }

  await sleep(API_DELAY_MS);
  const total = await searchGazettesWithTotal(candidate.territoryId, { size: 1 });

  const newUf = !EXISTING_UFS.has(candidate.stateCode);
  const isCapital = STATE_CAPITALS.has(candidate.territoryId);
  const charFit = -Math.abs(charCount - 32_500);

  let justification = "";
  if (newUf) {
    justification = `UF ${candidate.stateCode} não representada no corpus congelado (AL/MA/PI)`;
  } else if (isCapital) {
    justification = "Capital com diário na faixa 5k–60k chars (exceção controlada)";
  } else {
    justification = `Porte médio (${charCount.toLocaleString("pt-BR")} chars), edições históricas + agosto/2026`;
  }

  const score =
    (newUf ? 10_000 : 0) +
    charFit +
    (isCapital ? -2_000 : 0) +
    Math.min(total.totalGazettes, 500);

  return {
    ...candidate,
    charCount,
    totalEditions: total.totalGazettes,
    historicalEditions: historical.totalGazettes,
    population: null,
    score,
    justification,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function selectGreedy(candidates: ScoredCandidate[]): ScoredCandidate[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const selected: ScoredCandidate[] = [];
  const ufCounts = new Map<string, number>();

  // Fase 1: garantir diversidade mínima de UF (prioriza UFs novas)
  const newUfCandidates = sorted.filter((c) => !EXISTING_UFS.has(c.stateCode));
  const ufsNeeded = new Set<string>();
  for (const c of newUfCandidates) {
    if (ufsNeeded.size >= MIN_UFS) {
      break;
    }
    if (!ufsNeeded.has(c.stateCode)) {
      ufsNeeded.add(c.stateCode);
      selected.push(c);
      ufCounts.set(c.stateCode, 1);
    }
  }

  // Fase 2: completar até 20 respeitando max 2/UF
  for (const c of sorted) {
    if (selected.length >= TARGET_COUNT) {
      break;
    }
    if (selected.some((s) => s.territoryId === c.territoryId)) {
      continue;
    }
    const count = ufCounts.get(c.stateCode) ?? 0;
    if (count >= MAX_PER_UF) {
      continue;
    }
    selected.push(c);
    ufCounts.set(c.stateCode, count + 1);
  }

  return selected.slice(0, TARGET_COUNT);
}

function formatPopulation(pop: number | null): string {
  if (pop === null) {
    return "—";
  }
  return pop.toLocaleString("pt-BR");
}

async function writeOutputs(selected: ScoredCandidate[]): Promise<void> {
  const casesDir = getCasesDir();
  await mkdir(casesDir, { recursive: true });

  const jsonPath = resolve(casesDir, "SELECAO.json");
  const mdPath = resolve(casesDir, "SELECAO.md");
  const generatedAt = new Date().toISOString().slice(0, 10);

  const payload = {
    generated_at: generatedAt,
    criteria: {
      min_ufs: MIN_UFS,
      max_per_uf: MAX_PER_UF,
      char_range: [MIN_CHARS, MAX_CHARS],
      august_since: AUGUST_SINCE,
      excluded_territories: [...EXISTING_TERRITORIES],
    },
    municipalities: selected.map((m) => ({
      territory_id: m.territoryId,
      territory_name: m.territoryName,
      state_code: m.stateCode,
      population: m.population,
      total_editions: m.totalEditions,
      historical_editions: m.historicalEditions,
      sample_char_count: m.charCount,
      justification: m.justification,
    })),
  };

  await writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf-8");

  const ufs = new Set(selected.map((m) => m.stateCode));
  const lines = [
    "# Seleção de municípios — corpus expandido (S1)",
    "",
    `Gerado em ${generatedAt}. Corpus congelado AL/MA/PI permanece intacto em \`data/cases/\`.`,
    "",
    "## Critérios",
    "",
    `- Mínimo ${MIN_UFS} UFs distintas; máximo ${MAX_PER_UF} municípios por UF`,
    `- Prioridade para UFs fora de AL, MA, PI`,
    `- Diário amostral entre ${MIN_CHARS.toLocaleString("pt-BR")} e ${MAX_CHARS.toLocaleString("pt-BR")} caracteres`,
    `- Edições em agosto/2026 e históricas (pré-2026-08)`,
    "",
    `**${selected.length} municípios · ${ufs.size} UFs distintas**`,
    "",
    "| IBGE | Nome | UF | População (IBGE 2022) | Edições (total) | Justificativa |",
    "|---|---|---|---:|---:|---|",
    ...selected.map(
      (m) =>
        `| ${m.territoryId} | ${m.territoryName} | ${m.stateCode} | ${formatPopulation(m.population)} | ${m.totalEditions} | ${m.justification} |`,
    ),
    "",
  ];

  await writeFile(mdPath, lines.join("\n"), "utf-8");
  console.log(`Seleção gravada: ${jsonPath}`);
  console.log(`Documentação: ${mdPath}`);
  console.log(`${selected.length} municípios · ${ufs.size} UFs: ${[...ufs].sort().join(", ")}`);
}

async function main(): Promise<void> {
  console.log("Consultando universo agosto/2026…");
  const universe = await fetchAugustUniverse();
  console.log(`Candidatos únicos (excl. corpus congelado): ${universe.size}`);

  console.log("Enriquecendo candidatos (chars, histórico, população)…");
  const enriched = (
    await mapPool([...universe.values()], CONCURRENCY, enrichCandidate)
  ).filter((c): c is ScoredCandidate => c !== null);
  console.log(`Candidatos na faixa ${MIN_CHARS}–${MAX_CHARS} chars com histórico: ${enriched.length}`);

  const selected = selectGreedy(enriched);
  if (selected.length < TARGET_COUNT) {
    throw new Error(`Seleção incompleta: ${selected.length}/${TARGET_COUNT}`);
  }
  const ufs = new Set(selected.map((m) => m.stateCode));
  if (ufs.size < MIN_UFS) {
    throw new Error(`UFs insuficientes: ${ufs.size}/${MIN_UFS}`);
  }

  for (const mun of selected) {
    mun.population = await fetchPopulation(mun.territoryId);
    await sleep(200);
  }

  await writeOutputs(selected);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Erro: ${message}`);
  process.exit(1);
});
