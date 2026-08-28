"""Camada de distribuição — WhatsApp, e-mail e widget embed."""

from __future__ import annotations

import html
import json
import re
from pathlib import Path
from urllib.parse import quote

REPO_ROOT = Path(__file__).resolve().parents[2]
WHATSAPP_MAX_CHARS = 4096
SITE_BASE_URL = "https://apura.ai"

TIPO_LABEL_PT = {
    "dispensa_licitacao": "Dispensa de licitação",
    "contratacao_emergencial": "Contratação emergencial",
    "nomeacao": "Nomeação",
    "subsidio": "Subsídio",
    "decreto_emergencia": "Decreto de emergência",
    "outros_relevantes": "Outros relevantes",
}

TIPO_LABEL_EN = {
    "dispensa_licitacao": "Direct procurement",
    "contratacao_emergencial": "Emergency contract",
    "nomeacao": "Appointment",
    "subsidio": "Subsidy",
    "decreto_emergencia": "Emergency decree",
    "outros_relevantes": "Other relevant act",
}


def _aprovada(noticia: dict) -> bool:
    return bool(noticia.get("human_approved"))


def _filtrar_noticias(edicao: dict, municipio: str | None = None, *, apenas_aprovadas: bool) -> list[dict]:
    noticias = edicao.get("noticias", [])
    if municipio:
        noticias = [n for n in noticias if n.get("municipio_id") == municipio or n.get("municipio") == municipio]
    if apenas_aprovadas:
        noticias = [n for n in noticias if _aprovada(n)]
    return noticias


def _truncar(texto: str, limite: int) -> str:
    if len(texto) <= limite:
        return texto
    return texto[: limite - 1].rstrip() + "…"


def gerar_whatsapp_card(noticia: dict, *, base_url: str = SITE_BASE_URL) -> str:
    """Texto de compartilhamento WhatsApp (máx. 4096 chars para wa.me)."""
    titulo = noticia.get("titulo_en") or noticia.get("titulo", "Apura bulletin")
    resumo = noticia.get("resumo_en") or noticia.get("lead", "")
    municipio = noticia.get("municipio", "")
    uf = noticia.get("uf", "")
    data = noticia.get("data", "")
    pdf = noticia.get("pdf_url", "")
    evidencia = noticia.get("evidencia", "")

    linhas = [
        f"*APURA* — {municipio}/{uf} · {data}",
        "",
        f"*{titulo}*",
        resumo,
        "",
        f"Evidence: _{evidencia[:280]}_" if evidencia else "",
        f"Source: {pdf}" if pdf and pdf != "#" else "",
        f"{base_url.rstrip('/')}/#noticia-{noticia.get('id', '')}",
        "",
        "Verified excerpt from the official gazette · apura.ai",
    ]
    texto = "\n".join(l for l in linhas if l is not None)
    texto = re.sub(r"\n{3,}", "\n\n", texto.strip())
    return _truncar(texto, WHATSAPP_MAX_CHARS)


def gerar_whatsapp_url(texto: str) -> str:
    """URL wa.me com texto URL-encoded."""
    return f"https://wa.me/?text={quote(texto[:WHATSAPP_MAX_CHARS])}"


def gerar_email_digest(edicao: dict, municipio: str | None = None) -> str:
    """HTML de digest por e-mail a partir de edicao.json."""
    edicao_data = edicao.get("edicao", "")
    noticias = _filtrar_noticias(edicao, municipio, apenas_aprovadas=True)
    titulo_edicao = f"Apura — Edition {edicao_data}"
    if municipio:
        mun = next((m for m in edicao.get("municipios", []) if m["id"] == municipio), None)
        if mun:
            titulo_edicao += f" · {mun['nome']}/{mun['uf']}"

    items_html = []
    for n in noticias:
        titulo = html.escape(n.get("titulo_en") or n.get("titulo", ""))
        lead = html.escape(n.get("resumo_en") or n.get("lead", ""))
        evidencia = html.escape(n.get("evidencia", ""))
        pdf = html.escape(n.get("pdf_url", "#"))
        tipo = TIPO_LABEL_EN.get(n.get("tipo", ""), n.get("tipo", ""))
        items_html.append(
            f"""<article style="margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:1px solid #ece7df;">
  <h2 style="font-family:Georgia,serif;font-size:1.15rem;margin:0 0 .5rem;">{titulo}</h2>
  <p style="color:#4a4a4a;margin:0 0 .5rem;">{lead}</p>
  <p style="font-size:.85rem;color:#6b7280;margin:0 0 .75rem;">
    {html.escape(n.get('municipio',''))}/{html.escape(n.get('uf',''))} · {html.escape(n.get('data',''))} · {html.escape(tipo)}
  </p>
  <blockquote style="margin:0 0 .75rem;padding-left:1rem;border-left:3px solid #8b1e2f;font-style:italic;color:#4a4a4a;">
    {evidencia}
  </blockquote>
  <p style="margin:0;"><a href="{pdf}" style="color:#8b1e2f;font-weight:600;">Original PDF →</a></p>
</article>"""
        )

    corpo = "\n".join(items_html) if items_html else "<p>No approved items in this edition.</p>"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(titulo_edicao)}</title>
</head>
<body style="font-family:Georgia,serif;background:#f7f4ef;color:#1a1a1a;margin:0;padding:1.5rem;">
  <div style="max-width:640px;margin:0 auto;background:#fff;padding:2rem;box-shadow:0 2px 24px rgba(26,26,26,.06);">
    <header style="border-bottom:3px solid #8b1e2f;padding-bottom:1rem;margin-bottom:1.5rem;">
      <p style="font-family:system-ui,sans-serif;font-size:.75rem;text-transform:uppercase;letter-spacing:.12em;color:#8b1e2f;margin:0 0 .25rem;">APURA</p>
      <h1 style="font-size:1.5rem;margin:0;">{html.escape(titulo_edicao)}</h1>
      <p style="font-family:system-ui,sans-serif;font-size:.85rem;color:#4a4a4a;margin:.5rem 0 0;">
        Official gazettes, read for you — verified excerpts with sources.
      </p>
    </header>
    <main>
      {corpo}
    </main>
    <footer style="margin-top:2rem;padding-top:1rem;border-top:1px solid #ece7df;font-family:system-ui,sans-serif;font-size:.75rem;color:#6b7280;">
      <p style="margin:0;">Apura · apura.ai · Data: Querido Diário / Open Knowledge Brasil (CC-BY)</p>
    </footer>
  </div>
</body>
</html>"""


def gerar_widget_json(edicao: dict) -> dict:
    """JSON mínimo para consumidores embed."""
    noticias = _filtrar_noticias(edicao, apenas_aprovadas=True)
    return {
        "schema": "apura.widget.v1",
        "edicao": edicao.get("edicao"),
        "gerado_em": edicao.get("meta", {}).get("gerado_em"),
        "items": [
            {
                "id": n.get("id"),
                "titulo": n.get("titulo_en") or n.get("titulo"),
                "resumo": n.get("resumo_en") or n.get("lead"),
                "municipio": n.get("municipio"),
                "uf": n.get("uf"),
                "data": n.get("data"),
                "tipo": n.get("tipo"),
                "pdf_url": n.get("pdf_url"),
                "evidencia": n.get("evidencia"),
                "selo": n.get("selo"),
            }
            for n in noticias
        ],
    }


def _montar_digest_edicao(edicao: dict, noticias: list[dict], *, base_url: str) -> str:
    """Texto de digest da edição para wa.me (apenas aprovadas)."""
    edicao_data = edicao.get("edicao", "")
    headlines = []
    for n in noticias[:5]:
        titulo = n.get("titulo_en") or n.get("titulo", "")
        mun = n.get("municipio", "")
        uf = n.get("uf", "")
        headlines.append(f"{titulo} ({mun}, {uf})")
    edition_url = f"{base_url.rstrip('/')}/"
    linhas = [
        f"APURA — All municipalities, {edicao_data}",
        *headlines,
        f"Read verified excerpts: {edition_url}",
    ]
    return _truncar("\n".join(linhas), WHATSAPP_MAX_CHARS)


def _escrever_whatsapp_cards(
    noticias: list[dict],
    dest_dir: Path,
    *,
    base_url: str,
) -> list[Path]:
    dest_dir.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    for n in noticias:
        texto = gerar_whatsapp_card(n, base_url=base_url)
        path = dest_dir / f"{n['id']}.txt"
        path.write_text(texto + "\n", encoding="utf-8")
        paths.append(path)
    return paths


def distribuir(
    edicao_path: Path | None = None,
    dest_root: Path | None = None,
    *,
    base_url: str = SITE_BASE_URL,
) -> dict[str, Path]:
    """Gera artefatos em dist/ (aprovados) e dist/draft/ (pendentes)."""
    src = edicao_path or REPO_ROOT / "site" / "edicao.json"
    root = dest_root or REPO_ROOT / "dist"
    edicao = json.loads(src.read_text(encoding="utf-8"))

    aprovadas = [n for n in edicao.get("noticias", []) if _aprovada(n)]
    rascunho = [n for n in edicao.get("noticias", []) if not _aprovada(n)]

    # WhatsApp por notícia
    _escrever_whatsapp_cards(aprovadas, root / "whatsapp", base_url=base_url)
    if rascunho:
        _escrever_whatsapp_cards(rascunho, root / "draft" / "whatsapp", base_url=base_url)

    # E-mail digest (apenas aprovadas)
    email_dir = root / "email"
    email_dir.mkdir(parents=True, exist_ok=True)
    digest_html = gerar_email_digest(edicao)
    digest_path = email_dir / "digest.html"
    digest_path.write_text(digest_html, encoding="utf-8")
    preview_path = email_dir / "preview.html"
    preview_path.write_text(digest_html, encoding="utf-8")

    if rascunho:
        draft_email = root / "draft" / "email"
        draft_email.mkdir(parents=True, exist_ok=True)
        draft_edicao = {**edicao, "noticias": rascunho}
        for n in rascunho:
            n.setdefault("human_approved", False)
        (draft_email / "digest.html").write_text(gerar_email_digest(draft_edicao), encoding="utf-8")

    # Widget JSON
    widget_dir = root / "widget"
    widget_dir.mkdir(parents=True, exist_ok=True)
    feed_path = widget_dir / "feed.json"
    feed_path.write_text(
        json.dumps(gerar_widget_json(edicao), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    if rascunho:
        draft_widget = root / "draft" / "widget"
        draft_widget.mkdir(parents=True, exist_ok=True)
        draft_edicao = {**edicao, "noticias": rascunho}
        (draft_widget / "feed.json").write_text(
            json.dumps(gerar_widget_json(draft_edicao), ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    # Cópia para embed local — só no fluxo padrão (make distribute), não em testes com dest customizado
    if dest_root is None:
        site_widget = REPO_ROOT / "site" / "widget"
        site_widget.mkdir(parents=True, exist_ok=True)
        (site_widget / "feed.json").write_text(feed_path.read_text(encoding="utf-8"), encoding="utf-8")

    # Edition digest wa.me (approved headlines only)
    digest_texto = _montar_digest_edicao(edicao, aprovadas, base_url=base_url)
    digest_wa_path = root / "whatsapp" / "edition-digest.txt"
    digest_wa_path.write_text(digest_texto + "\n", encoding="utf-8")

    return {
        "digest": digest_path,
        "preview": preview_path,
        "widget": feed_path,
        "whatsapp_digest": digest_wa_path,
    }
