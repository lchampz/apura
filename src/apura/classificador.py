"""Classifica tipo de ato e filtra irrelevantes (ex.: aposentadorias republicadas)."""

from __future__ import annotations

import re
from datetime import date

from apura.validadores import extrair_cnpjs, formatar_cnpj

TIPOS = (
    "dispensa_licitacao",
    "contratacao_emergencial",
    "nomeacao",
    "subsidio",
    "decreto_emergencia",
    "outros_relevantes",
    "expediente",
)

RE_DISPENSA = re.compile(
    r"(?i)(dispensa|inexigibilidade|extrato de aditivo|aditivo contratual|contrato n[º°])"
)
RE_APOSENTADORIA = re.compile(r"(?i)aposentadoria")
RE_EMERGENCIAL = re.compile(r"(?i)(emergencial|calamidade|estado de emerg[eê]ncia)")
RE_NOMEACAO = re.compile(r"(?i)(nomear|exonerar|designar|portaria n\.?\s*\d+/\d{4})")
RE_PORTARIA_ANO = re.compile(r"(?i)portaria\s+n\.?\s*\d+/\s*(\d{4})")
RE_DATA_ASSINATURA = re.compile(r"(?i)em,\s*\d+\s+de\s+\w+\s+de\s+(\d{4})")
RE_FUNDAMENTO = re.compile(
    r"(?i)(Fundamenta[cç][aã]o Legal:[^\n–]+(?:–[^\n–]+)?)"
)
RE_CONVOCATORIA = re.compile(
    r"(?i)(resultado de julgamento de propostas|aviso de contratação direta|"
    r"recebendo propostas financeiras|prazo para envio das propostas|"
    r"aviso de julgamento de documentos)"
)
RE_CONTRATACAO_CONCRETIZADA = re.compile(
    r"(?i)(autorizo o (objeto|referido)|contrato n[º°]\s*\d+/\d{4}|"
    r"extrato de contrato|termo aditivo|firmado em \d{2}/\d{2}/\d{4})"
)


def _parse_data_diario(data_str: str | None) -> date | None:
    if not data_str:
        return None
    try:
        return date.fromisoformat(data_str)
    except ValueError:
        return None


def _ano_portaria(bloco: str) -> int | None:
    m = RE_PORTARIA_ANO.search(bloco)
    return int(m.group(1)) if m else None


def _ano_assinatura(bloco: str) -> int | None:
    m = RE_DATA_ASSINATURA.search(bloco)
    return int(m.group(1)) if m else None


def eh_convocatoria(bloco: str) -> bool:
    """Convocatória ou resultado preliminar — sem contrato firmado no bloco."""
    if not RE_CONVOCATORIA.search(bloco):
        return False
    if RE_CONTRATACAO_CONCRETIZADA.search(bloco):
        return False
    return True


def eh_republicacao(bloco: str, data_diario: date | None) -> bool:
    """Ato original anterior ao diário — republicação rotineira, não notícia nova."""
    if data_diario is None:
        return False
    ano_port = _ano_portaria(bloco)
    if ano_port is not None and ano_port < data_diario.year:
        return True
    ano_ass = _ano_assinatura(bloco)
    if ano_ass is not None and ano_ass < data_diario.year:
        return True
    return False


def _extrair_fundamento(bloco: str) -> str | None:
    m = RE_FUNDAMENTO.search(bloco.replace("\n", " "))
    return m.group(1).strip() if m else None


def _evidencia_trecho(bloco: str) -> str:
    """Trecho literal contíguo a partir da primeira linha-sinal."""
    linhas = [ln.strip() for ln in bloco.splitlines() if ln.strip()]
    start_idx = None
    for i, ln in enumerate(linhas):
        if re.search(
            r"(?i)(termo aditivo|procedimento de contrata|contratado:|cnpj|portaria|dispensa|inexigibilidade|nomear|decreto n)",
            ln,
        ):
            start_idx = i
            break
    if start_idx is None:
        return bloco[:400]

    trecho_linhas: list[str] = []
    for ln in linhas[start_idx:]:
        trecho_linhas.append(ln)
        if len(" ".join(trecho_linhas)) >= 120:
            break
    return " ".join(trecho_linhas)


def _classificar_tipo(bloco: str) -> str:
    if RE_DISPENSA.search(bloco):
        return "dispensa_licitacao"
    if RE_EMERGENCIAL.search(bloco):
        return "contratacao_emergencial"
    if RE_APOSENTADORIA.search(bloco):
        return "nomeacao"
    if RE_NOMEACAO.search(bloco):
        return "nomeacao"
    return "expediente"


def classificar(bloco: dict, *, data_diario: str | None = None) -> dict:
    """Tipifica bloco e marca relevância editorial."""
    texto = bloco.get("texto", "")
    data = _parse_data_diario(data_diario)
    convocatoria = eh_convocatoria(texto)
    tipo = _classificar_tipo(texto)
    republicado = eh_republicacao(texto, data)

    if convocatoria:
        relevante = False
        confianca = 0.9
        tipo = "expediente"
    elif tipo == "nomeacao" and republicado:
        relevante = False
        confianca = 0.95
    elif tipo in ("dispensa_licitacao", "contratacao_emergencial", "decreto_emergencia"):
        relevante = True
        confianca = 0.85
    elif tipo == "nomeacao" and not republicado:
        relevante = True
        confianca = 0.7
    elif tipo == "expediente":
        relevante = False
        confianca = 0.9
    else:
        relevante = False
        confianca = 0.5

    cnpjs = extrair_cnpjs(texto.replace(" ", "")) if relevante and tipo == "dispensa_licitacao" else []
    cnpj = cnpjs[0] if cnpjs else None

    return {
        **bloco,
        "tipo": tipo,
        "relevante": relevante,
        "confianca": confianca,
        "republicado": republicado,
        "contratado_cnpj": cnpj,
        "fundamento": _extrair_fundamento(texto) if relevante else None,
        "valor": None,
        "evidencia_trecho": _evidencia_trecho(texto) if relevante else None,
        "gravidade": "media" if tipo == "dispensa_licitacao" else "baixa",
    }
