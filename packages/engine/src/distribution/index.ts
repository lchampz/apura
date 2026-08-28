import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { getRepoRoot } from "../paths.js";

const WHATSAPP_MAX_CHARS = 4096;
const SITE_BASE_URL = "https://apura.ai";

const TIPO_LABEL_EN: Record<string, string> = {
  dispensa_licitacao: "Direct procurement",
  contratacao_emergencial: "Emergency contract",
  nomeacao: "Appointment",
  subsidio: "Subsidy",
  decreto_emergencia: "Emergency decree",
  outros_relevantes: "Other relevant act",
};

function aprovada(noticia: Record<string, unknown>): boolean {
  return Boolean(noticia.human_approved);
}

function filtrarNoticias(
  edicao: Record<string, unknown>,
  municipio: string | null,
  apenasAprovadas: boolean,
): Record<string, unknown>[] {
  let noticias = (edicao.noticias as Record<string, unknown>[] | undefined) ?? [];
  if (municipio) {
    noticias = noticias.filter(
      (n) => n.municipio_id === municipio || n.municipio === municipio,
    );
  }
  if (apenasAprovadas) {
    noticias = noticias.filter((n) => aprovada(n));
  }
  return noticias;
}

function truncar(texto: string, limite: number): string {
  if (texto.length <= limite) {
    return texto;
  }
  return `${texto.slice(0, limite - 1).trimEnd()}…`;
}

export function generateWhatsappCard(
  noticia: Record<string, unknown>,
  baseUrl = SITE_BASE_URL,
): string {
  const titulo = String(noticia.titulo_en ?? noticia.titulo ?? "Apura bulletin");
  const resumo = String(noticia.resumo_en ?? noticia.lead ?? "");
  const municipio = String(noticia.municipio ?? "");
  const uf = String(noticia.uf ?? "");
  const data = String(noticia.data ?? "");
  const pdf = String(noticia.pdf_url ?? "");
  const evidencia = String(noticia.evidencia ?? "");

  const linhas = [
    `*APURA* — ${municipio}/${uf} · ${data}`,
    "",
    `*${titulo}*`,
    resumo,
    "",
    evidencia ? `Evidence: _${evidencia.slice(0, 280)}_` : "",
    pdf && pdf !== "#" ? `Source: ${pdf}` : "",
    `${baseUrl.replace(/\/$/, "")}/#noticia-${String(noticia.id ?? "")}`,
    "",
    "Verified excerpt from the official gazette · apura.ai",
  ];
  let texto = linhas.join("\n");
  texto = texto.replace(/\n{3,}/g, "\n\n").trim();
  return truncar(texto, WHATSAPP_MAX_CHARS);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function generateEmailDigest(
  edicao: Record<string, unknown>,
  municipio: string | null = null,
): string {
  const edicaoData = String(edicao.edicao ?? "");
  const noticias = filtrarNoticias(edicao, municipio, true);
  let tituloEdicao = `Apura — Edition ${edicaoData}`;
  if (municipio) {
    const mun = ((edicao.municipios as Record<string, unknown>[] | undefined) ?? []).find(
      (m) => m.id === municipio,
    );
    if (mun) {
      tituloEdicao += ` · ${String(mun.nome)}/${String(mun.uf)}`;
    }
  }

  const itemsHtml = noticias.map((n) => {
    const titulo = escapeHtml(String(n.titulo_en ?? n.titulo ?? ""));
    const lead = escapeHtml(String(n.resumo_en ?? n.lead ?? ""));
    const evidencia = escapeHtml(String(n.evidencia ?? ""));
    const pdf = escapeHtml(String(n.pdf_url ?? "#"));
    const tipo = TIPO_LABEL_EN[String(n.tipo ?? "")] ?? String(n.tipo ?? "");
    return `<article style="margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:1px solid #ece7df;">
  <h2 style="font-family:Georgia,serif;font-size:1.15rem;margin:0 0 .5rem;">${titulo}</h2>
  <p style="color:#4a4a4a;margin:0 0 .5rem;">${lead}</p>
  <p style="font-size:.85rem;color:#6b7280;margin:0 0 .75rem;">
    ${escapeHtml(String(n.municipio ?? ""))}/${escapeHtml(String(n.uf ?? ""))} · ${escapeHtml(String(n.data ?? ""))} · ${escapeHtml(tipo)}
  </p>
  <blockquote style="margin:0 0 .75rem;padding-left:1rem;border-left:3px solid #8b1e2f;font-style:italic;color:#4a4a4a;">
    ${evidencia}
  </blockquote>
  <p style="margin:0;"><a href="${pdf}" style="color:#8b1e2f;font-weight:600;">Original PDF →</a></p>
</article>`;
  });

  const corpo =
    itemsHtml.length > 0
      ? itemsHtml.join("\n")
      : "<p>No approved items in this edition.</p>";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(tituloEdicao)}</title>
</head>
<body style="font-family:Georgia,serif;background:#f7f4ef;color:#1a1a1a;margin:0;padding:1.5rem;">
  <div style="max-width:640px;margin:0 auto;background:#fff;padding:2rem;box-shadow:0 2px 24px rgba(26,26,26,.06);">
    <header style="border-bottom:3px solid #8b1e2f;padding-bottom:1rem;margin-bottom:1.5rem;">
      <p style="font-family:system-ui,sans-serif;font-size:.75rem;text-transform:uppercase;letter-spacing:.12em;color:#8b1e2f;margin:0 0 .25rem;">APURA</p>
      <h1 style="font-size:1.5rem;margin:0;">${escapeHtml(tituloEdicao)}</h1>
      <p style="font-family:system-ui,sans-serif;font-size:.85rem;color:#4a4a4a;margin:.5rem 0 0;">
        Official gazettes, read for you — verified excerpts with sources.
      </p>
    </header>
    <main>
      ${corpo}
    </main>
    <footer style="margin-top:2rem;padding-top:1rem;border-top:1px solid #ece7df;font-family:system-ui,sans-serif;font-size:.75rem;color:#6b7280;">
      <p style="margin:0;">Apura · apura.ai · Data: Querido Diário / Open Knowledge Brasil (CC-BY)</p>
    </footer>
  </div>
</body>
</html>`;
}

export function generateWidgetJson(edicao: Record<string, unknown>): Record<string, unknown> {
  const noticias = filtrarNoticias(edicao, null, true);
  const meta = (edicao.meta as Record<string, unknown> | undefined) ?? {};
  return {
    schema: "apura.widget.v1",
    edicao: edicao.edicao,
    gerado_em: meta.gerado_em,
    items: noticias.map((n) => ({
      id: n.id,
      titulo: n.titulo_en ?? n.titulo,
      resumo: n.resumo_en ?? n.lead,
      municipio: n.municipio,
      uf: n.uf,
      data: n.data,
      tipo: n.tipo,
      pdf_url: n.pdf_url,
      evidencia: n.evidencia,
      selo: n.selo,
    })),
  };
}

function montarDigestEdicao(
  edicao: Record<string, unknown>,
  noticias: Record<string, unknown>[],
  baseUrl: string,
): string {
  const edicaoData = String(edicao.edicao ?? "");
  const headlines = noticias.slice(0, 5).map((n) => {
    const titulo = String(n.titulo_en ?? n.titulo ?? "");
    const mun = String(n.municipio ?? "");
    const uf = String(n.uf ?? "");
    return `${titulo} (${mun}, ${uf})`;
  });
  const editionUrl = `${baseUrl.replace(/\/$/, "")}/`;
  const linhas = [`APURA — All municipalities, ${edicaoData}`, ...headlines, `Read verified excerpts: ${editionUrl}`];
  return truncar(linhas.join("\n"), WHATSAPP_MAX_CHARS);
}

async function escreverWhatsappCards(
  noticias: Record<string, unknown>[],
  destDir: string,
  baseUrl: string,
): Promise<string[]> {
  await mkdir(destDir, { recursive: true });
  const paths: string[] = [];
  for (const n of noticias) {
    const texto = generateWhatsappCard(n, baseUrl);
    const path = join(destDir, `${String(n.id)}.txt`);
    await writeFile(path, `${texto}\n`, "utf-8");
    paths.push(path);
  }
  return paths;
}

/** Generate dist/ artifacts from site/edicao.json (parity with legacy distribuir). */
export async function distribute(
  edicaoPath?: string,
  destRoot?: string,
  options: { baseUrl?: string; repoRoot?: string } = {},
): Promise<Record<string, string>> {
  const repoRoot = options.repoRoot ?? getRepoRoot();
  const baseUrl = options.baseUrl ?? SITE_BASE_URL;
  const src = edicaoPath ?? join(repoRoot, "site", "edicao.json");
  const root = destRoot ?? join(repoRoot, "dist");
  const edicao = JSON.parse(await readFile(src, "utf-8")) as Record<string, unknown>;

  const allNoticias = (edicao.noticias as Record<string, unknown>[] | undefined) ?? [];
  const aprovadas = allNoticias.filter((n) => aprovada(n));
  const rascunho = allNoticias.filter((n) => !aprovada(n));

  await escreverWhatsappCards(aprovadas, join(root, "whatsapp"), baseUrl);
  if (rascunho.length > 0) {
    await escreverWhatsappCards(rascunho, join(root, "draft", "whatsapp"), baseUrl);
  }

  const emailDir = join(root, "email");
  await mkdir(emailDir, { recursive: true });
  const digestHtml = generateEmailDigest(edicao);
  const digestPath = join(emailDir, "digest.html");
  const previewPath = join(emailDir, "preview.html");
  await writeFile(digestPath, digestHtml, "utf-8");
  await writeFile(previewPath, digestHtml, "utf-8");

  if (rascunho.length > 0) {
    const draftEmail = join(root, "draft", "email");
    await mkdir(draftEmail, { recursive: true });
    const draftEdicao = { ...edicao, noticias: rascunho };
    await writeFile(join(draftEmail, "digest.html"), generateEmailDigest(draftEdicao), "utf-8");
  }

  const widgetDir = join(root, "widget");
  await mkdir(widgetDir, { recursive: true });
  const feedPath = join(widgetDir, "feed.json");
  const feedJson = JSON.stringify(generateWidgetJson(edicao), null, 2);
  await writeFile(feedPath, feedJson, "utf-8");

  if (rascunho.length > 0) {
    const draftWidget = join(root, "draft", "widget");
    await mkdir(draftWidget, { recursive: true });
    const draftEdicao = { ...edicao, noticias: rascunho };
    await writeFile(
      join(draftWidget, "feed.json"),
      JSON.stringify(generateWidgetJson(draftEdicao), null, 2),
      "utf-8",
    );
  }

  if (destRoot == null) {
    const siteWidget = join(repoRoot, "site", "widget");
    await mkdir(siteWidget, { recursive: true });
    await writeFile(join(siteWidget, "feed.json"), feedJson, "utf-8");
  }

  const digestTexto = montarDigestEdicao(edicao, aprovadas, baseUrl);
  const digestWaPath = join(root, "whatsapp", "edition-digest.txt");
  await writeFile(digestWaPath, `${digestTexto}\n`, "utf-8");

  return {
    digest: resolve(digestPath),
    preview: resolve(previewPath),
    widget: resolve(feedPath),
    whatsapp_digest: resolve(digestWaPath),
  };
}
