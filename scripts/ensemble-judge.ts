// Terceiro juiz do ensemble, via API Anthropic (claude-sonnet-5).
// Julga cada ato proposto de forma independente. Teto de gasto obrigatório.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";

for (const line of readFileSync(".env", "utf-8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2];
}

const MODEL = "claude-sonnet-5";
const IN = 2 / 1e6, OUT = 10 / 1e6;
const MAX = Number(process.env.APURA_MAX_SPEND_USD ?? "0.90");
const DIR = "data/ensemble";

const CRITERIO = `Você é um JUIZ EDITORIAL independente de diários oficiais municipais brasileiros.

CRITÉRIO ÚNICO: um jornalista local publicaria isso como notícia?

relevante=true: despesa pública, contratação, dispensa de licitação, transferência de valor, alteração de quadro de pessoal com efeito fiscal ou político, declaração de emergência.
relevante=false: rotina sem impacto fiscal, folha de pagamento rotineira, ata ou comunicado, errata, convocatória sem despesa, republicação de ato de ano anterior, remanejamento contábil interno (crédito suplementar, decreto orçamentário) — remanejar rubrica não é contratar.

IGNORE os campos "proposto" e "conf": são opinião de OUTRO rotulador. Julgue de forma independente, sem usá-los como âncora.

Responda APENAS um JSON array, sem texto em volta, um objeto por ato, na mesma ordem:
[{"uid":"<uid exato>","relevante":true|false}]`;

const client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
let spend = 0;

const batches = readdirSync(DIR).filter(f => /^batch-\d+\.json$/.test(f)).sort();
for (const b of batches) {
  const nn = b.match(/batch-(\d+)/)![1];
  const out = join(DIR, `verdict-${nn}-sonnet.json`);
  if (existsSync(out)) { console.log(`${nn} cache`); continue; }

  const atos = JSON.parse(readFileSync(join(DIR, b), "utf-8"));
  if (spend + 0.06 > MAX) { console.log(`TETO: parou em ${nn}, gasto $${spend.toFixed(2)}`); break; }

  const msg = await client.messages.create({
    model: MODEL, max_tokens: 8000,
    messages: [{ role: "user", content: `${CRITERIO}\n\nAtos (${atos.length}):\n${JSON.stringify(atos)}` }],
  });
  spend += (msg.usage.input_tokens * IN) + (msg.usage.output_tokens * OUT);
  const txt = msg.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
  const j = txt.match(/\[[\s\S]*\]/);
  if (!j) { console.log(`${nn} SEM JSON`); continue; }
  writeFileSync(out, j[0]);
  console.log(`${nn} ok (${JSON.parse(j[0]).length} atos) | acumulado $${spend.toFixed(2)}`);
}
console.log(`TOTAL: $${spend.toFixed(2)}`);
