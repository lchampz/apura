"""Segmenta diário em atos candidatos (stub — LLM no D1 noite/D2)."""

from __future__ import annotations

from pathlib import Path


def segmentar(texto: str) -> list[dict]:
    """Divide texto do diário em blocos candidatos."""
    if not texto.strip():
        return []
    blocos = [b.strip() for b in texto.split("\n\n") if b.strip()]
    return [{"indice": i, "texto": bloco} for i, bloco in enumerate(blocos)]


def ler_arquivo(caso: Path) -> str:
    txt = caso.with_suffix(".txt")
    if txt.exists():
        return txt.read_text(encoding="utf-8", errors="replace")
    return ""
