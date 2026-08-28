// Consolida os veredictos do ensemble multi-vendor.
// Consenso unânime -> aceito. Divergência -> revisão humana.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const DIR = "data/ensemble";
type V = { uid: string; relevante: boolean };

const votes = new Map<string, Map<string, boolean>>();
const judgesPerBatch = new Map<string, Set<string>>();

for (const f of readdirSync(DIR).filter(f => /^verdict-\d+-\w+\.json$/.test(f))) {
  const [, nn, judge] = f.match(/^verdict-(\d+)-(\w+)\.json$/)!;
  let arr: V[];
  try { arr = JSON.parse(readFileSync(join(DIR, f), "utf-8")); } catch { continue; }
  if (!judgesPerBatch.has(nn)) judgesPerBatch.set(nn, new Set());
  judgesPerBatch.get(nn)!.add(judge);
  for (const v of arr) {
    if (!v?.uid) continue;
    if (!votes.has(v.uid)) votes.set(v.uid, new Map());
    votes.get(v.uid)!.set(judge, !!v.relevante);
  }
}

const meta = new Map<string, any>();
for (const f of readdirSync(DIR).filter(f => /^batch-\d+\.json$/.test(f))) {
  const nn = f.match(/batch-(\d+)/)![1];
  for (const a of JSON.parse(readFileSync(join(DIR, f), "utf-8"))) meta.set(a.uid, { ...a, batch: nn });
}

const consensoSim: string[] = [], consensoNao: string[] = [], divergentes: string[] = [];
for (const [uid, m] of votes) {
  const vs = [...m.values()];
  if (vs.length < 2) { divergentes.push(uid); continue; }
  if (vs.every(v => v)) consensoSim.push(uid);
  else if (vs.every(v => !v)) consensoNao.push(uid);
  else divergentes.push(uid);
}

// concordância par a par entre vendors
const judges = [...new Set([...votes.values()].flatMap(m => [...m.keys()]))].sort();
const pares: string[] = [];
for (let i = 0; i < judges.length; i++) for (let j = i + 1; j < judges.length; j++) {
  let ok = 0, tot = 0;
  for (const m of votes.values()) {
    const a = m.get(judges[i]), b = m.get(judges[j]);
    if (a === undefined || b === undefined) continue;
    tot++; if (a === b) ok++;
  }
  if (tot) pares.push(`${judges[i]} x ${judges[j]}: ${(ok / tot * 100).toFixed(1)}% (${tot} atos)`);
}

// amostra de auditoria determinística (hash do uid), 30 itens do consenso
const consenso = [...consensoSim, ...consensoNao];
const h = (s: string) => { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const auditoria = consenso.slice().sort((a, b) => h(a) - h(b)).slice(0, 30);

const total = votes.size;
const linha = (uid: string, marcado: boolean) => {
  const m = meta.get(uid) ?? {};
  const v = votes.get(uid)!;
  const votos = [...v.entries()].map(([j, r]) => `${j}=${r ? "S" : "N"}`).join(" ");
  return `<!-- ${uid} -->\n- [${marcado ? "x" : " "}] **${m.tipo ?? "?"}** | valor: ${m.valor ?? "—"} | ${m.quem ?? "—"}\n  - juízes: ${votos}\n  - excerto: "${(m.excerto ?? "").slice(0, 180).replace(/\n/g, " ")}"\n`;
};

let md = `# Revisão humana — ensemble multi-vendor

Total de atos julgados: **${total}**

| Grupo | Itens | O que fazer |
|---|---:|---|
| Consenso SIM (todos os juízes: relevante) | ${consensoSim.length} | aceito automaticamente |
| Consenso NÃO (todos: irrelevante) | ${consensoNao.length} | descartado automaticamente |
| **Divergentes** | **${divergentes.length}** | **decidir abaixo** |
| Amostra de auditoria | 30 | conferir se o consenso merece confiança |

Concordância entre vendors:
${pares.map(p => `- ${p}`).join("\n")}

---

## 1. Divergentes — precisam de você

Marque \`[x]\` se for ato relevante, deixe \`[ ]\` se não for.

${divergentes.map(u => linha(u, (votes.get(u)!.get("grok") ?? false))).join("\n")}

---

## 2. Auditoria do consenso — 30 sorteados

Estes já foram decididos pelo consenso. Confira se concorda. Se você discordar de
vários, o consenso não merece confiança e precisamos rever o critério.

${auditoria.map(u => linha(u, consensoSim.includes(u))).join("\n")}
`;

writeFileSync(join(DIR, "REVISAO.md"), md);
writeFileSync(join(DIR, "consolidado.json"), JSON.stringify({
  total, consensoSim: consensoSim.length, consensoNao: consensoNao.length,
  divergentes: divergentes.length, concordancia: pares,
  juizesPorLote: Object.fromEntries([...judgesPerBatch].map(([k, v]) => [k, [...v]])),
}, null, 2));

console.log(`total ${total} | consenso SIM ${consensoSim.length} | consenso NAO ${consensoNao.length} | divergentes ${divergentes.length}`);
console.log(pares.join("\n"));
