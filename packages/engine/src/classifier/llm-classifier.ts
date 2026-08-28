import { complete } from "../llm/index.js";
import type { Act, Block } from "../types/index.js";
import { ACT_TYPES, classifyBlock as classifyWithRules } from "./index.js";

const AMBIGUOUS_CONFIDENCE_MIN = 0.45;
const AMBIGUOUS_CONFIDENCE_MAX = 0.75;
const RE_RELEVANCE_SIGNAL =
  /(dispensa|inexigibilidade|contrato|cnpj|emergencial|nomear|decreto)/i;

export function isAmbiguous(ruleResult: Act): boolean {
  const confidence = ruleResult.confianca ?? 0.5;
  if (confidence >= AMBIGUOUS_CONFIDENCE_MIN && confidence <= AMBIGUOUS_CONFIDENCE_MAX) {
    return true;
  }
  if (ruleResult.tipo === "expediente" && RE_RELEVANCE_SIGNAL.test(ruleResult.texto ?? "")) {
    return true;
  }
  return false;
}

function classificationPrompt(block: Block, gazetteDate: string | null | undefined): string {
  const text = block.texto.slice(0, 3000);
  const types = ACT_TYPES.join(", ");
  return `Classifique o bloco abaixo de um diário oficial (${gazetteDate ?? "data desconhecida"}).

Responda APENAS com JSON válido:
{"tipo": "<um de: ${types}>", "relevante": true/false, "confianca": 0.0-1.0, "motivo": "..."}

Bloco:
${text}
`;
}

function parseLlmResponse(content: string): Record<string, unknown> | null {
  if (content.startsWith("[stub]")) {
    return null;
  }
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) {
    return null;
  }
  try {
    return JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function stubClassify(block: Block, gazetteDate?: string | null): Act {
  const base = classifyWithRules(block, { gazetteDate });
  return {
    ...base,
    classificador: "regras_stub",
    llm_usado: false,
  };
}

async function hybridClassify(block: Block, gazetteDate?: string | null): Promise<Act> {
  const base = classifyWithRules(block, { gazetteDate });
  const apiAvailable =
    Boolean(process.env.LLM_API_KEY) || process.env.APURA_USE_FIXTURES === "1";

  if (!apiAvailable) {
    return { ...base, classificador: "regras_offline", llm_usado: false };
  }

  const prompt = classificationPrompt(block, gazetteDate);
  const response = await complete(prompt);
  const parsed = parseLlmResponse(response);
  if (!parsed) {
    return { ...base, classificador: "regras_fallback", llm_usado: false };
  }

  let tipo = String(parsed.tipo ?? base.tipo);
  if (!ACT_TYPES.includes(tipo as (typeof ACT_TYPES)[number])) {
    tipo = String(base.tipo);
  }

  return {
    ...block,
    ...base,
    tipo,
    relevante: Boolean(parsed.relevante ?? base.relevante),
    confianca: Number(parsed.confianca ?? base.confianca),
    classificador: "llm_hibrido",
    llm_usado: true,
    llm_motivo: typeof parsed.motivo === "string" ? parsed.motivo : undefined,
  };
}

export async function classifyBlockHybrid(
  block: Block,
  context: { gazetteDate?: string | null; dataDiario?: string | null } = {},
): Promise<Act> {
  const gazetteDate = context.dataDiario ?? context.gazetteDate;
  const rules = classifyWithRules(block, { gazetteDate });
  if (!isAmbiguous(rules)) {
    return { ...rules, classificador: "regras", llm_usado: false };
  }

  if (process.env.LLM_API_KEY || process.env.APURA_USE_FIXTURES === "1") {
    return hybridClassify(block, gazetteDate);
  }
  return stubClassify(block, gazetteDate);
}

export class StubLlmClassifier {
  async classifyAmbiguous(
    block: Block,
    options: { dataDiario?: string | null } = {},
  ): Promise<Act> {
    return stubClassify(block, options.dataDiario);
  }
}

export async function classifyBlock(
  block: Block,
  options: { dataDiario?: string | null } = {},
): Promise<Act> {
  return classifyBlockHybrid(block, { dataDiario: options.dataDiario });
}
