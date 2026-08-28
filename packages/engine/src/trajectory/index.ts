import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { generateEdition } from "../editor/index.js";
import { getCasesDir, getRepoRoot, getSolutionDir, getTrajetoriasDir } from "../paths.js";
import { processTextWithTrajectory } from "../pipeline/index.js";

export interface TrajectoryEvent {
  agente: string;
  input: unknown;
  tool?: string | null;
  output?: unknown;
  retry: number;
  ts: string;
}

export class Trajectory {
  caseId: string;
  runId: string;
  eventos: TrajectoryEvent[] = [];

  constructor(caseId: string, runId?: string) {
    this.caseId = caseId;
    this.runId = runId ?? randomBytes(6).toString("hex");
  }

  registrar(
    agente: string,
    input: unknown,
    options: { tool?: string | null; output?: unknown; retry?: number } = {},
  ): void {
    this.eventos.push({
      agente,
      input: truncate(input),
      tool: options.tool ?? null,
      output: options.output === undefined ? null : truncate(options.output),
      retry: options.retry ?? 0,
      ts: new Date().toISOString(),
    });
  }

  async export(destino?: string): Promise<string> {
    const outDir = destino ?? getTrajetoriasDir();
    await mkdir(outDir, { recursive: true });
    const path = join(outDir, `${this.caseId}_${this.runId}.json`);
    const payload = {
      case_id: this.caseId,
      run_id: this.runId,
      gerado_em: new Date().toISOString(),
      eventos: this.eventos,
    };
    await writeFile(path, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
    return path;
  }
}

function truncate(val: unknown, maxLen = 2000): unknown {
  if (typeof val === "string" && val.length > maxLen) {
    return `${val.slice(0, maxLen)}…`;
  }
  if (val && typeof val === "object" && !Array.isArray(val)) {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(val as Record<string, unknown>)) {
      out[key] = truncate(value, Math.floor(maxLen / 2));
    }
    return out;
  }
  if (Array.isArray(val) && val.length > 20) {
    return [
      ...val.slice(0, 20).map((item) => truncate(item, Math.floor(maxLen / 2))),
      `…+${val.length - 20}`,
    ];
  }
  return val;
}

export const CANONICAL_CASES = [
  "2700706_2024-02-29",
  "2211001_2021-05-05",
  "2700904_2024-02-28",
  "2100105_2023-07-10",
] as const;

export const CANONICAL_RUN_ID = "canonical";

async function clearPreviousExports(destino = getTrajetoriasDir()): Promise<void> {
  try {
    const entries = await readdir(destino);
    await Promise.all(
      entries.filter((name) => name.endsWith(".json")).map((name) => unlink(join(destino, name))),
    );
  } catch {
    // directory may not exist yet
  }
}

export async function exportEditorTrajectory(destino?: string, repoRoot = getRepoRoot()): Promise<string> {
  const outDir = destino ?? getTrajetoriasDir(repoRoot);
  const solutionDir = getSolutionDir(repoRoot);
  const traj = new Trajectory("editor_boletim", CANONICAL_RUN_ID);

  const entries = await readdir(solutionDir);
  const nCasos = entries.filter((name) => name.endsWith(".json")).length;
  traj.registrar("editor", { fonte: "data/solution/", n_casos: nCasos }, { tool: "gerar_edicao" });

  const dest = await generateEdition(join(repoRoot, "site", "edicao.json"), repoRoot);
  const payload = JSON.parse(await readFile(dest, "utf-8")) as Record<string, unknown>;
  const meta = (payload.meta as Record<string, unknown> | undefined) ?? {};
  traj.registrar(
    "editor",
    { destino: "site/edicao.json" },
    {
      tool: "gerar_edicao",
      output: {
        n_noticias: ((payload.noticias as unknown[] | undefined) ?? []).length,
        versao_pipeline: meta.versao_pipeline,
      },
    },
  );
  return traj.export(outDir);
}

export async function exportTrajectories(
  casos?: string[],
  options: { limpar?: boolean; repoRoot?: string; destino?: string } = {},
): Promise<string[]> {
  const repoRoot = options.repoRoot ?? getRepoRoot();
  const casesDir = getCasesDir(repoRoot);
  const destino = options.destino ?? getTrajetoriasDir(repoRoot);
  const limpar = options.limpar ?? true;
  const entries = await readdir(casesDir);

  let selected: string[];
  if (casos && casos.length > 0) {
    selected = casos.filter((caseId) => entries.includes(`${caseId}.txt`));
  } else {
    selected = CANONICAL_CASES.filter((caseId) => entries.includes(`${caseId}.txt`));
  }
  if (selected.length === 0) {
    selected = entries
      .filter((name) => name.endsWith(".txt"))
      .sort()
      .slice(0, 3)
      .map((name) => name.replace(/\.txt$/, ""));
  }

  if (limpar) {
    await clearPreviousExports(destino);
  }

  const saidas: string[] = [];
  for (const caseId of selected) {
    const traj = new Trajectory(caseId, CANONICAL_RUN_ID);
    const txtPath = join(casesDir, `${caseId}.txt`);
    const texto = await readFile(txtPath, "utf-8");
    const resultado = await processTextWithTrajectory(texto, caseId, traj);
    traj.registrar(
      "pipeline",
      { case_id: caseId },
      { tool: "processar_texto", output: { n_atos: resultado.atos.length } },
    );
    saidas.push(await traj.export(destino));
  }
  saidas.push(await exportEditorTrajectory(destino, repoRoot));
  return saidas;
}
