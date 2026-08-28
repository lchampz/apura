"""Segmenta diário em blocos de ato candidatos."""

from __future__ import annotations

import re
from pathlib import Path

MARCADOR_FIM = re.compile(r"^Código [Ii]dentificador:", re.MULTILINE)
RE_CODIGO = re.compile(r"Código [Ii]dentificador:\s*([A-F0-9]{8})", re.IGNORECASE)
RE_MARCADOR_EXTRATO = re.compile(
    r"(?m)(?=EXTRATO DO CONTRATO|EXTRATO DE PUBLICAÇÃO|EXTRATO DO \w+ ADITIVO|"
    r"EXTRATO DE PUBLICAÇÃO DO)"
)
RE_DOM_PAGINA = re.compile(r"(?m)(?=^\d+\s*DOM\s+-\s+)")

LIMIAR_DENSO_CHARS = 8000
MIN_BLOCO_CHARS = 40


def normalizar_bloco(texto: str) -> str:
    linhas = [ln.strip() for ln in texto.splitlines() if ln.strip()]
    return "\n".join(linhas)


def _extrair_codigo(bloco: str) -> str | None:
    m = RE_CODIGO.search(bloco)
    return m.group(1).upper() if m else None


def _montar_blocos(partes: list[str], *, indice_base: int = 0) -> list[dict]:
    blocos: list[dict] = []
    for i, parte in enumerate(partes):
        bloco = normalizar_bloco(parte)
        if len(bloco) < MIN_BLOCO_CHARS:
            continue
        codigo = _extrair_codigo(bloco)
        blocos.append(
            {"indice": indice_base + i, "texto": bloco, "codigo_identificador": codigo}
        )
    return blocos


def _segmentar_por_marcadores(texto: str, marcador: re.Pattern[str]) -> list[str]:
    partes = marcador.split(texto)
    if len(partes) <= 1:
        return partes
    # lookahead split: primeira parte pode ser prefácio; demais precisam do marcador
    resultado: list[str] = []
    for i, parte in enumerate(partes):
        if not parte.strip():
            continue
        if i == 0:
            resultado.append(parte)
            continue
        m = marcador.search(parte)
        prefixo = m.group(0) if m else ""
        resultado.append(prefixo + parte)
    return resultado


def _subdividir_partes_grandes(partes: list[str], *, limiar: int = 12_000) -> list[str]:
    """Quebra segmentos ainda grandes (prefácio antes do primeiro extrato)."""
    resultado: list[str] = []
    for parte in partes:
        if len(parte) <= limiar:
            resultado.append(parte)
            continue
        sub = _segmentar_por_marcadores(parte, RE_DOM_PAGINA)
        if len(sub) > 1:
            resultado.extend(sub)
        else:
            resultado.append(parte)
    return resultado


def _segmentar_denso(texto: str) -> list[str]:
    """Fallback para diários longos sem Código Identificador (capitais)."""
    partes = _segmentar_por_marcadores(texto, RE_MARCADOR_EXTRATO)
    if len(partes) <= 1:
        partes = [texto]

    partes = _subdividir_partes_grandes(partes)
    return partes if len(partes) > 1 else [texto]


def segmentar(texto: str) -> list[dict]:
    """Divide texto do diário em blocos delimitados por Código Identificador."""
    if not texto.strip():
        return []

    partes = MARCADOR_FIM.split(texto)
    blocos = _montar_blocos(partes)

    if len(blocos) <= 1 and len(texto) >= LIMIAR_DENSO_CHARS:
        partes_densas = _segmentar_denso(texto)
        if len(partes_densas) > 1:
            blocos = _montar_blocos(partes_densas)

    # Fallback final: diários curtos sem Código Identificador (ex.: Afonso Cunha MA)
    if not blocos:
        bloco = normalizar_bloco(texto)
        if len(bloco) >= MIN_BLOCO_CHARS:
            blocos.append({"indice": 0, "texto": bloco, "codigo_identificador": None})

    return blocos


def ler_arquivo(caso: Path) -> str:
    txt = caso.with_suffix(".txt")
    if txt.exists():
        return txt.read_text(encoding="utf-8", errors="replace")
    return ""
