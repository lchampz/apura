"""Verificador adversarial — evidência literal obrigatória (stub)."""

from __future__ import annotations


def verificar(ato: dict, texto_fonte: str) -> dict:
    """Exige que campos extraídos tenham trecho literal no texto fonte."""
    evidencia = ato.get("evidencia", "")
    confianca = ato.get("confianca", 0.5)

    if evidencia and evidencia in texto_fonte:
        confianca = min(1.0, confianca + 0.3)
    elif ato.get("relevante"):
        confianca = max(0.1, confianca - 0.4)

    return {**ato, "confianca": round(confianca, 2), "verificado": evidencia in texto_fonte if evidencia else False}
