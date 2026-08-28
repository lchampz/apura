import type { Act } from "./types/index.js";

const DEFAULT_MAX_ACTS = 12;

/** Rank and cap acts per gazette edition. */
export function limitActs(
  acts: Act[],
  options: { maxActs?: number; gazetteChars?: number } = {},
): Act[] {
  const maxActs = options.maxActs ?? DEFAULT_MAX_ACTS;
  const ranked = [...acts].sort((a, b) => (b.confianca ?? 0) - (a.confianca ?? 0));
  return ranked.slice(0, maxActs);
}
