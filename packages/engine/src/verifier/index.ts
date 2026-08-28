import { isAblationActive } from "../pipeline/ablation.js";
import type { Act } from "../types/index.js";
import {
  SIMILARITY_THRESHOLD,
  belowThreshold,
  buildClaim,
  similarity,
  tokensOverlap,
} from "../similarity/index.js";

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function evidenceInSource(evidence: string, sourceText: string): boolean {
  if (!evidence || !sourceText) {
    return false;
  }
  if (sourceText.includes(evidence)) {
    return true;
  }
  const evidenceNorm = normalize(evidence);
  const sourceNorm = normalize(sourceText);
  if (sourceNorm.includes(evidenceNorm)) {
    return true;
  }
  return evidenceNorm.length >= 40 && sourceNorm.includes(evidenceNorm.slice(0, 60));
}

/** Adversarial verifier — literal evidence plus optional similarity layer. */
export function verifyAct(act: Act, sourceText: string): Act {
  const evidence = act.evidencia_trecho ?? act.evidencia ?? "";
  let confidence = act.confianca ?? 0.5;
  let verified = evidenceInSource(evidence, sourceText);

  const claim = buildClaim(act);
  const similarityScore = claim && evidence ? similarity(claim, evidence) : 0;
  let underReview = false;
  const overlap = tokensOverlap(claim, evidence);

  const skipSimilarity = isAblationActive("similarity");

  if (verified) {
    confidence = Math.min(1, confidence + 0.15);
    if (!skipSimilarity && belowThreshold(similarityScore) && !overlap) {
      underReview = true;
      confidence = Math.max(0.1, confidence - 0.25);
    }
  } else if (act.relevante) {
    confidence = Math.max(0.1, confidence - 0.5);
    if (!skipSimilarity && similarityScore >= SIMILARITY_THRESHOLD) {
      underReview = true;
    }
  }

  const cnpj = act.contratado_cnpj;
  const requiresCnpj = act.tipo === "dispensa_licitacao";
  if (requiresCnpj && cnpj && !digitsOnly(sourceText).includes(digitsOnly(cnpj))) {
    confidence = Math.max(0.1, confidence - 0.2);
    verified = false;
    underReview = true;
  }

  if (confidence < 0.6) {
    underReview = true;
  }

  return {
    ...act,
    confianca: Math.round(confidence * 100) / 100,
    verificado: verified,
    similaridade_score: similarityScore,
    em_apuracao: underReview,
  };
}

/** Python-parity alias for verifyAct. */
export const verify = verifyAct;
