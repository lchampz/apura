import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { classifyBlockHybrid } from "../classifier/llm-classifier.js";
import { filterActs } from "../memory/index.js";
import { getCasesDir, getSolutionDir } from "../paths.js";
import { readCaseTxt, segment } from "../reader/index.js";
import { limitDiaryActs } from "../ranking/index.js";
import { CONFIDENCE_THRESHOLD, shouldEscalate } from "../queue/index.js";
import type { Act, Edition } from "../types/index.js";
import { formatCnpj } from "../validators/index.js";
import { verifyAct } from "../verifier/index.js";
import { isAblationActive } from "./ablation.js";

interface TrajectoryRecorder {
  registrar(
    agente: string,
    input: unknown,
    options?: { tool?: string | null; output?: unknown; retry?: number },
  ): void;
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
  return processTextWithTrajectory(text, caseId);
}

export async function processTextWithTrajectory(
  text: string,
  caseId: string,
  trajetoria?: TrajectoryRecorder,
): Promise<Edition> {
  const lastUnderscore = caseId.lastIndexOf("_");
  const date = caseId.slice(lastUnderscore + 1);
  const territoryId = caseId.slice(0, lastUnderscore);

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

  const relevant = classified.filter((act) => act.relevante);
  const validated = isAblationActive("validators")
    ? relevant
    : relevant.map((act) => applyValidators(act));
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

  const candidates = isAblationActive("verifier")
    ? verified
    : verified.filter((act) => act.verificado || act.em_apuracao);
  const memoryResult = isAblationActive("memory")
    ? { kept: candidates, suppressed: [] as Act[] }
    : await filterActs(candidates, territoryId, { dataDiario: date, log: !trajetoria });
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
  const finalActs = isAblationActive("ranking")
    ? kept
    : limitDiaryActs(kept, { charsDiario: text.length });

  return {
    case_id: caseId,
    territory_id: territoryId,
    date,
    modo: "pipeline_hibrido_v1",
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
  const text = await readCaseTxt(caseId, casesDir);
  return processText(text, caseId);
}

export async function runPipeline(
  destDir = getSolutionDir(),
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
