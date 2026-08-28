"""Verificador adversarial — evidência literal + similaridade semântica (camada 3)."""

from __future__ import annotations

import re

from apura.similaridade import (
    LIMIAR_SIMILARIDADE,
    abaixo_limiar,
    montar_claim,
    similaridade,
    tokens_overlap,
)


def _normalizar(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip().lower())


def _apenas_digitos(s: str) -> str:
    return re.sub(r"\D", "", s)


def _evidencia_no_texto(evidencia: str, texto_fonte: str) -> bool:
    if not evidencia or not texto_fonte:
        return False
    if evidencia in texto_fonte:
        return True
    ev_norm = _normalizar(evidencia)
    txt_norm = _normalizar(texto_fonte)
    if ev_norm in txt_norm:
        return True
    if len(ev_norm) >= 40 and ev_norm[:60] in txt_norm:
        return True
    return False


def verificar(ato: dict, texto_fonte: str) -> dict:
    """Exige evidência literal; similaridade baixa → em apuração."""
    evidencia = ato.get("evidencia_trecho") or ato.get("evidencia") or ""
    confianca = ato.get("confianca", 0.5)
    verificado = _evidencia_no_texto(evidencia, texto_fonte)

    claim = montar_claim(ato)
    sim_score = similaridade(claim, evidencia) if claim and evidencia else 0.0
    em_apuracao = False
    overlap = tokens_overlap(claim, evidencia)

    if verificado:
        confianca = min(1.0, confianca + 0.15)
        if abaixo_limiar(sim_score) and not overlap:
            em_apuracao = True
            confianca = max(0.1, confianca - 0.25)
    elif ato.get("relevante"):
        confianca = max(0.1, confianca - 0.5)
        if sim_score >= LIMIAR_SIMILARIDADE:
            em_apuracao = True

    cnpj = ato.get("contratado_cnpj")
    exige_cnpj = ato.get("tipo") == "dispensa_licitacao"
    if exige_cnpj and cnpj and _apenas_digitos(cnpj) not in _apenas_digitos(texto_fonte):
        confianca = max(0.1, confianca - 0.2)
        verificado = False
        em_apuracao = True

    if confianca < 0.6:
        em_apuracao = True

    return {
        **ato,
        "confianca": round(confianca, 2),
        "verificado": verificado,
        "similaridade_score": sim_score,
        "em_apuracao": em_apuracao,
    }
