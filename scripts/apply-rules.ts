// Aplica as regras editoriais sobre os divergentes do ensemble.
// A régua é humana; a aplicação é mecânica, auditável e reprodutível.
// Princípio: o ato é relevante quando dinheiro público foi COMPROMETIDO
// ou o quadro de pessoal MUDOU. Intenção e trâmite interno não são notícia.
import { readFileSync, writeFileSync } from "node:fs";

type Ato = { uid: string; tipo: string; valor: number | null; quem: string | null; excerto: string };
const norm = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const REGRAS: Array<{ id: string; rel: boolean; re: RegExp }> = [
  // --- NÃO: trâmite, intenção, rotina ---
  { id: "R1 pessoal-individual", rel: false, re: /progressao funcional|adicional de titulacao|adicional por tempo|anuenio|quinquenio|trienio|licenca (premio|maternidade|paternidade|para tratamento|sem vencimento|medica)|averbacao de tempo|enquadramento|ferias|abono de permanencia|elevacao de (classe|nivel)|gratificacao natalina/ },
  { id: "R2 simbolico-sem-despesa", rel: false, re: /denomina(cao|r|\s)|passa a denominar|utilidade publica|titulo de cidadao|data comemorativa|instituiu? o dia|ponto facultativo|luto oficial|feriado/ },
  { id: "R4 remanejamento-contabil", rel: false, re: /credito (adicional )?suplementar|credito especial|anulacao de dotacao|remanejamento|transposicao|excesso de arrecadacao|superavit financeiro|abre credito/ },
  { id: "R5 licitacao-futura", rel: false, re: /futura e eventual|aviso de (licitacao|pregao)|abertura de licitacao|torna publico.{0,40}licitacao|sessao publica|recebimento de propostas|licitacao (deserta|fracassada)|republicacao do edital/ },
  { id: "R6 gestao-interna-contrato", rel: false, re: /gestor e fiscal|fiscal do contrato|designar.{0,30}(gestor|fiscal)|comissao de (recebimento|fiscalizacao)|apostilamento/ },
  { id: "R3a concurso-procedimental", rel: false, re: /homologacao das inscricoes|deferimento de inscricao|indeferimento|convocacao para (a )?(prova|exame|avaliacao|teste|pericia|entrega de documentos)|resultado (preliminar|de recurso|dos recursos)|cronograma|retificacao do edital|errata|gabarito/ },

  { id: "R9 notificacao-a-particular", rel: false, re: /notificacao de tombamento|notificar que esta promovendo|dirige-se a vossa senhoria|notificacao (extrajudicial|de lancamento)|auto de infracao|intimacao/ },

  { id: "R12 relatorio-ruido", rel: false, re: /relatorio (de gestao|resumido|bimestral|quadrimestral|anual|de atividades)|balancete|prestacao de contas|demonstrativo|anexo (i|ii|iii|iv|v)\b|ata da (sessao|reuniao)|pauta da sessao|expediente do dia|comunicado interno|circular|memorando|portaria de ferias/ },

  // --- SIM: dinheiro comprometido ou quadro alterado ---
  { id: "R7 contrato-firmado", rel: true, re: /extrato (do |de )?(contrato|ata|termo)|contrato (n|no|nº)|ata de registro de precos|termo de (contrato|colaboracao|fomento|convenio)|firmado entre|homologa(r|cao|do).{0,40}(pregao|licitacao|processo)|adjudica(r|cao|do)|ratifica(r|cao).{0,30}(dispensa|inexigibilidade)|dispensa de licitacao|inexigibilidade|contratacao emergencial|termo aditivo/ },
  { id: "R3b pessoal-serie", rel: false, re: /\bnomear\b|nomeacao|dar posse|tomar posse|posse dos?|\bexonerar\b|exoneracao|dispensar? do cargo|destitui|designar.{0,30}(secretari|diretor|chefe|coordenador)|admissao|contratacao temporaria|conceder? (bonus|gratificacao|abono|diaria)|cobertura de despesa|ressarcimento|reembolso/ },
  { id: "R10 fomento-cultural-resultado", rel: true, re: /resultado final.{0,60}(edital|fomento)|lei paulo gustavo|lei aldir blanc|homologacao.{0,40}(fomento|premi)|projetos (aprovados|contemplados|habilitados)/ },
  { id: "R11 risco-democratico", rel: true, re: /regimento interno|voto secreto|voto aberto|quorum|sessao secreta|altera.{0,40}(lei organica|regimento)|revoga.{0,40}(artigo|art\.).{0,60}(regimento|lei organica)|prerrogativa|sigilo|transparencia|prazo de publicidade|audiencia publica|conselho (municipal|de controle)|mandato|reeleicao|perda de mandato|cassacao/ },
  { id: "R8 emergencia-subsidio", rel: true, re: /estado de (calamidade|emergencia)|decreta emergencia|situacao de emergencia|concessao de (subvencao|auxilio|subsidio|bolsa)|repasse (de|ao|a)|transferencia de recursos/ },
];

const atos: Ato[] = JSON.parse(readFileSync("data/ensemble/divergentes.json", "utf-8"));
const dec: Array<{ uid: string; rel: boolean; regra: string }> = [];
const resto: Ato[] = [];

for (const a of atos) {
  const t = norm(`${a.excerto} ${a.tipo ?? ""}`);
  const hit = REGRAS.find(r => r.re.test(t));
  if (hit) dec.push({ uid: a.uid, rel: hit.rel, regra: hit.id });
  else resto.push(a);
}

const cont: Record<string, number> = {};
for (const d of dec) cont[d.regra] = (cont[d.regra] ?? 0) + 1;

writeFileSync("data/ensemble/regras-aplicadas.json", JSON.stringify({ decididos: dec, resto: resto.map(r => r.uid) }, null, 2));
writeFileSync("data/ensemble/resto.json", JSON.stringify(resto, null, 2));

console.log(`divergentes: ${atos.length}`);
for (const [k, v] of Object.entries(cont).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(v).padStart(3)}  ${k}  ->  ${REGRAS.find(r => r.id === k)!.rel ? "SIM" : "nao"}`);
}
console.log(`decididos por regra: ${dec.length} (${dec.filter(d => d.rel).length} sim / ${dec.filter(d => !d.rel).length} nao)`);
console.log(`RESTO para revisar: ${resto.length}`);
