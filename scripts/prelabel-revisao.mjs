#!/usr/bin/env node
// Regenera data/prelabel/REVISAO.md a partir dos JSONs já gravados, sem chamar
// API. Reproduz exatamente o formato de buildRevisaoMd() de scripts/prelabel.ts.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";

const repoRoot = new URL("..", import.meta.url).pathname;
const prelabelDir = join(repoRoot, "data/prelabel");

function confiancaOrder(c) {
  if (c === "baixa") return 0;
  if (c === "media") return 1;
  return 2;
}

function truncate(s, max) {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 3)}...`;
}

const results = [];
for (const file of (await readdir(prelabelDir)).filter((f) => f.endsWith(".json"))) {
  if (basename(file, ".json") === "PENDENTES") continue;
  results.push(JSON.parse(await readFile(join(prelabelDir, file), "utf-8")));
}

const lines = [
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
  const sorted = [...(result.atos_propostos ?? [])].sort(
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

await writeFile(join(prelabelDir, "REVISAO.md"), lines.join("\n"), "utf-8");

const dist = { alta: 0, media: 0, baixa: 0, indefinida: 0 };
let total = 0;
for (const r of results) {
  for (const a of r.atos_propostos ?? []) {
    total++;
    const c = a.confianca_rotulador;
    if (c === "alta" || c === "media" || c === "baixa") dist[c]++;
    else dist.indefinida++;
  }
}
console.log(`casos: ${results.length} | atos: ${total} | alta: ${dist.alta} | media: ${dist.media} | baixa: ${dist.baixa} | indefinida: ${dist.indefinida}`);
