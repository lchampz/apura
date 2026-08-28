"""Verificador adversarial — evidência literal obrigatória."""

from __future__ import annotations

import re


def _normalizar(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip().lower())


def _apenas_digitos(s: str) -> str:
    return re.sub(r"\D", "", s)


def _evidencia_no_texto(evidencia: str, texto_fonte: str) -> bool:
    if not evidencia or not texto_fonte:
        return False
    if evidencia in texto_fonte:
        return True
    # Tolerância a quebras de linha e espaços extras
    ev_norm = _normalizar(evidencia)
    txt_norm = _normalizar(texto_fonte)
    if ev_norm in txt_norm:
        return True
    # Match parcial mínimo (60 chars) para trechos truncados
    if len(ev_norm) >= 40 and ev_norm[:60] in txt_norm:
        return True
    return False


def verificar(ato: dict, texto_fonte: str) -> dict:
    """Exige que campos extraídos tenham trecho literal no texto fonte."""
    evidencia = ato.get("evidencia_trecho") or ato.get("evidencia") or ""
    confianca = ato.get("confianca", 0.5)
    verificado = _evidencia_no_texto(evidencia, texto_fonte)

    if verificado:
        confianca = min(1.0, confianca + 0.15)
    elif ato.get("relevante"):
        confianca = max(0.1, confianca - 0.5)

    cnpj = ato.get("contratado_cnpj")
    if cnpj and _apenas_digitos(cnpj) not in _apenas_digitos(texto_fonte):
        confianca = max(0.1, confianca - 0.2)
        verificado = False

    return {
        **ato,
        "confianca": round(confianca, 2),
        "verificado": verificado,
    }
