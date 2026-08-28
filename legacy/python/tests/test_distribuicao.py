"""Testes da camada de distribuição."""

import json
import re
from pathlib import Path
from urllib.parse import unquote, urlparse

from apura.distribuicao import (
    REPO_ROOT,
    WHATSAPP_MAX_CHARS,
    distribuir,
    gerar_email_digest,
    gerar_whatsapp_card,
    gerar_whatsapp_url,
    gerar_widget_json,
)

NOTICIA_APROVADA = {
    "id": "2701209_2024-03-13-01",
    "municipio": "Cacimbinhas",
    "uf": "AL",
    "data": "2024-03-13",
    "titulo": "Contratação direta publicada no diário",
    "titulo_en": "Direct procurement published in the gazette",
    "lead": "CNPJ 36.720.866/0001-14",
    "resumo_en": "CNPJ 36.720.866/0001-14",
    "tipo": "dispensa_licitacao",
    "evidencia": "ATO DE AUTORIZAÇÃO DE DISPENSA DE LICITAÇÃO",
    "pdf_url": "https://data.queridodiario.ok.org.br/example.pdf",
    "human_approved": True,
    "selo": "verificado",
}

NOTICIA_RASCUNHO = {
    **NOTICIA_APROVADA,
    "id": "2701209_2024-03-13-02",
    "evidencia": "RASCUNHO PENDENTE DE REVISÃO HUMANA",
    "human_approved": False,
    "selo": "em_apuracao",
}

EDICAO = {
    "edicao": "2024-03-13",
    "municipios": [{"id": "2701209", "nome": "Cacimbinhas", "uf": "AL"}],
    "noticias": [NOTICIA_APROVADA, NOTICIA_RASCUNHO],
    "meta": {"gerado_em": "2026-01-01T00:00:00+00:00", "versao_pipeline": "test"},
}


def test_whatsapp_texto_respeita_limite():
    longa = {**NOTICIA_APROVADA, "evidencia": "x" * 5000}
    texto = gerar_whatsapp_card(longa)
    assert len(texto) <= WHATSAPP_MAX_CHARS


def test_whatsapp_url_valida():
    texto = gerar_whatsapp_card(NOTICIA_APROVADA)
    url = gerar_whatsapp_url(texto)
    parsed = urlparse(url)
    assert parsed.scheme == "https"
    assert parsed.netloc == "wa.me"
    assert parsed.path == "/"
    assert "text=" in url
    decoded = unquote(parsed.query.removeprefix("text="))
    assert "APURA" in decoded
    assert len(decoded) <= WHATSAPP_MAX_CHARS


def test_email_html_tem_fontes():
    html_out = gerar_email_digest(EDICAO)
    assert "Original PDF" in html_out
    assert NOTICIA_APROVADA["evidencia"] in html_out
    assert NOTICIA_APROVADA["pdf_url"] in html_out
    assert NOTICIA_RASCUNHO["evidencia"] not in html_out


def test_widget_json_schema():
    widget = gerar_widget_json(EDICAO)
    assert widget["schema"] == "apura.widget.v1"
    assert widget["edicao"] == "2024-03-13"
    assert len(widget["items"]) == 1
    item = widget["items"][0]
    assert item["id"] == NOTICIA_APROVADA["id"]
    assert item["titulo"] == NOTICIA_APROVADA["titulo_en"]
    assert item["pdf_url"] == NOTICIA_APROVADA["pdf_url"]
    assert "evidencia" in item


def test_distribuir_separa_aprovados_e_draft(tmp_path):
    edicao_path = tmp_path / "edicao.json"
    edicao_path.write_text(json.dumps(EDICAO), encoding="utf-8")
    dest = tmp_path / "dist"

    result = distribuir(edicao_path, dest)

    assert (dest / "whatsapp" / f"{NOTICIA_APROVADA['id']}.txt").exists()
    assert not (dest / "whatsapp" / f"{NOTICIA_RASCUNHO['id']}.txt").exists()
    assert (dest / "draft" / "whatsapp" / f"{NOTICIA_RASCUNHO['id']}.txt").exists()
    assert result["digest"].exists()
    assert result["preview"].exists()
    assert result["widget"].exists()
    assert result["whatsapp_digest"].exists()
    digest_txt = result["whatsapp_digest"].read_text(encoding="utf-8")
    assert NOTICIA_APROVADA["titulo_en"] in digest_txt
    assert NOTICIA_RASCUNHO["evidencia"] not in digest_txt

    feed = json.loads(result["widget"].read_text(encoding="utf-8"))
    assert len(feed["items"]) == 1


def test_whatsapp_card_inclui_link_artigo():
    texto = gerar_whatsapp_card(NOTICIA_APROVADA)
    assert f"#noticia-{NOTICIA_APROVADA['id']}" in texto


def test_distribuir_dest_customizado_nao_sobrescreve_site_widget(tmp_path):
    site_feed = REPO_ROOT / "site" / "widget" / "feed.json"
    site_feed.parent.mkdir(parents=True, exist_ok=True)
    original = site_feed.read_text(encoding="utf-8") if site_feed.exists() else None
    marcador = '{"schema":"apura.widget.v1","items":[{"id":"marker"}]}'
    site_feed.write_text(marcador, encoding="utf-8")

    try:
        edicao_path = tmp_path / "edicao.json"
        edicao_path.write_text(json.dumps(EDICAO), encoding="utf-8")
        distribuir(edicao_path, tmp_path / "dist")
        assert site_feed.read_text(encoding="utf-8") == marcador
    finally:
        if original is None:
            site_feed.unlink(missing_ok=True)
        else:
            site_feed.write_text(original, encoding="utf-8")
