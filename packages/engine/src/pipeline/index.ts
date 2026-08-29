import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { classifyBlockHybrid } from "../classifier/llm-classifier.js";
import { filterActs } from "../memory/index.js";
import {
  getBaselineLlmDir,
  getCasesDir,
  getSolutionDir,
} from "../paths.js";
import { readCaseTxt, segment } from "../reader/index.js";
import { limitDiaryActs } from "../ranking/index.js";
import { CONFIDENCE_THRESHOLD, shouldEscalate } from "../queue/index.js";
import type { Act, Edition } from "../types/index.js";
import { formatCnpj } from "../validators/index.js";
import { verifyAct } from "../verifier/index.js";
import { isAblationActive } from "./ablation.js";
import { loadLlmExtraction } from "./llm-extractor.js";

interface TrajectoryRecorder {
  registrar(
    agente: string,
    input: unknown,
    options?: { tool?: string | null; output?: unknown; retry?: number },
  ): void;
}

export type ExtractorMode = "rules" | "llm";

export interface PipelineOptions {
  destDir?: string;
  casesDir?: string;
  extractor?: ExtractorMode;
  baselineLlmDir?: string;
}

export {
  ABLATION_BREAKS,
  ABLATION_COMPONENTS,
  clearAblationOverride,
  getAblation,
  isAblationActive,
  setAblation,
  type AblationComponent,
} from "./ablation.js";

export function resolveExtractorMode(explicit?: ExtractorMode): ExtractorMode {
  if (explicit) {
    return explicit;
  }
  const fromEnv = process.env.APURA_EXTRACTOR;
  if (fromEnv === "llm" || fromEnv === "rules") {
    return fromEnv;
  }
  return "rules";
}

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

function caseMetadata(caseId: string): { date: string; territoryId: string } {
  const lastUnderscore = caseId.lastIndexOf("_");
  return {
    date: caseId.slice(lastUnderscore + 1),
    territoryId: caseId.slice(0, lastUnderscore),
  };
}

async function extractWithRules(
  text: string,
  caseId: string,
  trajetoria?: TrajectoryRecorder,
): Promise<Act[]> {
  const { date } = caseMetadata(caseId);

  if (trajetoria) {
    trajetoria.registrar("leitor", { case_id: caseId, chars: text.length }, { tool: "segmentar" });
  }

  const blocks = segment(text);
  if (trajetoria) {
    trajetoria.registrar("leitor", { n_blocos: blocks.length }, { tool: "segmentar", output: blocks.length });
  }

  const classified: Act[] = [];
  for (const block of blocks) {
    const ato = await classifyBlockHybrid(block, { gazetteDate: date });
    if (trajetoria) {
      trajetoria.registrar(
        "classificador",
        { indice: block.indice, chars: (block.texto ?? "").length },
        {
          tool: "classificar_bloco",
          output: {
            tipo: ato.tipo,
            relevante: ato.relevante,
            llm_usado: ato.llm_usado ?? false,
          },
        },
      );
    }
    classified.push(ato);
  }

  return classified.filter((act) => act.relevante);
}

async function extractWithLlm(
  caseId: string,
  baselineLlmDir: string,
  trajetoria?: TrajectoryRecorder,
): Promise<Act[]> {
  const acts = await loadLlmExtraction(caseId, baselineLlmDir);
  if (trajetoria) {
    trajetoria.registrar(
      "extrator_llm",
      { case_id: caseId, n_atos: acts.length },
      { tool: "baseline_llm", output: acts.length },
    );
  }
  return acts;
}

function finalizeActs(acts: Act[]): Edition["atos"] {
  return acts.map((act) => ({
    tipo: act.tipo,
    valor: act.valor ?? null,
    contratado_cnpj: act.contratado_cnpj ?? null,
    fundamento: act.fundamento ?? null,
    evidencia_trecho: act.evidencia_trecho ?? null,
    gravidade: act.gravidade ?? "media",
    confianca: act.confianca,
    em_apuracao: act.em_apuracao ?? false,
    similaridade_score: act.similaridade_score,
  }));
}

async function processExtractedActs(
  candidates: Act[],
  text: string,
  caseId: string,
  trajetoria?: TrajectoryRecorder,
): Promise<Act[]> {
  const { date, territoryId } = caseMetadata(caseId);

  const validated = isAblationActive("validators")
    ? candidates
    : candidates.map((act) => applyValidators(act));
  if (trajetoria) {
    trajetoria.registrar("validadores", { n_atos: validated.length }, { tool: "validadores" });
  }

  const verified = isAblationActive("verifier")
    ? validated.map((act) => ({
        ...act,
        verificado: true,
        em_apuracao: false,
      }))
    : validated.map((act) => verifyAct(act, text));
  if (trajetoria) {
    for (const act of verified) {
      trajetoria.registrar(
        "verificador",
        { tipo: act.tipo },
        {
          tool: "verificar",
          output: {
            verificado: act.verificado,
            similaridade_score: act.similaridade_score,
            em_apuracao: act.em_apuracao,
          },
        },
      );
    }
  }

  const postVerify = isAblationActive("verifier")
    ? verified
    : verified.filter((act) => act.verificado || act.em_apuracao);
  const memoryResult = isAblationActive("memory")
    ? { kept: postVerify, suppressed: [] as Act[] }
    : await filterActs(postVerify, territoryId, { dataDiario: date, log: !trajetoria });
  const { kept, suppressed } = memoryResult;
  if (trajetoria) {
    for (const act of suppressed) {
      trajetoria.registrar(
        "memoria",
        { tipo: act.tipo, motivo: act.motivo_memoria },
        { tool: "filtrar_atos", output: { suprimido: true } },
      );
    }
  }

  return isAblationActive("ranking") ? kept : limitDiaryActs(kept, { charsDiario: text.length });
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

export async function processText(
  text: string,
  caseId: string,
  options: { extractor?: ExtractorMode; baselineLlmDir?: string } = {},
): Promise<Edition> {
  return processTextWithTrajectory(text, caseId, undefined, options);
}

export async function processTextWithTrajectory(
  text: string,
  caseId: string,
  trajetoria?: TrajectoryRecorder,
  options: { extractor?: ExtractorMode; baselineLlmDir?: string } = {},
): Promise<Edition> {
  const extractor = resolveExtractorMode(options.extractor);
  const { date, territoryId } = caseMetadata(caseId);
  const baselineLlmDir = options.baselineLlmDir ?? getBaselineLlmDir();

  const candidates =
    extractor === "llm"
      ? await extractWithLlm(caseId, baselineLlmDir, trajetoria)
      : await extractWithRules(text, caseId, trajetoria);

  const finalActs = await processExtractedActs(candidates, text, caseId, trajetoria);

  return {
    case_id: caseId,
    territory_id: territoryId,
    date,
    modo: extractor === "llm" ? "pipeline_llm_verify_v1" : "pipeline_hibrido_v1",
    atos: finalizeActs(finalActs),
  };
}

export async function processCase(
  caseId: string,
  casesDir = getCasesDir(),
  options: { extractor?: ExtractorMode; baselineLlmDir?: string } = {},
): Promise<Edition> {
  const text = await readCaseTxt(caseId, casesDir);
  return processText(text, caseId, options);
}

export async function runPipeline(options: PipelineOptions = {}): Promise<string[]> {
  const extractor = resolveExtractorMode(options.extractor);
  const destDir = options.destDir ?? getSolutionDir();
  const casesDir = options.casesDir ?? getCasesDir();
  const baselineLlmDir = options.baselineLlmDir ?? getBaselineLlmDir();

  await mkdir(destDir, { recursive: true });

  let caseIds: string[];
  if (extractor === "llm") {
    const entries = await readdir(baselineLlmDir);
    caseIds = entries.filter((name) => name.endsWith(".json")).map((name) => name.replace(/\.json$/, "")).sort();
  } else {
    const entries = await readdir(casesDir);
    caseIds = entries.filter((name) => name.endsWith(".txt")).map((name) => name.replace(/\.txt$/, "")).sort();
  }

  const outputs: string[] = [];
  for (const caseId of caseIds) {
    const result = await processCase(caseId, casesDir, { extractor, baselineLlmDir });
    const outPath = join(destDir, `${caseId}.json`);
    await writeFile(outPath, JSON.stringify(result, null, 2), "utf-8");
    outputs.push(outPath);
  }

  return outputs;
}
