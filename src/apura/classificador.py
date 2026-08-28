"""Classifica tipo de ato (stub — LLM no D1 noite/D2)."""

from __future__ import annotations

TIPOS = (
    "dispensa_licitacao",
    "contratacao_emergencial",
    "nomeacao",
    "subsidio",
    "decreto_emergencia",
    "outros_relevantes",
    "expediente",
)


def classificar(bloco: dict) -> dict:
    """Classificação placeholder até integrar LLM."""
    texto = bloco.get("texto", "").lower()
    if any(k in texto for k in ("dispensa", "inexigibilidade", "licitação", "licitacao")):
        tipo = "dispensa_licitacao"
        relevante = True
    elif any(k in texto for k in ("emergencial", "calamidade")):
        tipo = "contratacao_emergencial"
        relevante = True
    elif any(k in texto for k in ("nomear", "exonerar", "designar")):
        tipo = "nomeacao"
        relevante = True
    else:
        tipo = "expediente"
        relevante = False

    return {**bloco, "tipo": tipo, "relevante": relevante, "confianca": 0.5 if relevante else 0.9}
