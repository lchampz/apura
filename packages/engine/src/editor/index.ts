import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { getCasesDir, getRepoRoot, getSolutionDir } from "../paths.js";

const MUNICIPIOS = [
  { id: "2700706", nome: "Batalha", uf: "AL" },
  { id: "2700904", nome: "Belo Monte", uf: "AL" },
  { id: "2701209", nome: "Cacimbinhas", uf: "AL" },
  { id: "2100105", nome: "Afonso Cunha", uf: "MA" },
  { id: "2100303", nome: "Aldeias Altas", uf: "MA" },
] as const;

const TIPO_TITULO: Record<string, string> = {
  dispensa_licitacao: "Contratação direta publicada no diário",
  contratacao_emergencial: "Contratação emergencial no diário oficial",
  nomeacao: "Portaria de pessoal publicada",
  subsidio: "Subsídio ou verba publicada",
  decreto_emergencia: "Decreto de emergência publicado",
  outros_relevantes: "Ato relevante no diário oficial",
};

const TIPO_TITULO_EN: Record<string, string> = {
  dispensa_licitacao: "Direct procurement published in the gazette",
  contratacao_emergencial: "Emergency contract in the official gazette",
  nomeacao: "Personnel appointment published",
  subsidio: "Subsidy or grant published",
  decreto_emergencia: "Emergency decree published",
  outros_relevantes: "Relevant act in the official gazette",
};

function resumoEn(ato: Record<string, unknown>, lead: string, tipo: string): string {
  const parts: string[] = [];
  if (ato.contratado_cnpj) {
    parts.push(`CNPJ ${String(ato.contratado_cnpj)}`);
  }
  if (ato.fundamento) {
    parts.push(String(ato.fundamento).slice(0, 120));
  }
  if (parts.length > 0) {
    return parts.join(" — ");
  }
  const tipoStub: Record<string, string> = {
    dispensa_licitacao: "Direct procurement notice with verified excerpt from the gazette.",
    contratacao_emergencial: "Emergency hiring published in the municipal gazette.",
    nomeacao: "Personnel act published in the official gazette.",
    subsidio: "Subsidy or grant published in the official gazette.",
    decreto_emergencia: "Emergency decree published in the official gazette.",
    outros_relevantes: "Relevant administrative act from the official gazette.",
  };
  return tipoStub[tipo] ?? (lead.slice(0, 160) || "Verified excerpt from the official gazette.");
}

function confiancaLabel(valor: number | null | undefined): string {
  if (valor == null) {
    return "media";
  }
  if (valor >= 0.85) {
    return "alta";
  }
  if (valor >= 0.6) {
    return "media";
  }
  return "baixa";
}

async function loadMeta(
  caseId: string,
  casesDir = getCasesDir(),
): Promise<Record<string, unknown>> {
  const metaPath = join(casesDir, `${caseId}.meta.json`);
  try {
    return JSON.parse(await readFile(metaPath, "utf-8")) as Record<string, unknown>;
  } catch {
    const lastUnderscore = caseId.lastIndexOf("_");
    return {
      territory_id: caseId.slice(0, lastUnderscore),
      date: caseId.slice(lastUnderscore + 1),
      pdf_url: "#",
      edition: "",
    };
  }
}

function atoParaNoticia(
  ato: Record<string, unknown>,
  caseId: string,
  idx: number,
  meta: Record<string, unknown>,
): Record<string, unknown> {
  const territoryId = String(meta.territory_id ?? caseId.slice(0, caseId.lastIndexOf("_")));
  const municipio = MUNICIPIOS.find((m) => m.id === territoryId);
  const nome = municipio?.nome ?? String(meta.territory_name ?? territoryId);
  const uf = municipio?.uf ?? String(meta.state_code ?? "??");
  const data = String(meta.date ?? caseId.slice(caseId.lastIndexOf("_") + 1));
  const tipo = String(ato.tipo ?? "outros_relevantes");
  const evidencia = String(ato.evidencia_trecho ?? "");

  const leadParts: string[] = [];
  if (ato.contratado_cnpj) {
    leadParts.push(`CNPJ ${String(ato.contratado_cnpj)}`);
  }
  if (ato.fundamento) {
    leadParts.push(String(ato.fundamento).slice(0, 120));
  }

  const confiancaNum = ato.confianca;
  const confiancaLabelValue =
    typeof confiancaNum === "string" ? confiancaNum : confiancaLabel(confiancaNum as number);

  let emApuracao = Boolean(ato.em_apuracao);
  if (!emApuracao && confiancaNum != null && typeof confiancaNum === "number") {
    emApuracao = confiancaNum < 0.6;
  }

  const lead = leadParts.length > 0 ? leadParts.join(" — ") : evidencia.slice(0, 160);
  const titulo = TIPO_TITULO[tipo] ?? "Ato no diário oficial";
  const humanApproved = !emApuracao;

  return {
    id: `${caseId}-${String(idx).padStart(2, "0")}`,
    municipio_id: territoryId,
    municipio: nome,
    uf,
    data,
    titulo,
    titulo_en: TIPO_TITULO_EN[tipo] ?? "Act in the official gazette",
    lead,
    resumo_en: resumoEn(ato, lead, tipo),
    tipo,
    confianca: confiancaLabelValue,
    evidencia: evidencia.slice(0, 300),
    pdf_url: meta.pdf_url ?? "#",
    edicao: String(meta.edition ?? ""),
    em_apuracao: emApuracao,
    similaridade_score: ato.similaridade_score ?? null,
    selo: emApuracao ? "em_apuracao" : "verificado",
    human_approved: humanApproved,
  };
}

/** Generate site/edicao.json from data/solution/ (parity with legacy gerar_edicao). */
export async function generateEdition(
  destino?: string,
  repoRoot = getRepoRoot(),
): Promise<string> {
  const dest = destino ?? join(repoRoot, "site", "edicao.json");
  const solutionDir = getSolutionDir(repoRoot);
  const casesDir = getCasesDir(repoRoot);
  const noticias: Record<string, unknown>[] = [];

  const entries = await readdir(solutionDir);
  const jsonFiles = entries.filter((name) => name.endsWith(".json")).sort();

  for (const fileName of jsonFiles) {
    const payload = JSON.parse(
      await readFile(join(solutionDir, fileName), "utf-8"),
    ) as Record<string, unknown>;
    const caseId = String(payload.case_id ?? fileName.replace(/\.json$/, ""));
    const meta = await loadMeta(caseId, casesDir);
    const atos = (payload.atos as Record<string, unknown>[] | undefined) ?? [];
    for (let i = 0; i < atos.length; i += 1) {
      noticias.push(atoParaNoticia(atos[i]!, caseId, i + 1, meta));
    }
  }

  noticias.sort((a, b) => {
    const dataCmp = String(b.data).localeCompare(String(a.data));
    if (dataCmp !== 0) {
      return dataCmp;
    }
    return String(b.municipio_id).localeCompare(String(a.municipio_id));
  });

  const edicaoData =
    noticias.length > 0
      ? String(noticias[0]!.data)
      : new Date().toISOString().slice(0, 10);

  const edicao = {
    edicao: edicaoData,
    municipios: MUNICIPIOS,
    noticias,
    meta: {
      gerado_em: new Date().toISOString(),
      versao_pipeline: "0.3.0-pipeline_hibrido_v1",
      fonte: "data/solution/",
    },
  };

  await writeFile(dest, `${JSON.stringify(edicao, null, 2)}\n`, "utf-8");
  return resolve(dest);
}
