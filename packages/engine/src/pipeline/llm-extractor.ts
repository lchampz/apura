import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { getBaselineLlmDir } from "../paths.js";
import { ACT_TYPES, ActSchema, EditionSchema, type Act, type ActType } from "../types/index.js";
import { formatCnpj } from "../validators/index.js";

const ACT_TYPE_KEYWORDS: Array<{ type: ActType; pattern: RegExp }> = [
  { type: "dispensa_licitacao", pattern: /dispensa|inexigibilidade|aditivo/i },
  { type: "contratacao_emergencial", pattern: /emergencial|urgência|urgencia/i },
  { type: "nomeacao", pattern: /nomea|assun[cç][aã]o|exonera/i },
  { type: "subsidio", pattern: /subs[ií]dio|verba indenizat/i },
  { type: "decreto_emergencia", pattern: /decreto.*emerg|estado de emerg/i },
];

function inferActType(tipo: string | undefined, evidencia: string | undefined): ActType {
  const haystack = `${tipo ?? ""} ${evidencia ?? ""}`.toLowerCase();
  if (tipo && ACT_TYPES.includes(tipo as ActType)) {
    return tipo as ActType;
  }
  for (const { type, pattern } of ACT_TYPE_KEYWORDS) {
    if (pattern.test(haystack)) {
      return type;
    }
  }
  return "outros_relevantes";
}

function mapBaselineAct(raw: unknown, index: number): Act {
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const evidencia =
    typeof record.evidencia_trecho === "string"
      ? record.evidencia_trecho.trim()
      : typeof record.evidencia === "string"
        ? record.evidencia.trim()
        : "";
  const tipoRaw = typeof record.tipo === "string" ? record.tipo.trim() : undefined;
  let cnpj: string | null = null;
  const cnpjRaw = record.contratado_cnpj ?? record.cnpj;
  if (typeof cnpjRaw === "string" && cnpjRaw.trim()) {
    cnpj = formatCnpj(cnpjRaw.replace(/\D/g, "")) ?? cnpjRaw.trim();
  }

  const act: Act = {
    indice: index,
    tipo: inferActType(tipoRaw, evidencia),
    relevante: Boolean(evidencia || tipoRaw),
    valor:
      record.valor === null || record.valor === undefined
        ? null
        : (record.valor as Act["valor"]),
    contratado_cnpj: cnpj,
    fundamento:
      typeof record.fundamento === "string"
        ? record.fundamento.trim()
        : typeof record.contratado === "string"
          ? record.contratado.trim()
          : null,
    evidencia_trecho: evidencia || null,
    gravidade: "media",
    confianca: 0.7,
    classificador: "llm_baseline",
    llm_usado: true,
  };

  return ActSchema.parse(act);
}

export async function loadLlmExtraction(
  caseId: string,
  baselineLlmDir = getBaselineLlmDir(),
): Promise<Act[]> {
  const raw = await readFile(join(baselineLlmDir, `${caseId}.json`), "utf-8");
  const edition = EditionSchema.parse(JSON.parse(raw));
  return edition.atos.map((act, index) => mapBaselineAct(act, index));
}
