import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { complete } from "../llm/index.js";
import { getBaselineDir, getCasesDir, getRepoRoot } from "../paths.js";
import { processText, runPipeline } from "./index.js";
import { formatCnpj } from "../validators/index.js";
import type { Act, Edition } from "../types/index.js";

const PROMPT_PATH = join(getRepoRoot(), "baseline", "prompt.md");

function parseLlmResponse(content: string): Act[] {
  const match = /\{[\s\S]*"atos"[\s\S]*\}/.exec(content);
  if (!match) {
    return [];
  }
  try {
    const payload = JSON.parse(match[0]) as { atos?: Array<Record<string, unknown>> };
    const rawActs = payload.atos ?? [];
    return rawActs.map((item) => {
      let cnpj = (item.cnpj ?? item.contratado_cnpj) as string | null | undefined;
      if (cnpj) {
        cnpj = formatCnpj(String(cnpj).replace(/\D/g, "")) ?? String(cnpj);
      }
      return {
        tipo: String(item.tipo ?? "outros_relevantes"),
        valor: item.valor as Act["valor"],
        contratado_cnpj: cnpj ?? null,
        fundamento: (item.fundamento_legal ?? item.fundamento) as string | null | undefined,
        evidencia_trecho: (item.evidencia ?? item.evidencia_trecho ?? "") as string,
        gravidade: String(item.gravidade ?? "media"),
      };
    });
  } catch {
    return [];
  }
}

async function processCaseWithLlm(caseId: string, offline: boolean): Promise<Edition> {
  const casesDir = getCasesDir();
  const text = await readFile(join(casesDir, `${caseId}.txt`), "utf-8");

  if (offline) {
    return processText(text, caseId);
  }

  const template = await readFile(PROMPT_PATH, "utf-8");
  const prompt = template.replace("{conteudo_diario}", text);
  const response = await complete(prompt);
  if (response.startsWith("[stub]")) {
    return processText(text, caseId);
  }

  const lastUnderscore = caseId.lastIndexOf("_");
  const date = caseId.slice(lastUnderscore + 1);
  const territoryId = caseId.slice(0, lastUnderscore);
  return {
    case_id: caseId,
    territory_id: territoryId,
    date,
    modo: "llm",
    atos: parseLlmResponse(response),
  };
}

export async function runBaseline(options: { forceOffline?: boolean | null } = {}): Promise<string[]> {
  const useFixtures = process.env.APURA_USE_FIXTURES === "1";
  const apiKey = process.env.LLM_API_KEY ?? "";
  const offline =
    options.forceOffline !== undefined && options.forceOffline !== null
      ? options.forceOffline
      : !apiKey && !useFixtures;

  if (offline) {
    return runPipeline();
  }

  const baselineDir = getBaselineDir();
  const casesDir = getCasesDir();
  await mkdir(baselineDir, { recursive: true });
  const entries = await readdir(casesDir);
  const txtFiles = entries.filter((name) => name.endsWith(".txt")).sort();
  const outputs: string[] = [];

  for (const fileName of txtFiles) {
    const caseId = fileName.replace(/\.txt$/, "");
    const result = await processCaseWithLlm(caseId, false);
    const outPath = join(baselineDir, `${caseId}.json`);
    await writeFile(outPath, JSON.stringify(result, null, 2), "utf-8");
    outputs.push(outPath);
  }

  return outputs;
}
