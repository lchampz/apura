#!/usr/bin/env node
import Anthropic from "@anthropic-ai/sdk";
import { getRepoRoot } from "@apura/engine";
import { mkdir, readdir, readFile, writeFile, access } from "node:fs/promises";
import { basename, join } from "node:path";
import { buildPrelabelPrompt } from "./prelabel-prompt.js";
import {
  estimateCost,
  INPUT_COST_PER_M,
  OUTPUT_COST_PER_M,
  SpendCap,
  tokensToUsd,
} from "./spend-cap.js";

const MODEL = "claude-opus-5";
const CONCURRENCY = 6;

type Confianca = "alta" | "media" | "baixa";

export interface AtoProposto {
  id: string;
  tipo?: string;
  valor?: number | string | null;
  contratado_ou_nomeado?: string | null;
  cnpj_cpf?: string | null;
  data_ato?: string | null;
  evidencia_trecho?: string | null;
  relevante_proposto?: boolean;
  justificativa_relevancia?: string;
  confianca_rotulador?: Confianca;
}

export interface PrelabelResult {
  case_id: string;
  territory_id: string;
  date: string;
  model: string;
  generated_at: string;
  atos_propostos: AtoProposto[];
  usage: { input_tokens: number; output_tokens: number };
}

async function loadEnv(repoRoot: string): Promise<void> {
  try {
    const raw = await readFile(join(repoRoot, ".env"), "utf-8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    // .env opcional
  }
}

function parseCaseId(filename: string): { caseId: string; territoryId: string; date: string } {
  const caseId = basename(filename, ".txt");
  const sep = caseId.indexOf("_");
  if (sep === -1) throw new Error(`Nome de caso inválido: ${filename}`);
  return {
    caseId,
    territoryId: caseId.slice(0, sep),
    date: caseId.slice(sep + 1),
  };
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let payload = fenced ? fenced[1]!.trim() : trimmed;
  const start = payload.indexOf("{");
  const end = payload.lastIndexOf("}");
  if (start !== -1 && end > start) payload = payload.slice(start, end + 1);
  try {
    return JSON.parse(payload);
  } catch {
    // tentativa: remover trailing commas inválidas
    const fixed = payload.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(fixed);
  }
}

function confiancaOrder(c: Confianca | undefined): number {
  if (c === "baixa") return 0;
  if (c === "media") return 1;
  return 2;
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 3)}...`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function completeWithRetry(
  client: Anthropic,
  prompt: string,
  maxRetries = 6,
): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  let delay = 2000;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const msg = await client.messages.create({
        model: MODEL,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        messages: [{ role: "user", content: prompt }],
      });
      return {
        content: msg.content
          .filter((b) => b.type === "text")
          .map((b) => b.text)
          .join(""),
        inputTokens: msg.usage.input_tokens,
        outputTokens: msg.usage.output_tokens,
      };
    } catch (err: unknown) {
      const status =
        err && typeof err === "object" && "status" in err
          ? (err as { status: number }).status
          : 0;
      if ((status === 429 || status === 529) && attempt < maxRetries) {
        console.warn(`  rate limit (${status}), backoff ${delay}ms…`);
        await sleep(delay);
        delay = Math.min(delay * 2, 120_000);
        continue;
      }
      throw err;
    }
  }
  throw new Error("max retries exceeded");
}

function mapAtoProposto(raw: unknown, index: number): AtoProposto {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const pick = (keys: string[]): string | null => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return null;
  };
  return {
    id: `prop-${String(index + 1).padStart(3, "0")}`,
    tipo: pick(["tipo"]) ?? undefined,
    valor:
      r.valor === null || r.valor === undefined
        ? null
        : typeof r.valor === "number" || typeof r.valor === "string"
          ? r.valor
          : null,
    contratado_ou_nomeado: pick([
      "contratado_ou_nomeado",
      "contratado",
      "nomeado",
      "contratado ou nomeado",
    ]),
    cnpj_cpf: pick(["cnpj_cpf", "cnpj", "cpf", "CNPJ"]),
    data_ato: pick(["data_ato", "data"]),
    evidencia_trecho: pick(["evidencia_trecho", "evidencia", "trecho", "trecho_literal"]),
    relevante_proposto:
      typeof r.relevante_proposto === "boolean" ? r.relevante_proposto : undefined,
    justificativa_relevancia:
      pick(["justificativa_relevancia", "justificativa"]) ?? undefined,
    confianca_rotulador: (() => {
      const c = pick(["confianca_rotulador", "confianca"]);
      if (c === "alta" || c === "media" || c === "baixa") return c;
      return undefined;
    })(),
  };
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function runPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

export function buildRevisaoMd(results: PrelabelResult[]): string {
  const lines: string[] = [
    "# Revisão humana — pré-rotulagem S2",
    "",
    `Gerado: ${new Date().toISOString()}`,
    "",
    "Instruções: desmarque `[x]` → `[ ]` o que NÃO for relevante. Edite campos inline se necessário.",
    "Ordem: confiança **baixa** primeiro (precisa mais atenção).",
    "",
  ];

  for (const result of results.sort((a, b) => a.case_id.localeCompare(b.case_id))) {
    lines.push(`## ${result.case_id}`, "");
    const sorted = [...result.atos_propostos].sort(
      (a, b) => confiancaOrder(a.confianca_rotulador) - confiancaOrder(b.confianca_rotulador),
    );
    if (sorted.length === 0) {
      lines.push("_Nenhum ato proposto — candidato a dia-sem-ato._", "");
      continue;
    }
    for (const ato of sorted) {
      const mark = ato.relevante_proposto ? "x" : " ";
      const excerto = truncate(ato.evidencia_trecho ?? "(sem excerto)", 200);
      lines.push(`<!-- ${result.case_id}:${ato.id} -->`);
      lines.push(
        `- [${mark}] **${ato.tipo ?? "?"}** | valor: ${ato.valor ?? "—"} | contratado: ${ato.contratado_ou_nomeado ?? "—"} | confiança: ${ato.confianca_rotulador ?? "?"}`,
      );
      lines.push(`  - justificativa: ${ato.justificativa_relevancia ?? "—"}`);
      lines.push(`  - excerto: "${excerto}"`);
      if (ato.cnpj_cpf) lines.push(`  - cnpj_cpf: ${ato.cnpj_cpf}`);
      if (ato.data_ato) lines.push(`  - data_ato: ${ato.data_ato}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

async function main(): Promise<number> {
  const started = Date.now();
  const repoRoot = getRepoRoot();
  await loadEnv(repoRoot);

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    console.error("Error: LLM_API_KEY não configurada");
    return 1;
  }

  const client = new Anthropic({ apiKey });
  const casesDir = join(repoRoot, "data/cases");
  const gabaritoDir = join(repoRoot, "data/gabarito");
  const prelabelDir = join(repoRoot, "data/prelabel");
  const fixturesDir = join(repoRoot, "data/fixtures/prelabel");

  const gabaritoIds = new Set(
    (await readdir(gabaritoDir))
      .filter((n) => n.endsWith(".json"))
      .map((n) => basename(n, ".json")),
  );

  const allCases = (await readdir(casesDir))
    .filter((n) => n.endsWith(".txt"))
    .sort();
  const newCases = allCases.filter((f) => !gabaritoIds.has(basename(f, ".txt")));

  const limitIdx = process.argv.indexOf("--limit");
  const limit =
    limitIdx !== -1 ? Number.parseInt(process.argv[limitIdx + 1] ?? "", 10) : undefined;
  const selected = limit ? newCases.slice(0, limit) : newCases;

  await mkdir(prelabelDir, { recursive: true });
  await mkdir(fixturesDir, { recursive: true });

  let seedUsd = 0;
  for (const f of await readdir(prelabelDir).catch(() => [] as string[])) {
    if (!f.endsWith(".json")) continue;
    try {
      const r = JSON.parse(await readFile(join(prelabelDir, f), "utf-8")) as PrelabelResult;
      seedUsd += tokensToUsd(r.usage.input_tokens, r.usage.output_tokens);
    } catch {
      // ignora
    }
  }
  const spendCap = new SpendCap(undefined, seedUsd);
  const pending: string[] = [];

  console.log(
    `Casos novos: ${newCases.length} | selecionados: ${selected.length} | concorrência: ${CONCURRENCY} | teto: $${spendCap.maxUsd} | seed: $${seedUsd.toFixed(4)}`,
  );

  async function processCase(caseFile: string): Promise<void> {
    const { caseId, territoryId, date } = parseCaseId(caseFile);
    const outPath = join(prelabelDir, `${caseId}.json`);
    if (await fileExists(outPath)) {
      const cached = JSON.parse(await readFile(outPath, "utf-8")) as PrelabelResult;
      console.log(`↺ ${caseId} (cache) atos=${cached.atos_propostos.length}`);
      return;
    }

    const conteudo = await readFile(join(casesDir, caseFile), "utf-8");
    const prompt = buildPrelabelPrompt(territoryId, date, conteudo);
    const est = estimateCost(prompt.length);
    if (!(await spendCap.checkBeforeCall(est))) {
      pending.push(caseId);
      console.log(`⊘ ${caseId} (teto de gasto)`);
      return;
    }

    console.log(`→ ${caseId} (${conteudo.length} chars)`);

    const { content, inputTokens, outputTokens } = await completeWithRetry(client, prompt);
    spendCap.recordUsage(inputTokens, outputTokens);
    let totalIn = inputTokens;
    let totalOut = outputTokens;
    let finalContent = content;

    let atos: AtoProposto[];
    try {
      const parsed = extractJson(content) as { atos_propostos?: unknown[] };
      atos = Array.isArray(parsed.atos_propostos)
        ? parsed.atos_propostos.map(mapAtoProposto)
        : [];
    } catch {
      console.warn(`  ⚠ JSON inválido em ${caseId}, retry…`);
      const fixPrompt = `${prompt}\n\nSua resposta anterior não era JSON válido. Responda SOMENTE JSON válido, sem markdown: {"atos_propostos": [...]}.`;
      if (!(await spendCap.checkBeforeCall(estimateCost(fixPrompt.length)))) {
        pending.push(caseId);
        console.log(`⊘ ${caseId} (teto de gasto no retry)`);
        return;
      }
      const retry = await completeWithRetry(client, fixPrompt);
      spendCap.recordUsage(retry.inputTokens, retry.outputTokens);
      totalIn += retry.inputTokens;
      totalOut += retry.outputTokens;
      finalContent = retry.content;
      const parsed = extractJson(retry.content) as { atos_propostos?: unknown[] };
      atos = Array.isArray(parsed.atos_propostos)
        ? parsed.atos_propostos.map(mapAtoProposto)
        : [];
    }

    const result: PrelabelResult = {
      case_id: caseId,
      territory_id: territoryId,
      date,
      model: MODEL,
      generated_at: new Date().toISOString(),
      atos_propostos: atos,
      usage: { input_tokens: totalIn, output_tokens: totalOut },
    };

    await writeFile(outPath, JSON.stringify(result, null, 2), "utf-8");
    await writeFile(
      join(fixturesDir, `${caseId}.json`),
      JSON.stringify({ case_id: caseId, model: MODEL, prompt, response: finalContent, inputTokens: totalIn, outputTokens: totalOut }, null, 2),
      "utf-8",
    );
    console.log(`  ✓ atos=${atos.length} in=${totalIn} out=${totalOut}`);
  }

  await runPool(selected, CONCURRENCY, async (caseFile) => {
    if (spendCap.capReached && !(await fileExists(join(prelabelDir, `${basename(caseFile, ".txt")}.json`)))) {
      pending.push(basename(caseFile, ".txt"));
      return;
    }
    try {
      await processCase(caseFile);
    } catch (err) {
      console.error(`✗ ${basename(caseFile, ".txt")}: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  const uniquePending = [...new Set(pending)].sort();
  if (uniquePending.length > 0) {
    const pendentesPath = join(prelabelDir, "PENDENTES.json");
    await writeFile(
      pendentesPath,
      JSON.stringify({ generated_at: new Date().toISOString(), pending: uniquePending }, null, 2),
      "utf-8",
    );
    console.warn(`Pendentes (${uniquePending.length}): ${pendentesPath}`);
  }

  const results: PrelabelResult[] = [];
  let totalInput = 0;
  let totalOutput = 0;
  for (const caseFile of selected) {
    const caseId = basename(caseFile, ".txt");
    const outPath = join(prelabelDir, `${caseId}.json`);
    if (await fileExists(outPath)) {
      const r = JSON.parse(await readFile(outPath, "utf-8")) as PrelabelResult;
      results.push(r);
      totalInput += r.usage.input_tokens;
      totalOutput += r.usage.output_tokens;
    }
  }

  const revisaoPath = join(prelabelDir, "REVISAO.md");
  await writeFile(revisaoPath, buildRevisaoMd(results), "utf-8");

  const elapsed = ((Date.now() - started) / 1000).toFixed(1);
  const totalAtos = results.reduce((s, r) => s + r.atos_propostos.length, 0);
  const zeroAtos = results.filter((r) => r.atos_propostos.length === 0).length;
  const confDist = { alta: 0, media: 0, baixa: 0, indefinida: 0 };
  for (const r of results) {
    for (const a of r.atos_propostos) {
      const c = a.confianca_rotulador;
      if (c === "alta" || c === "media" || c === "baixa") confDist[c]++;
      else confDist.indefinida++;
    }
  }
  const inputCost = (totalInput / 1_000_000) * INPUT_COST_PER_M;
  const outputCost = (totalOutput / 1_000_000) * OUTPUT_COST_PER_M;

  console.log("─".repeat(48));
  console.log(`Casos processados     ${results.length}/${selected.length}`);
  console.log(`Atos propostos total  ${totalAtos}`);
  console.log(`Casos zero atos       ${zeroAtos}`);
  const failed = selected.length - results.length;
  if (failed > 0) console.log(`Casos falharam        ${failed} (ver log)`);
  console.log(`Confiança alta        ${confDist.alta}`);
  console.log(`Confiança media       ${confDist.media}`);
  console.log(`Confiança baixa       ${confDist.baixa}`);
  console.log(`Confiança indefinida  ${confDist.indefinida}`);
  console.log(`Tokens input          ${totalInput}`);
  console.log(`Tokens output         ${totalOutput}`);
  console.log(`Custo real (todos)    $${(inputCost + outputCost).toFixed(4)}`);
  console.log(`Custo sessão          $${spendCap.accumulatedUsd.toFixed(4)} (seed $${seedUsd.toFixed(4)})`);
  console.log(`Tempo                 ${elapsed}s`);
  console.log(`REVISAO.md            ${revisaoPath}`);
  if (uniquePending.length > 0) {
    console.log(`Pendentes (teto)      ${uniquePending.length}`);
  }

  return uniquePending.length > 0 ? 2 : 0;
}

main().catch((error: unknown) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
