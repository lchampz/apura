"""Fila de revisão humana (stub)."""

from __future__ import annotations

LIMIAR_CONFIANCA = 0.6


def deve_escalar(ato: dict) -> bool:
    if ato.get("gravidade") == "alta":
        return True
    return ato.get("confianca", 1.0) < LIMIAR_CONFIANCA


def enfileirar(atos: list[dict]) -> tuple[list[dict], list[dict]]:
    publicaveis, fila = [], []
    for ato in atos:
        (fila if deve_escalar(ato) else publicaveis).append(ato)
    return publicaveis, fila
