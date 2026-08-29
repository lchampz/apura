// Emite os gabaritos dos 79 casos novos a partir das decisões consolidadas.
// Os 20 casos originais NÃO são tocados — são o grupo de controle congelado.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const dec = JSON.parse(readFileSync("data/ensemble/decisoes.json", "utf-8"));
const decisoes: Record<string, { rel: boolean; fonte: string }> = dec.decisoes;
const fila: string[] = dec.fila;
const filaSet = new Set(fila);

const CONTROLE = new Set(
  readdirSync("data/gabarito").filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, ""))
);

let escritos = 0, atosRel = 0, atosTot = 0;
for (const f of readdirSync("data/prelabel").filter(f => f.endsWith(".json"))) {
  const d = JSON.parse(readFileSync(join("data/prelabel", f), "utf-8"));
  if (!d.case_id || CONTROLE.has(d.case_id)) continue;

  const atos = (d.atos_propostos ?? []).map((a: any) => {
    const uid = `${d.case_id}::${a.id}`;
    // fila não revisada -> não relevante (decisão editorial explícita do revisor)
    const rel = filaSet.has(uid) ? false : (decisoes[uid]?.rel ?? false);
    const fonte = filaSet.has(uid) ? "residuo-nao-revisado" : (decisoes[uid]?.fonte ?? "sem-decisao");
    return {
      id: a.id, tipo: a.tipo, relevante: rel,
      valor: a.valor ?? null,
      contratado_cnpj: a.cnpj_cpf ?? null,
      contratado: a.contratado_ou_nomeado ?? null,
      evidencia: a.evidencia_trecho ?? "",
      fonte_decisao: fonte,
    };
  });

  atosTot += atos.length;
  atosRel += atos.filter((a: any) => a.relevante).length;
  writeFileSync(join("data/gabarito", `${d.case_id}.json`),
    JSON.stringify({ territory_id: d.territory_id, date: d.date, atos }, null, 2));
  escritos++;
}
console.log(`gabaritos escritos: ${escritos} (controle preservado: ${CONTROLE.size})`);
console.log(`atos: ${atosTot} | relevantes: ${atosRel}`);
