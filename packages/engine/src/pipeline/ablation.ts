export const ABLATION_COMPONENTS = [
  "validators",
  "verifier",
  "ranking",
  "memory",
  "similarity",
  "republication",
] as const;

export type AblationComponent = (typeof ABLATION_COMPONENTS)[number];

let ablationOverride: AblationComponent | null | undefined;

export function setAblation(component: AblationComponent | null): void {
  ablationOverride = component;
}

export function clearAblationOverride(): void {
  ablationOverride = undefined;
}

export function getAblation(): AblationComponent | null {
  if (ablationOverride !== undefined) {
    return ablationOverride;
  }
  const env = process.env.APURA_ABLATE?.trim();
  if (!env) {
    return null;
  }
  if ((ABLATION_COMPONENTS as readonly string[]).includes(env)) {
    return env as AblationComponent;
  }
  return null;
}

export function isAblationActive(component: AblationComponent): boolean {
  return getAblation() === component;
}

export const ABLATION_BREAKS: Record<AblationComponent, string> = {
  validators:
    "Invalid CNPJ digits may survive; field accuracy on structured fields drops",
  verifier:
    "Acts without literal gazette evidence may publish; grounding gate removed",
  ranking:
    "Dense capital gazettes over-detect; Teresina precision collapses (top-3 cap off)",
  memory:
    "Per-municipality FP patterns return; Teresina fiscal designations and known noise",
  similarity:
    "Claim↔evidence TF-IDF no longer flags low-similarity acts for human review",
  republication:
    "Prior-year portarias republicated in current diary counted as new acts (Batalha 2024-03-11)",
};
