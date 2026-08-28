import type { Act } from "../types/index.js";

export const CONFIDENCE_THRESHOLD = 0.6;

export function shouldEscalate(act: Act): boolean {
  if (act.gravidade === "alta") {
    return true;
  }
  return (act.confianca ?? 1.0) < CONFIDENCE_THRESHOLD;
}

export function enqueueActs(acts: Act[]): { publishable: Act[]; queue: Act[] } {
  const publishable: Act[] = [];
  const queue: Act[] = [];
  for (const act of acts) {
    (shouldEscalate(act) ? queue : publishable).push(act);
  }
  return { publishable, queue };
}
