"""Ranking editorial por relevância fiscal — cap em diários densos."""

from __future__ import annotations

import math
import re

from apura.classificador import eh_decreto_orcamentario

LIMIAR_DENSO_CHARS = 8000
MAX_ATOS_DIARIO_DENSO = 3

RE_EXTRATO_CONTRATO = re.compile(r"(?i)extrato do contrato")
RE_EXTRATO_ADITIVO_PUBLICACAO = re.compile(r"(?i)extrato de publicação do .+ aditivo")
RE_TERMO_ADITIVO = re.compile(r"(?i)(extrato do )?termo aditivo")


def _texto_ato(ato: dict) -> str:
    return (ato.get("evidencia_trecho") or ato.get("texto") or "").upper()


def score_relevancia_fiscal(ato: dict) -> float:
    """Maior = mais provável destaque editorial (contrato/aditivo com valor)."""
    texto = _texto_ato(ato)
    valor = ato.get("valor") or 0.0
    score = 0.0

    if valor > 0:
        score += min(60.0, math.log10(max(valor, 1.0)) * 12.0)

    if RE_EXTRATO_CONTRATO.search(texto):
        score += 35.0
    elif RE_EXTRATO_ADITIVO_PUBLICACAO.search(texto):
        score += 30.0
    elif RE_TERMO_ADITIVO.search(texto):
        score += 8.0

    if ato.get("contratado_cnpj"):
        score += 12.0

    if ato.get("tipo") == "outros_relevantes" and eh_decreto_orcamentario(texto):
        score += 18.0

    if ato.get("tipo") == "outros_relevantes" and valor > 50_000:
        score += 15.0

    if ato.get("tipo") == "nomeacao":
        score -= 100.0

    if not valor and ato.get("tipo") == "dispensa_licitacao":
        score -= 25.0

    return score


def limitar_atos_diario(atos: list[dict], *, chars_diario: int) -> list[dict]:
    """Em capital denso, mantém só os atos com maior score fiscal."""
    if chars_diario < LIMIAR_DENSO_CHARS or len(atos) <= MAX_ATOS_DIARIO_DENSO:
        return atos
    ordenados = sorted(atos, key=score_relevancia_fiscal, reverse=True)
    return ordenados[:MAX_ATOS_DIARIO_DENSO]
