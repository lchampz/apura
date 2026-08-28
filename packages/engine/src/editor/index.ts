import type { Edition } from "../types/index.js";

/** Generate digital edition JSON for downstream apps. */
export function buildEdition(caseResults: Edition[]): { generatedAt: string; editions: Edition[] } {
  return {
    generatedAt: new Date().toISOString(),
    editions: caseResults,
  };
}
