"""Segmenta diário em blocos de ato candidatos."""

from __future__ import annotations

import re
from pathlib import Path

MARCADOR_FIM = re.compile(r"^Código Identificador:", re.MULTILINE)
RE_CODIGO = re.compile(r"Código Identificador:\s*([A-F0-9]{8})", re.IGNORECASE)


def normalizar_bloco(texto: str) -> str:
    linhas = [ln.strip() for ln in texto.splitlines() if ln.strip()]
    return "\n".join(linhas)


def _extrair_codigo(bloco: str) -> str | None:
    m = RE_CODIGO.search(bloco)
    return m.group(1).upper() if m else None


def segmentar(texto: str) -> list[dict]:
    """Divide texto do diário em blocos delimitados por Código Identificador."""
    if not texto.strip():
        return []

    partes = MARCADOR_FIM.split(texto)
    blocos: list[dict] = []

    # Fallback: diários sem Código Identificador (ex.: Afonso Cunha MA)
    if len(partes) == 1:
        bloco = normalizar_bloco(partes[0])
        if len(bloco) >= 40:
            blocos.append({"indice": 0, "texto": bloco, "codigo_identificador": None})
        return blocos

    for i, parte in enumerate(partes):
        bloco = normalizar_bloco(parte)
        if len(bloco) < 40:
            continue
        codigo = _extrair_codigo(bloco)
        blocos.append({"indice": i, "texto": bloco, "codigo_identificador": codigo})

    return blocos


def ler_arquivo(caso: Path) -> str:
    txt = caso.with_suffix(".txt")
    if txt.exists():
        return txt.read_text(encoding="utf-8", errors="replace")
    return ""
