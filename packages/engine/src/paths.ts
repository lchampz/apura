import { resolve } from "node:path";

/** Repository root — defaults to cwd (npm scripts run from repo root). */
export function getRepoRoot(): string {
  return process.env.APURA_REPO_ROOT ?? process.cwd();
}

export function getCasesDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/cases");
}

export function getGabaritoDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/gabarito");
}

export function getBaselineDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/baseline");
}

export const API_BASE =
  process.env.QUERIDO_DIARIO_API ?? "https://api.queridodiario.ok.org.br";
export const DEFAULT_TIMEOUT_MS = 30_000;
