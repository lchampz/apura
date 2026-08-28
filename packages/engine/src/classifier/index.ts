import { extractCnpjs, formatCnpj } from "../validators/index.js";
import type { Act, ActType, Block } from "../types/index.js";

export const ACT_TYPES = [
  "dispensa_licitacao",
  "contratacao_emergencial",
  "nomeacao",
  "subsidio",
  "decreto_emergencia",
  "outros_relevantes",
  "expediente",
] as const satisfies readonly ActType[];

const RE_DISPENSA =
  /(dispensa|inexigibilidade|extrato do contrato|extrato de aditivo|aditivo contratual|contrato n[º°])/i;
const RE_TERMO_COLABORACAO =
  /(termo de colaboração|termo de fomento|extrato de publicação do .+ aditivo)/i;
const RE_DECRETO_ORCAMENTARIO = /(cr[eé]dito adicional|abre cr[eé]dito suplementar|abre no or[cç]amento)/i;
const RE_APOSENTADORIA = /aposentadoria/i;
const RE_EMERGENCIAL =
  /(contrata[cç][aã]o emergencial|calamidade p[uú]blica|estado de emerg[eê]ncia)/i;
const RE_NOMEACAO = /(nomear|exonerar|designar|portaria n\.?\s*\d+\/\d{4})/i;
const RE_PORTARIA_ANO = /portaria\s+n\.?\s*\d+\/\s*(\d{4})/i;
const RE_DATA_ASSINATURA = /em,\s*\d+\s+de\s+\w+\s+de\s+(\d{4})/i;
const RE_DOM_ANO = /(?:DOM|Di[aá]rio).*?Ano\s+(\d{4})/gi;
const RE_NOTA_INFORMATIVA = /nota informativa/i;
const RE_COVID_SAUDE =
  /(covid|coronav[ií]rus|pandemi|cirurgias eletivas|secretaria municipal de sa[uú]de)/i;
const RE_FUNDAMENTO = /(Fundamenta[cç][aã]o Legal:[^\n–]+(?:–[^\n–]+)?)/i;
const RE_CONVOCATORIA =
  /(resultado de julgamento de propostas|aviso de contratação direta|recebendo propostas financeiras|prazo para envio das propostas|aviso de julgamento de documentos)/i;
const RE_CONTRATACAO_CONCRETIZADA =
  /(autorizo o (objeto|referido)|contrato n[º°]\s*\d+\/\d{4}|extrato de contrato|extrato do contrato|termo aditivo|firmado em \d{2}\/\d{2}\/\d{4})/i;
const RE_CNPJ_CONTRATADA =
  /(?:CONTRATADA|EMPRESA|ORGANIZA[CÇ][AÃ]O DA SOCIEDADE CIVIL)[:\s][\s\S]{0,160}?CNPJ[:\s]*(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})/i;
const RE_VALOR =
  /(?:VALOR|import[aâ]ncia de|DO PRE[CÇ]O|montante(?:\s+no valor)? de)[:\s]*R\$\s*([\d.,]+)/i;
const RE_CABECALHO_INST = /(prefeito municipal|prefeitura municipal|cnpj:\s*\d{2}\.)/i;
const RE_DESIGNACAO = /extrato de publicação da portaria.*designa/i;
const RE_EXTRATO_CONTRATO = /extrato do contrato/i;
const RE_DOM_HEADER = /^\d*\s*DOM\s+-\s+/i;
const RE_DECRETO = /decreto\s+n[º°°]/i;
const RE_DISPENSA_CHAMAMENTO = /dispensa de chamamento p[uú]blico/i;
const RE_INQUERITO = /(inqu[eé]rito administrativo|instaura[cç][aã]o de inqu[eé]rito)/i;
const RE_ERRATA_ADITIVO = /extrato da errata.*termo aditivo/i;

function parseGazetteDate(dataStr: string | null | undefined): Date | null {
  if (!dataStr) {
    return null;
  }
  const parsed = new Date(`${dataStr}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function yearFromPortaria(block: string): number | null {
  const match = block.match(RE_PORTARIA_ANO);
  return match?.[1] ? Number(match[1]) : null;
}

function yearFromSignature(block: string): number | null {
  const match = block.match(RE_DATA_ASSINATURA);
  return match?.[1] ? Number(match[1]) : null;
}

function yearFromDom(block: string): number | null {
  const years: number[] = [];
  for (const match of block.matchAll(RE_DOM_ANO)) {
    if (match[1]) {
      years.push(Number(match[1]));
    }
  }
  return years.length > 0 ? Math.min(...years) : null;
}

function normalizeHyphenation(text: string): string {
  return text.replace(/(\w)-\s*\n\s*(\w)/g, "$1$2");
}

function isDomPageBlock(block: string): boolean {
  return RE_DOM_HEADER.test(block.trim().slice(0, 240));
}

export function isConvocatoria(block: string): boolean {
  if (!RE_CONVOCATORIA.test(block)) {
    return false;
  }
  return !RE_CONTRATACAO_CONCRETIZADA.test(block);
}

function isInformativeHealthNote(block: string): boolean {
  if (!RE_NOTA_INFORMATIVA.test(block)) {
    return false;
  }
  if (!RE_COVID_SAUDE.test(block)) {
    return false;
  }
  return !RE_CONTRATACAO_CONCRETIZADA.test(block);
}

export function isBudgetDecree(block: string): boolean {
  return RE_DECRETO_ORCAMENTARIO.test(block);
}

function isServerDesignation(block: string): boolean {
  const text = block.replace(/\n/g, " ");
  if (RE_DESIGNACAO.test(text)) {
    return true;
  }
  return /designa servidores.*(fiscaliz|gest[aã]o|acompanhamento)/i.test(text);
}

function isAppointmentDecree(block: string): boolean {
  if (!RE_DECRETO.test(block.slice(0, 400))) {
    return false;
  }
  if (!RE_NOMEACAO.test(block)) {
    return false;
  }
  return !(
    RE_DISPENSA.test(block) ||
    RE_CONTRATACAO_CONCRETIZADA.test(block) ||
    isBudgetDecree(block)
  );
}

function isBudgetDecreeOnDomPage(block: string): boolean {
  return isDomPageBlock(block) && isBudgetDecree(block);
}

function isPublicCallWaiver(block: string): boolean {
  const text = normalizeHyphenation(block).replace(/\n/g, " ");
  if (!RE_DISPENSA_CHAMAMENTO.test(text)) {
    return false;
  }
  return !RE_CONTRATACAO_CONCRETIZADA.test(text);
}

function isCollaborationTerm(block: string): boolean {
  return RE_TERMO_COLABORACAO.test(block);
}

function extractValue(block: string): number | null {
  const text = normalizeHyphenation(block).replace(/\n/g, " ");
  const match = text.match(RE_VALOR);
  if (!match?.[1]) {
    return null;
  }
  const raw = match[1].replace(/\./g, "").replace(",", ".");
  const value = Number(raw);
  return Number.isNaN(value) ? null : value;
}

function extractContractorCnpj(block: string): string | null {
  const match = block.replace(/\n/g, " ").match(RE_CNPJ_CONTRATADA);
  if (match?.[1]) {
    const formatted = formatCnpj(match[1]);
    if (formatted) {
      return formatted;
    }
  }
  const cnpjs = extractCnpjs(block.replace(/ /g, ""));
  return cnpjs[0] ?? null;
}

function isAmendmentWithoutValue(block: string): boolean {
  if (!/(extrato do )?termo aditivo/i.test(block)) {
    return false;
  }
  if (RE_EXTRATO_CONTRATO.test(block)) {
    return false;
  }
  const value = extractValue(block);
  const cnpj = extractContractorCnpj(block);
  if (isCollaborationTerm(block)) {
    return value === null;
  }
  return value === null && cnpj === null;
}

function isExtractAmendmentWithoutValue(block: string): boolean {
  if (!/^extrato do termo aditivo/i.test(block.trim())) {
    return false;
  }
  return extractValue(block) === null;
}

function isContractFragment(block: string): boolean {
  const start = block.trim().slice(0, 120);
  if (/^(EXTRATO|TERMO ADITIVO|DISPENSA|AVISO|DECRETO|PORTARIA)/i.test(start)) {
    return false;
  }
  if (RE_DISPENSA.test(block) || RE_TERMO_COLABORACAO.test(block)) {
    return extractValue(block) === null && extractContractorCnpj(block) === null;
  }
  return false;
}

function isAdministrativeOrdinance(block: string): boolean {
  if (!RE_NOMEACAO.test(block) && !RE_PORTARIA_ANO.test(block)) {
    return false;
  }
  if (RE_INQUERITO.test(block)) {
    return true;
  }
  if (isDomPageBlock(block) && RE_PORTARIA_ANO.test(block)) {
    return !RE_CONTRATACAO_CONCRETIZADA.test(block);
  }
  return false;
}

export function isRepublication(block: string, gazetteDate: Date | null): boolean {
  if (!gazetteDate) {
    return false;
  }
  const year = gazetteDate.getFullYear();
  const portYear = yearFromPortaria(block);
  if (portYear !== null && portYear < year) {
    return true;
  }
  const signatureYear = yearFromSignature(block);
  if (signatureYear !== null && signatureYear < year) {
    return true;
  }
  const domYear = yearFromDom(block);
  if (domYear !== null && domYear < year) {
    return true;
  }
  return false;
}

function extractLegalBasis(block: string): string | null {
  const match = block.replace(/\n/g, " ").match(RE_FUNDAMENTO);
  return match?.[1]?.trim() ?? null;
}

function evidenceSnippet(block: string): string {
  const flat = block.replace(/\s+/g, " ");
  const patterns = [
    /decreto municipal n[º°].*?cr[eé]dito adicional/i,
    /cr[eé]dito adicional suplementar/i,
    /extrato do contrato/i,
    /extrato de publicação do .+ aditivo/i,
    /termo aditivo/i,
    /procedimento de contrata/i,
  ];
  for (const pattern of patterns) {
    const match = flat.match(pattern);
    if (match?.index !== undefined) {
      return flat.slice(match.index, match.index + 280).trim();
    }
  }

  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
  let startIdx: number | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    if (/(contratado:|dispensa|inexigibilidade|nomear|decreto n|portaria n)/i.test(lines[index]!)) {
      startIdx = index;
      break;
    }
  }
  if (startIdx === null) {
    return block.slice(0, 400);
  }

  const snippetLines: string[] = [];
  for (const line of lines.slice(startIdx)) {
    snippetLines.push(line);
    if (snippetLines.join(" ").length >= 120) {
      break;
    }
  }
  return snippetLines.join(" ");
}

function classifyType(block: string): ActType {
  if (isBudgetDecree(block)) {
    return "outros_relevantes";
  }
  if (isCollaborationTerm(block) && !isServerDesignation(block)) {
    return "outros_relevantes";
  }
  if (RE_DISPENSA.test(block)) {
    return "dispensa_licitacao";
  }
  if (RE_EMERGENCIAL.test(block) && RE_CONTRATACAO_CONCRETIZADA.test(block)) {
    return "contratacao_emergencial";
  }
  if (RE_APOSENTADORIA.test(block)) {
    return "nomeacao";
  }
  if (RE_NOMEACAO.test(block)) {
    return "nomeacao";
  }
  return "expediente";
}

function isHeaderOnly(block: string): boolean {
  if (!RE_CABECALHO_INST.test(block)) {
    return false;
  }
  return !(
    isBudgetDecree(block) ||
    RE_DISPENSA.test(block) ||
    RE_TERMO_COLABORACAO.test(block) ||
    RE_CONTRATACAO_CONCRETIZADA.test(block) ||
    RE_NOMEACAO.test(block) ||
    RE_APOSENTADORIA.test(block) ||
    /decreto n/i.test(block)
  );
}

export function classifyBlock(
  block: Block,
  context: { gazetteDate?: string | null } = {},
): Act {
  const text = block.texto;
  const gazetteDate = parseGazetteDate(context.gazetteDate);
  const convocatoria = isConvocatoria(text);
  const publicCallWaiver = isPublicCallWaiver(text);
  const healthNote = isInformativeHealthNote(text);
  const headerOnly = isHeaderOnly(text);
  const designation = isServerDesignation(text);
  const appointmentDecree = isAppointmentDecree(text);
  const budgetOnDom = isBudgetDecreeOnDomPage(text);
  const amendmentNoValue = isAmendmentWithoutValue(text);
  const extractAmendmentNoValue = isExtractAmendmentWithoutValue(text);
  const fragment = isContractFragment(text);
  const adminOrdinance = isAdministrativeOrdinance(text);
  const errataAmendment = RE_ERRATA_ADITIVO.test(text);
  let tipo = classifyType(text);
  const republicado = isRepublication(text, gazetteDate);
  const valor = extractValue(text);

  let relevante: boolean;
  let confianca: number;

  if (
    healthNote ||
    headerOnly ||
    designation ||
    appointmentDecree ||
    budgetOnDom ||
    amendmentNoValue ||
    extractAmendmentNoValue ||
    fragment ||
    adminOrdinance ||
    errataAmendment ||
    publicCallWaiver
  ) {
    relevante = false;
    confianca = 0.95;
    tipo = "expediente";
  } else if (convocatoria) {
    relevante = false;
    confianca = 0.9;
    tipo = "expediente";
  } else if (republicado && ["nomeacao", "dispensa_licitacao", "outros_relevantes"].includes(tipo)) {
    relevante = false;
    confianca = 0.95;
  } else if (
    ["dispensa_licitacao", "contratacao_emergencial", "decreto_emergencia", "outros_relevantes"].includes(
      tipo,
    )
  ) {
    if (tipo === "outros_relevantes" && isCollaborationTerm(text) && valor === null) {
      relevante = false;
      confianca = 0.85;
    } else {
      relevante = true;
      confianca = 0.85;
    }
  } else if (tipo === "nomeacao" && !republicado) {
    relevante = true;
    confianca = 0.7;
  } else if (tipo === "expediente") {
    relevante = false;
    confianca = 0.9;
  } else {
    relevante = false;
    confianca = 0.5;
  }

  let cnpj: string | null = null;
  if (relevante && (tipo === "dispensa_licitacao" || tipo === "outros_relevantes")) {
    if (!isBudgetDecree(text)) {
      cnpj = extractContractorCnpj(text);
    }
  }

  let gravidade = "media";
  if (tipo === "dispensa_licitacao" && valor && valor >= 100_000) {
    gravidade = "alta";
  } else if (tipo === "outros_relevantes") {
    gravidade = "media";
  } else if (tipo === "nomeacao") {
    gravidade = "baixa";
  }

  return {
    ...block,
    tipo,
    relevante,
    confianca,
    republicado,
    contratado_cnpj: cnpj,
    fundamento: relevante ? extractLegalBasis(text) : null,
    valor: relevante ? valor : null,
    evidencia_trecho: relevante ? evidenceSnippet(text) : null,
    gravidade,
  };
}

/** Python-parity alias for classifyBlock. */
export function classify(
  block: Block,
  options: { dataDiario?: string | null } = {},
): Act {
  return classifyBlock(block, { gazetteDate: options.dataDiario });
}

export { ACT_TYPES as TIPOS };
