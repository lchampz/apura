import type { Act } from "./types/index.js";

/** Municipality memory deduplication — Phase 1 stub (pass-through). */
export function filterActs(
  acts: Act[],
  _territoryId: string,
  _context: { gazetteDate: string },
): { kept: Act[]; suppressed: Act[] } {
  return { kept: acts, suppressed: [] };
}
