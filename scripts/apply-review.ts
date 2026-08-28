#!/usr/bin/env node
import { GabaritoSchema, getRepoRoot } from "@apura/engine";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

interface ParsedAto {
  caseId: string;
  propId: string;
  checked: boolean;
  tipo: string;
  valor: string;
  contratado: string;
  confianca: string;
  justificativa: string;
  excerto: string;
  cnpjCpf: string | null;
  dataAto: string | null;
}

function parseRevisaoMd(content: string): ParsedAto[] {
  const atos: ParsedAto[] = [];
  const blocks = content.split(/^<!-- /m).slice(1);

  for (const block of blocks) {
    const headerEnd = block.indexOf(" -->");
    if (headerEnd === -1) continue;
    const header = block.slice(0, headerEnd);
    const [caseId, propId] = header.split(":");
    if (!caseId || !propId) continue;

    const body = block.slice(headerEnd + 4);
    const checkbox = body.match(/^- \[([ x])\]/m);
    const checked = checkbox?.[1] === "x";

    const mainLine = body.match(
      /^- \[[ x]\] \*\*(.+?)\*\* \| valor: (.+?) \| contratado: (.+?) \| confiança: (.+)$/m,
    );
    const justificativa = body.match(/^  - justificativa: (.+)$/m)?.[1] ?? "";
    const excertoMatch = body.match(/^  - excerto: "(.+)"$/ms);
    const cnpjCpf = body.match(/^  - cnpj_cpf: (.+)$/m)?.[1] ?? null;
    const dataAto = body.match(/^  - data_ato: (.+)$/m)?.[1] ?? null;

    atos.push({
      caseId,
      propId,
      checked,
      tipo: mainLine?.[1] ?? "outros_relevantes",
      valor: mainLine?.[2] ?? "—",
      contratado: mainLine?.[3] ?? "—",
      confianca: mainLine?.[4] ?? "?",
      justificativa,
      excerto: excertoMatch?.[1]?.replace(/\\"/g, '"') ?? "",
      cnpjCpf: cnpjCpf === "—" ? null : cnpjCpf,
      dataAto: dataAto === "—" ? null : dataAto,
    });
  }
  return atos;
}

function parseValor(raw: string): number | string | null {
  if (!raw || raw === "—" || raw === "null") return null;
  const cleaned = raw.replace(/R\$\s?/g, "").replace(/\./g, "").replace(",", ".");
  const num = Number.parseFloat(cleaned);
  if (Number.isFinite(num)) return num;
  return raw;
}

async function main(): Promise<number> {
  const repoRoot = getRepoRoot();
  const revisaoPath = join(repoRoot, "data/prelabel/REVISAO.md");
  const gabaritoDir = join(repoRoot, "data/gabarito");
  const prelabelDir = join(repoRoot, "data/prelabel");

  const content = await readFile(revisaoPath, "utf-8");
  const parsed = parseRevisaoMd(content);

  const byCase = new Map<string, ParsedAto[]>();
  for (const ato of parsed) {
    if (!ato.checked) continue;
    const list = byCase.get(ato.caseId) ?? [];
    list.push(ato);
    byCase.set(ato.caseId, list);
  }

  await mkdir(gabaritoDir, { recursive: true });

  let written = 0;
  for (const [caseId, atos] of [...byCase.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const sep = caseId.indexOf("_");
    const territoryId = caseId.slice(0, sep);
    const date = caseId.slice(sep + 1);

    const prelabelRaw = await readFile(join(prelabelDir, `${caseId}.json`), "utf-8").catch(() => null);
    const prelabelMap = new Map<string, Record<string, unknown>>();
    if (prelabelRaw) {
      const pre = JSON.parse(prelabelRaw) as { atos_propostos?: Array<{ id: string } & Record<string, unknown>> };
      for (const a of pre.atos_propostos ?? []) prelabelMap.set(a.id, a);
    }

    const gabaritoAtos = atos.map((a, i) => {
      const src = prelabelMap.get(a.propId);
      return {
        id: `ato-${String(i + 1).padStart(3, "0")}`,
        tipo: a.tipo,
        relevante: true,
        valor: parseValor(a.valor) ?? (src?.valor as number | string | null) ?? null,
        contratado_cnpj: a.cnpjCpf ?? (src?.cnpj_cpf as string | null) ?? null,
        fundamento: a.contratado !== "—" ? a.contratado : ((src?.contratado_ou_nomeado as string) ?? null),
        evidencia_trecho: a.excerto || ((src?.evidencia_trecho as string) ?? null),
        gravidade: a.confianca === "alta" ? "alta" : a.confianca === "media" ? "media" : "baixa",
        notas_rotulador: a.justificativa || undefined,
      };
    });

    const gabarito = GabaritoSchema.parse({ territory_id: territoryId, date, atos: gabaritoAtos });
    await writeFile(join(gabaritoDir, `${caseId}.json`), JSON.stringify(gabarito, null, 2), "utf-8");
    written++;
    console.log(`✓ ${caseId} → ${gabaritoAtos.length} ato(s)`);
  }

  const allCases = new Set(parsed.map((a) => a.caseId));
  for (const caseId of [...allCases].sort()) {
    if (byCase.has(caseId)) continue;
    const sep = caseId.indexOf("_");
    const gabarito = GabaritoSchema.parse({
      territory_id: caseId.slice(0, sep),
      date: caseId.slice(sep + 1),
      atos: [],
    });
    await writeFile(join(gabaritoDir, `${caseId}.json`), JSON.stringify(gabarito, null, 2), "utf-8");
    written++;
    console.log(`✓ ${caseId} → 0 atos (dia-sem-ato)`);
  }

  console.log(`─`.repeat(48));
  console.log(`Gabaritos escritos: ${written}`);
  return 0;
}

main().catch((error: unknown) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
