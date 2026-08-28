import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { classifyBlock } from "./classifier.js";
import { filterActs } from "./memory.js";
import { getBaselineDir, getCasesDir } from "./paths.js";
import { segmentText, readCaseFile } from "./reader.js";
import { limitActs } from "./ranking.js";
import type { Act, Edition } from "./types/index.js";
import { formatCnpj } from "./validators/index.js";
import { verifyAct } from "./verifier.js";

const CONFIDENCE_THRESHOLD = 0.55;

function applyValidators(act: Act): Act {
  const result = { ...act };
  const cnpj = result.contratado_cnpj;
  if (typeof cnpj === "string") {
    const formatted = formatCnpj(cnpj.replace(/\s/g, ""));
    if (formatted) {
      result.contratado_cnpj = formatted;
    } else {
      result.contratado_cnpj = null;
      result.confianca = Math.max(0.1, (result.confianca ?? 0.5) - 0.2);
    }
  }
  return result;
}

function shouldEscalate(act: Act): boolean {
  return (act.confianca ?? 0) < CONFIDENCE_THRESHOLD || Boolean(act.em_apuracao);
}

export function computeEscalationMetrics(acts: Act[]): {
  totalActs: number;
  escalated: number;
  escalationPct: number;
  confidenceThreshold: number;
} {
  const totalActs = acts.length;
  const escalated = acts.filter(
    (act) => shouldEscalate(act) || !act.verificado || act.em_apuracao,
  ).length;
  return {
    totalActs,
    escalated,
    escalationPct: totalActs === 0 ? 0 : Math.round((100 * escalated) / totalActs * 10) / 10,
    confidenceThreshold: CONFIDENCE_THRESHOLD,
  };
}

export async function processText(text: string, caseId: string): Promise<Edition> {
  const lastUnderscore = caseId.lastIndexOf("_");
  const date = caseId.slice(lastUnderscore + 1);
  const territoryId = caseId.slice(0, lastUnderscore);

  const blocks = segmentText(text);
  const classified = blocks
    .map((block) => classifyBlock(block, { gazetteDate: date }))
    .filter((act) => act.relevante);

  const validated = classified.map((act) => applyValidators(act));
  const verified = validated.map((act) => verifyAct(act, text));
  const { kept } = filterActs(verified, territoryId, { gazetteDate: date });
  const finalActs = limitActs(kept, { gazetteChars: text.length });

  return {
    case_id: caseId,
    territory_id: territoryId,
    date,
    modo: "pipeline_hybrid_v1_stub",
    atos: finalActs.map((act) => ({
      tipo: act.tipo,
      valor: act.valor ?? null,
      contratado_cnpj: act.contratado_cnpj ?? null,
      fundamento: act.fundamento ?? null,
      evidencia_trecho: act.evidencia_trecho ?? null,
      gravidade: act.gravidade ?? "media",
      confianca: act.confianca,
      em_apuracao: act.em_apuracao ?? false,
      similaridade_score: act.similaridade_score,
    })),
  };
}

export async function processCase(caseId: string, casesDir = getCasesDir()): Promise<Edition> {
  const text = await readCaseFile(join(casesDir, `${caseId}.txt`));
  return processText(text, caseId);
}

export async function runPipeline(
  destDir = getBaselineDir(),
  casesDir = getCasesDir(),
): Promise<string[]> {
  await mkdir(destDir, { recursive: true });
  const entries = await readdir(casesDir);
  const txtFiles = entries.filter((name) => name.endsWith(".txt")).sort();
  const outputs: string[] = [];

  for (const fileName of txtFiles) {
    const caseId = fileName.replace(/\.txt$/, "");
    const result = await processCase(caseId, casesDir);
    const outPath = join(destDir, `${caseId}.json`);
    await writeFile(outPath, JSON.stringify(result, null, 2), "utf-8");
    outputs.push(outPath);
  }

  return outputs;
}
