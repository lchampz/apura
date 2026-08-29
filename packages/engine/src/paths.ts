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

export function getSolutionDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/solution");
}

export function getBaselineLlmDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/baseline-llm");
}

export function getSolutionLlmDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/solution-llm");
}

export function getFixturesDir(repoRoot = getRepoRoot()): string {
  const custom = process.env.APURA_FIXTURES_DIR;
  if (custom) {
    return resolve(custom);
  }
  return resolve(repoRoot, "data/fixtures/llm");
}

export function getMemoriaDir(repoRoot = getRepoRoot()): string {
  const custom = process.env.APURA_MEMORIA_DIR;
  if (custom) {
    return resolve(custom);
  }
  return resolve(repoRoot, "data/memoria");
}

export function getTrajetoriasDir(repoRoot = getRepoRoot()): string {
  return resolve(repoRoot, "data/trajetorias");
}

export const API_BASE =
  process.env.QUERIDO_DIARIO_API ?? "https://api.queridodiario.ok.org.br";
export const DEFAULT_TIMEOUT_MS = 30_000;
