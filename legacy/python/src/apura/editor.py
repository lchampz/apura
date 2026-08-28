"""Gera edicao.json para o site estático a partir do pipeline."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SOLUTION_DIR = REPO_ROOT / "data" / "solution"
CASES_DIR = REPO_ROOT / "data" / "cases"

MUNICIPIOS = [
    {"id": "2700706", "nome": "Batalha", "uf": "AL"},
    {"id": "2700904", "nome": "Belo Monte", "uf": "AL"},
    {"id": "2701209", "nome": "Cacimbinhas", "uf": "AL"},
    {"id": "2100105", "nome": "Afonso Cunha", "uf": "MA"},
    {"id": "2100303", "nome": "Aldeias Altas", "uf": "MA"},
]

TIPO_TITULO = {
    "dispensa_licitacao": "Contratação direta publicada no diário",
    "contratacao_emergencial": "Contratação emergencial no diário oficial",
    "nomeacao": "Portaria de pessoal publicada",
    "subsidio": "Subsídio ou verba publicada",
    "decreto_emergencia": "Decreto de emergência publicado",
    "outros_relevantes": "Ato relevante no diário oficial",
}

TIPO_TITULO_EN = {
    "dispensa_licitacao": "Direct procurement published in the gazette",
    "contratacao_emergencial": "Emergency contract in the official gazette",
    "nomeacao": "Personnel appointment published",
    "subsidio": "Subsidy or grant published",
    "decreto_emergencia": "Emergency decree published",
    "outros_relevantes": "Relevant act in the official gazette",
}


def _resumo_en(ato: dict, lead: str, tipo: str) -> str:
    """Stub EN summary — template mapping without LLM."""
    parts = []
    if ato.get("contratado_cnpj"):
        parts.append(f"CNPJ {ato['contratado_cnpj']}")
    if ato.get("fundamento"):
        parts.append(ato["fundamento"][:120])
    if parts:
        return " — ".join(parts)
    tipo_stub = {
        "dispensa_licitacao": "Direct procurement notice with verified excerpt from the gazette.",
        "contratacao_emergencial": "Emergency hiring published in the municipal gazette.",
        "nomeacao": "Personnel act published in the official gazette.",
        "subsidio": "Subsidy or grant published in the official gazette.",
        "decreto_emergencia": "Emergency decree published in the official gazette.",
        "outros_relevantes": "Relevant administrative act from the official gazette.",
    }
    return tipo_stub.get(tipo, lead[:160] if lead else "Verified excerpt from the official gazette.")


def _confianca_label(valor: float | None) -> str:
    if valor is None:
        return "media"
    if valor >= 0.85:
        return "alta"
    if valor >= 0.6:
        return "media"
    return "baixa"


def _carregar_meta(case_id: str) -> dict:
    meta_path = CASES_DIR / f"{case_id}.meta.json"
    if meta_path.exists():
        return json.loads(meta_path.read_text(encoding="utf-8"))
    territory_id, date = case_id.rsplit("_", 1)
    return {"territory_id": territory_id, "date": date, "pdf_url": "#", "edition": ""}


def _ato_para_noticia(ato: dict, case_id: str, idx: int) -> dict:
    meta = _carregar_meta(case_id)
    territory_id = meta.get("territory_id", case_id.rsplit("_", 1)[0])
    municipio = next((m for m in MUNICIPIOS if m["id"] == territory_id), None)
    nome = municipio["nome"] if municipio else meta.get("territory_name", territory_id)
    uf = municipio["uf"] if municipio else meta.get("state_code", "??")
    data = meta.get("date", case_id.rsplit("_", 1)[1])
    tipo = ato.get("tipo", "outros_relevantes")
    evidencia = ato.get("evidencia_trecho") or ""

    lead_parts = []
    if ato.get("contratado_cnpj"):
        lead_parts.append(f"CNPJ {ato['contratado_cnpj']}")
    if ato.get("fundamento"):
        lead_parts.append(ato["fundamento"][:120])

    confianca_num = ato.get("confianca")
    if isinstance(confianca_num, str):
        confianca_label = confianca_num
    else:
        confianca_label = _confianca_label(confianca_num)

    em_apuracao = bool(ato.get("em_apuracao"))
    if not em_apuracao and confianca_num is not None and isinstance(confianca_num, (int, float)):
        em_apuracao = confianca_num < 0.6

    similaridade_score = ato.get("similaridade_score")

    lead = " — ".join(lead_parts) if lead_parts else evidencia[:160]
    titulo = TIPO_TITULO.get(tipo, "Ato no diário oficial")
    human_approved = not em_apuracao

    return {
        "id": f"{case_id}-{idx:02d}",
        "municipio_id": territory_id,
        "municipio": nome,
        "uf": uf,
        "data": data,
        "titulo": titulo,
        "titulo_en": TIPO_TITULO_EN.get(tipo, "Act in the official gazette"),
        "lead": lead,
        "resumo_en": _resumo_en(ato, lead, tipo),
        "tipo": tipo,
        "confianca": confianca_label,
        "evidencia": evidencia[:300],
        "pdf_url": meta.get("pdf_url", "#"),
        "edicao": str(meta.get("edition", "")),
        "em_apuracao": em_apuracao,
        "similaridade_score": similaridade_score,
        "selo": "em_apuracao" if em_apuracao else "verificado",
        "human_approved": human_approved,
    }


def gerar_edicao(destino: Path | None = None) -> Path:
    dest = destino or REPO_ROOT / "site" / "edicao.json"
    noticias: list[dict] = []

    for json_path in sorted(SOLUTION_DIR.glob("*.json")):
        payload = json.loads(json_path.read_text(encoding="utf-8"))
        case_id = payload.get("case_id", json_path.stem)
        for i, ato in enumerate(payload.get("atos", []), start=1):
            noticias.append(_ato_para_noticia(ato, case_id, i))

    noticias.sort(key=lambda n: (n["data"], n["municipio_id"]), reverse=True)
    edicao_data = noticias[0]["data"] if noticias else datetime.now(timezone.utc).strftime("%Y-%m-%d")

    edicao = {
        "edicao": edicao_data,
        "municipios": MUNICIPIOS,
        "noticias": noticias,
        "meta": {
            "gerado_em": datetime.now(timezone.utc).isoformat(),
            "versao_pipeline": "0.3.0-pipeline_hibrido_v1",
            "fonte": "data/solution/",
        },
    }
    dest.write_text(json.dumps(edicao, ensure_ascii=False, indent=2), encoding="utf-8")
    return dest
