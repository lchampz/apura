// Constrói o gabarito final. Precedência (do mais forte ao mais fraco):
//   1. régua editorial humana  2. consenso do ensemble  3. fila de revisão manual
// A régua vale sobre o corpus INTEIRO, não só sobre os divergentes: o ensemble
// não conhecia a régua quando votou.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const norm = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const REGRAS: Array<{ id: string; rel: boolean; re: RegExp }> = [
  { id: "R1 pessoal-individual", rel: false, re: /progressao funcional|adicional de titulacao|adicional por tempo|anuenio|quinquenio|trienio|licenca (premio|maternidade|paternidade|para tratamento|sem vencimento|medica)|averbacao de tempo|enquadramento|\bferias\b|abono de permanencia|elevacao de (classe|nivel)|gratificacao natalina/ },
  { id: "R2 simbolico-sem-despesa", rel: false, re: /denomina(cao|r|\s)|passa a denominar|utilidade publica|titulo de cidadao|data comemorativa|instituiu? o dia|ponto facultativo|luto oficial|\bferiado\b/ },
  { id: "R4 remanejamento-contabil", rel: false, re: /credito (adicional )?suplementar|credito especial|anulacao de dotacao|remanejamento|transposicao|excesso de arrecadacao|superavit financeiro|abre credito/ },
  { id: "R5 licitacao-futura", rel: false, re: /futura e eventual|aviso de (licitacao|pregao)|abertura de licitacao|sessao publica|recebimento de propostas|licitacao (deserta|fracassada)|republicacao do edital/ },
  { id: "R6 gestao-interna-contrato", rel: false, re: /gestor e fiscal|fiscal do contrato|designar.{0,30}(gestor|fiscal)|comissao de (recebimento|fiscalizacao)|apostilamento/ },
  { id: "R3a concurso-procedimental", rel: false, re: /homologacao das inscricoes|deferimento de inscricao|indeferimento|convocacao para (a )?(prova|exame|avaliacao|teste|pericia|entrega de documentos)|resultado (preliminar|de recurso|dos recursos)|cronograma|retificacao do edital|\berrata\b|gabarito/ },
  { id: "R9 notificacao-a-particular", rel: false, re: /notificacao de tombamento|tombamento|notificar que esta promovendo|dirige-se a vossa senhoria|notificacao (extrajudicial|de lancamento)|auto de infracao|intimacao/ },
  { id: "R12 relatorio-ruido", rel: false, re: /relatorio (de gestao|resumido|bimestral|quadrimestral|anual|de atividades)|balancete|prestacao de contas|demonstrativo|ata da (sessao|reuniao)|pauta da sessao|expediente do dia|comunicado interno|circular|memorando/ },

  { id: "R13 multa-a-particular", rel: false, re: /aplicacao da multa|aplicar multa|multa no valor|penalidade de multa|sancao administrativa/ },
  { id: "R14 licenca-politica", rel: true, re: /licenca para atividade politica|afastamento para (concorrer|candidatura)|licenca.{0,20}candidat/ },

  { id: "R15 diaria-viagem", rel: true, re: /\bdiaria|concessao de diarias|viagem a servico|deslocamento a servico|passagens? aerea/ },
  { id: "R16 aposentadoria-pensao", rel: true, re: /aposentadoria|pensao por morte|reforma (do|da) servidor|aposentar/ },

  { id: "R17 adjudicacao-por-item", rel: true, re: /^item \d+|item \d+[,\s-]+.{0,40}(ltda|s\.?a\.?|eireli|me\b|epp)|inscrita no cnpj|inscrito no cnpj|nome da empresa|vencedora?:|adjudicad[ao]/ },

  { id: "R18 beneficio-individual", rel: false, re: /nome d[ao] beneficiari|beneficiario:.{0,60}(cpf|matricula)|matricula n.{0,12}cargo/ },
  { id: "R19 clausula-contratual", rel: true, re: /contratante se obriga a pagar|valor global|precos unitarios|se obriga a (pagar|executar)|vigencia do contrato|dotacao orcamentaria.{0,40}contrato/ },

  { id: "R11 risco-democratico", rel: true, re: /regimento interno|voto secreto|voto aberto|\bquorum\b|sessao secreta|emenda a lei organica|comissao (especial|parlamentar|de inquerito)|perda de mandato|cassacao|prerrogativa/ },
  { id: "R7 contrato-firmado", rel: true, re: /extrato (do |de )?(contrato|ata|termo)|contrato (n|no|nº)|ata de registro de precos|termo de (contrato|colaboracao|fomento|convenio)|firmado entre|homologa(r|cao|do).{0,40}(pregao|licitacao|processo)|adjudica(r|cao|do)|ratifica(r|cao).{0,30}(dispensa|inexigibilidade)|dispensa de licitacao|inexigibilidade|contratacao emergencial|termo aditivo|aquisicao de/ },
  { id: "R3b pessoal-serie", rel: false, re: /\bnomear\b|nomeacao|dar posse|tomar posse|posse dos?|\bexonerar\b|exoneracao|dispensar? do cargo|destitui|designar.{0,30}(secretari|diretor|chefe|coordenador)|admissao|contratacao temporaria|conceder? (bonus|gratificacao|abono|diaria)|cobertura de despesa|ressarcimento|reembolso/ },
  { id: "R8 emergencia-subsidio", rel: true, re: /estado de (calamidade|emergencia)|decreta emergencia|situacao de emergencia|concessao de (subvencao|auxilio|subsidio|bolsa)|repasse (de|ao|a)|transferencia de recursos/ },
  { id: "R10 fomento-cultural", rel: true, re: /resultado final.{0,60}(edital|fomento)|lei paulo gustavo|lei aldir blanc|projetos (aprovados|contemplados|habilitados)/ },
];

// R20 — fallback por materialidade: valor relevante sem regra que o classifique.
// Fica FORA da lista acima de propósito: só se aplica quando nenhuma regra casou,
// para não sobrepor R1/R3b/R18 (pessoal e benefício individual).
const LIMIAR_MATERIALIDADE = 5000;

// atos + votos
const atos = new Map<string, any>();
for (const f of readdirSync("data/prelabel").filter(f => f.endsWith(".json"))) {
  const d = JSON.parse(readFileSync(join("data/prelabel", f), "utf-8"));
  if (!d.case_id) continue;
  for (const a of d.atos_propostos ?? []) atos.set(`${d.case_id}::${a.id}`, { ...a, case_id: d.case_id, territory_id: d.territory_id, date: d.date });
}
const votes = new Map<string, boolean[]>();
for (const f of readdirSync("data/ensemble").filter(f => /^verdict-\d+-\w+\.json$/.test(f))) {
  let arr: any[]; try { arr = JSON.parse(readFileSync(join("data/ensemble", f), "utf-8")); } catch { continue; }
  for (const v of arr) { if (!v?.uid) continue; if (!votes.has(v.uid)) votes.set(v.uid, []); votes.get(v.uid)!.push(!!v.relevante); }
}

const out: Record<string, { rel: boolean; fonte: string }> = {};
const fila: string[] = [];
const cont: Record<string, number> = {};

for (const [uid, a] of atos) {
  const t = norm(`${a.evidencia_trecho ?? ""} ${a.tipo ?? ""}`);
  const hit = REGRAS.find(r => r.re.test(t));
  if (hit) { out[uid] = { rel: hit.rel, fonte: hit.id }; cont[hit.id] = (cont[hit.id] ?? 0) + 1; continue; }
  const valor = typeof a.valor === "number" ? a.valor : null;
  if (valor !== null && valor >= LIMIAR_MATERIALIDADE) {
    out[uid] = { rel: true, fonte: "R20 materialidade" };
    cont["R20 materialidade"] = (cont["R20 materialidade"] ?? 0) + 1;
    continue;
  }
  const v = votes.get(uid);
  if (v && v.length >= 2 && v.every(x => x)) { out[uid] = { rel: true, fonte: "consenso" }; cont["consenso SIM"] = (cont["consenso SIM"] ?? 0) + 1; }
  else if (v && v.length >= 2 && v.every(x => !x)) { out[uid] = { rel: false, fonte: "consenso" }; cont["consenso NAO"] = (cont["consenso NAO"] ?? 0) + 1; }
  else fila.push(uid);
}

writeFileSync("data/ensemble/decisoes.json", JSON.stringify({ decisoes: out, fila }, null, 2));
const sim = Object.values(out).filter(d => d.rel).length;
console.log(`atos: ${atos.size}`);
for (const [k, v] of Object.entries(cont).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);
console.log(`\ndecididos: ${Object.keys(out).length}  (${sim} relevantes / ${Object.keys(out).length - sim} não)`);
console.log(`fila humana: ${fila.length}`);
