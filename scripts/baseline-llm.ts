#!/usr/bin/env node
import {
  ActSchema,
  EditionSchema,
  completeWithUsage,
  getRepoRoot,
  type Act,
} from "@apura/engine";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import {
  estimateCost,
  INPUT_COST_PER_M,
  OUTPUT_COST_PER_M,
  SpendCap,
} from "./spend-cap.js";

const BASELINE_MODO = "baseline_llm_v1";

async function loadEnv(repoRoot: string): Promise<void> {
  try {
    const raw = await readFile(join(repoRoot, ".env"), "utf-8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        continue;
      }
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  } catch {
    // .env opcional — variáveis podem vir do ambiente
  }
}

function parseLimit(): number | undefined {
  const index = process.argv.indexOf("--limit");
  if (index === -1) {
    return undefined;
  }
  const raw = process.argv[index + 1];
  if (!raw) {
    throw new Error("--limit requer um número");
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 1) {
    throw new Error("--limit deve ser um inteiro positivo");
  }
  return value;
}

function parseCaseId(filename: string): { caseId: string; territoryId: string; date: string } {
  const caseId = basename(filename, ".txt");
  const separator = caseId.indexOf("_");
  if (separator === -1) {
    throw new Error(`Nome de caso inválido: ${filename}`);
  }
  return {
    caseId,
    territoryId: caseId.slice(0, separator),
    date: caseId.slice(separator + 1),
  };
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const payload = fenced ? fenced[1]!.trim() : trimmed;
  return JSON.parse(payload);
}

function pickString(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function pickValor(record: Record<string, unknown>): number | string | null {
  const value = record.valor;
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "number" || typeof value === "string") {
    return value;
  }
  return null;
}

function mapLlmAct(raw: unknown, index: number): Act {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const act: Act = {
    tipo: pickString(record, ["tipo"]) ?? undefined,
    valor: pickValor(record),
    contratado_cnpj: pickString(record, ["cnpj", "CNPJ", "contratado_cnpj"]),
    fundamento: pickString(record, [
      "fundamento",
      "contratado",
      "nomeado",
      "contratado_ou_nomeado",
      "contratado ou nomeado",
    ]),
    evidencia_trecho: pickString(record, [
      "evidencia",
      "evidencia_trecho",
      "trecho",
      "trecho_literal",
      "evidência",
    ]),
  };
  return ActSchema.parse(act);
}

function parseLlmResponse(text: string): Act[] {
  const parsed = extractJson(text) as { atos?: unknown[] };
  if (!parsed || !Array.isArray(parsed.atos)) {
    throw new Error("Resposta LLM não contém atos[]");
  }
  return parsed.atos.map((item, index) => mapLlmAct(item, index));
}

async function main(): Promise<number> {
  const repoRoot = getRepoRoot();
  await loadEnv(repoRoot);

  const limit = parseLimit();
  const casesDir = join(repoRoot, "data/cases");
  const outputDir = join(repoRoot, "data/baseline-llm");
  const fixturesDir = join(repoRoot, "data/fixtures/baseline-llm");
  const promptTemplate = await readFile(join(repoRoot, "baseline/prompt.md"), "utf-8");

  const caseFiles = (await readdir(casesDir))
    .filter((name) => name.endsWith(".txt"))
    .sort();
  const selected = limit ? caseFiles.slice(0, limit) : caseFiles;

  await mkdir(outputDir, { recursive: true });
  await mkdir(fixturesDir, { recursive: true });

  const model = process.env.LLM_MODEL ?? "claude-opus-5";
  const spendCap = new SpendCap();
  const pending: string[] = [];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  console.log(`Teto de gasto: $${spendCap.maxUsd}`);

  for (const caseFile of selected) {
    const { caseId, territoryId, date } = parseCaseId(caseFile);
    const conteudo = await readFile(join(casesDir, caseFile), "utf-8");
    const prompt = promptTemplate.replace("{conteudo_diario}", conteudo);

    const est = estimateCost(prompt.length);
    if (!(await spendCap.checkBeforeCall(est))) {
      pending.push(caseId);
      console.log(`⊘ ${caseId} (teto de gasto)`);
      continue;
    }

    console.log(`→ ${caseId}`);
    const { content, inputTokens, outputTokens } = await completeWithUsage(prompt);
    spendCap.recordUsage(inputTokens, outputTokens);
    totalInputTokens += inputTokens;
    totalOutputTokens += outputTokens;

    const atos = parseLlmResponse(content);
    const edition = EditionSchema.parse({
      case_id: caseId,
      territory_id: territoryId,
      date,
      modo: BASELINE_MODO,
      atos,
    });

    await writeFile(
      join(outputDir, `${caseId}.json`),
      JSON.stringify(edition, null, 2),
      "utf-8",
    );
    await writeFile(
      join(fixturesDir, `${caseId}.json`),
      JSON.stringify(
        {
          case_id: caseId,
          model,
          prompt,
          response: content,
          inputTokens,
          outputTokens,
        },
        null,
        2,
      ),
      "utf-8",
    );

    console.log(
      `  tokens in=${inputTokens} out=${outputTokens} atos=${atos.length}`,
    );
  }

  const inputCost = (totalInputTokens / 1_000_000) * INPUT_COST_PER_M;
  const outputCost = (totalOutputTokens / 1_000_000) * OUTPUT_COST_PER_M;
  console.log("─".repeat(48));
  console.log(`Casos                ${selected.length - pending.length}/${selected.length}`);
  if (pending.length > 0) {
    console.log(`Pendentes (teto)     ${pending.length}: ${pending.join(", ")}`);
  }
  console.log(`Tokens input         ${totalInputTokens}`);
  console.log(`Tokens output        ${totalOutputTokens}`);
  console.log(
    `Custo real           $${spendCap.accumulatedUsd.toFixed(4)} (in $${inputCost.toFixed(4)} + out $${outputCost.toFixed(4)})`,
  );

  return pending.length > 0 ? 2 : 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
