#!/usr/bin/env python3
"""Harness de avaliação — compara saída vs gabarito."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]
GABARITO_DIR = ROOT / "data" / "gabarito"
CASES_DIR = ROOT / "data" / "cases"


def listar_gabaritos() -> list[Path]:
    return sorted(GABARITO_DIR.glob("*.json"))


def chave_ato(ato: dict, indice: int) -> str:
    """Identificador estável para matching F1."""
    if ato_id := ato.get("id"):
        return str(ato_id)
    evidencia = ato.get("evidencia_trecho") or ato.get("evidencia") or ""
    if evidencia:
        return evidencia[:80].strip()
    return f"ato-{indice:03d}"


def atos_esperados(gabarito: dict) -> set[str]:
    atos = gabarito.get("atos", [])
    chaves: set[str] = set()
    for i, ato in enumerate(atos):
        if ato.get("relevante") is False:
            continue
        if not ato.get("tipo") and not ato.get("evidencia_trecho") and not ato.get("evidencia"):
            continue
        chaves.add(chave_ato(ato, i))
    return chaves


def calcular_f1(esperados: set[str], obtidos: set[str]) -> float:
    if not esperados and not obtidos:
        return 0.0
    tp = len(esperados & obtidos)
    precision = tp / len(obtidos) if obtidos else 0.0
    recall = tp / len(esperados) if esperados else 0.0
    if precision + recall == 0:
        return 0.0
    return 2 * precision * recall / (precision + recall)


def contar_casos() -> int:
    return len(list(CASES_DIR.glob("*.txt")))


def rodar_eval() -> dict:
    gabaritos = listar_gabaritos()
    casos = contar_casos()

    if not gabaritos:
        return {
            "status": "placeholder",
            "casos_baixados": casos,
            "gabaritos": 0,
            "f1": None,
            "mensagem": "Gabarito manual pendente — ver docs/09 - Gabarito e Rotulagem.md",
        }

    f1_por_caso: list[float] = []
    rotulagem_pendente = False
    obtidos: set[str] = set()  # pipeline ainda não integrado

    for gpath in gabaritos:
        gabarito = json.loads(gpath.read_text(encoding="utf-8"))
        atos = gabarito.get("atos", [])
        if not atos:
            rotulagem_pendente = True
        esperados = atos_esperados(gabarito)
        f1_por_caso.append(calcular_f1(esperados, obtidos))

    f1_medio = sum(f1_por_caso) / len(f1_por_caso) if f1_por_caso else 0.0
    status = "ok"
    mensagem = None
    if rotulagem_pendente:
        status = "aguardando_rotulagem"
        mensagem = (
            "Gabaritos existem mas atos[] vazios — F1=0 baseline até rotulagem manual"
        )

    return {
        "status": status,
        "casos_baixados": casos,
        "gabaritos": len(gabaritos),
        "f1": f1_medio,
        "mensagem": mensagem,
    }


def main() -> int:
    console = Console()
    resultado = rodar_eval()

    table = Table(title="Apura — Eval Harness")
    table.add_column("Métrica")
    table.add_column("Valor")
    table.add_row("Status", resultado["status"])
    table.add_row("Casos baixados", str(resultado["casos_baixados"]))
    table.add_row("Gabaritos", str(resultado["gabaritos"]))
    table.add_row("F1", "—" if resultado["f1"] is None else f"{resultado['f1']:.3f}")
    if resultado.get("mensagem"):
        table.add_row("Nota", resultado["mensagem"])

    console.print(table)
    return 0


if __name__ == "__main__":
    sys.exit(main())
