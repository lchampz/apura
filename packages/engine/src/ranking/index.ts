import type { Act } from "../types/index.js";
import { isBudgetDecree } from "../classifier/index.js";

export const DENSE_GAZETTE_CHARS = 8000;
export const MAX_ACTS_DENSE_GAZETTE = 3;

const RE_EXTRATO_CONTRATO = /extrato do contrato/i;
const RE_EXTRATO_ADITIVO_PUBLICACAO = /extrato de publicação do .+ aditivo/i;
const RE_TERMO_ADITIVO = /(extrato do )?termo aditivo/i;

function actText(act: Act): string {
  return (act.evidencia_trecho ?? act.texto ?? "").toUpperCase();
}

export function fiscalRelevanceScore(act: Act): number {
  const text = actText(act);
  const value = typeof act.valor === "number" ? act.valor : 0;
  let score = 0;

  if (value > 0) {
    score += Math.min(60, Math.log10(Math.max(value, 1)) * 12);
  }

  if (RE_EXTRATO_CONTRATO.test(text)) {
    score += 35;
  } else if (RE_EXTRATO_ADITIVO_PUBLICACAO.test(text)) {
    score += 30;
  } else if (RE_TERMO_ADITIVO.test(text)) {
    score += 8;
  }

  if (act.contratado_cnpj) {
    score += 12;
  }

  if (act.tipo === "outros_relevantes" && isBudgetDecree(text)) {
    score += 18;
  }

  if (act.tipo === "outros_relevantes" && value > 50_000) {
    score += 15;
  }

  if (act.tipo === "nomeacao") {
    score -= 100;
  }

  if (!value && act.tipo === "dispensa_licitacao") {
    score -= 25;
  }

  return score;
}

export function limitDiaryActs(acts: Act[], options: { charsDiario?: number } = {}): Act[] {
  const charsDiario = options.charsDiario ?? 0;
  if (charsDiario < DENSE_GAZETTE_CHARS || acts.length <= MAX_ACTS_DENSE_GAZETTE) {
    return acts;
  }
  return [...acts]
    .sort((a, b) => fiscalRelevanceScore(b) - fiscalRelevanceScore(a))
    .slice(0, MAX_ACTS_DENSE_GAZETTE);
}

/** Alias kept for pipeline parity with legacy Python API. */
export const limitActs = limitDiaryActs;
