import type { Act } from "../types/index.js";

export const SIMILARITY_THRESHOLD = 0.35;

const TYPE_CLAIM: Record<string, string> = {
  dispensa_licitacao: "dispensa licitação contrato contratação direta",
  contratacao_emergencial: "contratação emergencial calamidade",
  nomeacao: "portaria nomeação exoneração aposentadoria",
  subsidio: "subsídio verba repasse",
  decreto_emergencia: "decreto emergência calamidade",
  outros_relevantes: "ato relevante diário oficial",
  expediente: "expediente",
};

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/\w+/g) ?? [];
}

function tfidfVector(text: string, idf: Map<string, number>): Map<string, number> {
  const tokens = tokenize(text);
  if (tokens.length === 0) {
    return new Map();
  }
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  const total = tokens.length;
  const vector = new Map<string, number>();
  for (const [token, count] of tf) {
    vector.set(token, (count / total) * (idf.get(token) ?? 1));
  }
  return vector;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size === 0 || b.size === 0) {
    return 0;
  }
  const keys = new Set([...a.keys(), ...b.keys()]);
  let dot = 0;
  for (const key of keys) {
    dot += (a.get(key) ?? 0) * (b.get(key) ?? 0);
  }
  let normA = 0;
  let normB = 0;
  for (const value of a.values()) {
    normA += value * value;
  }
  for (const value of b.values()) {
    normB += value * value;
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function simpleIdf(texts: string[]): Map<string, number> {
  const n = texts.length;
  const df = new Map<string, number>();
  for (const text of texts) {
    for (const token of new Set(tokenize(text))) {
      df.set(token, (df.get(token) ?? 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  for (const [term, count] of df) {
    idf.set(term, Math.log((n + 1) / (count + 1)) + 1);
  }
  return idf;
}

export function similarityEnabled(): boolean {
  return process.env.APURA_SIMILARITY === "1";
}

export function tfidfSimilarity(claim: string, evidence: string): number {
  if (!claim.trim() || !evidence.trim()) {
    return 0;
  }
  const idf = simpleIdf([claim, evidence]);
  const va = tfidfVector(claim, idf);
  const vb = tfidfVector(evidence, idf);
  return Math.round(cosineSimilarity(va, vb) * 1000) / 1000;
}

export function buildClaim(act: Act): string {
  const tipo = act.tipo ?? "";
  const parts = [TYPE_CLAIM[tipo] ?? tipo.replace(/_/g, " ")];
  if (act.contratado_cnpj) {
    parts.push(`CNPJ ${act.contratado_cnpj}`);
  }
  if (act.fundamento) {
    parts.push(String(act.fundamento).slice(0, 200));
  }
  if (act.valor) {
    parts.push(`valor ${act.valor}`);
  }
  return parts.filter(Boolean).join(" ");
}

export function similarity(claim: string, evidence: string): number {
  if (!similarityEnabled()) {
    return tfidfSimilarity(claim, evidence);
  }
  return tfidfSimilarity(claim, evidence);
}

export function tokensOverlap(a: string, b: string): boolean {
  const setA = new Set(tokenize(a));
  const setB = new Set(tokenize(b));
  for (const token of setA) {
    if (setB.has(token)) {
      return true;
    }
  }
  return false;
}

export function belowThreshold(
  score: number,
  threshold: number = SIMILARITY_THRESHOLD,
): boolean {
  return score < threshold;
}
