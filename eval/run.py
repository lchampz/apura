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


def calcular_f1(esperados: set[str], obtidos: set[str]) -> float:
    if not esperados and not obtidos:
        return 1.0
    tp = len(esperados & obtidos)
    precision = tp / len(obtidos) if obtidos else 0.0
    recall = tp / len(esperados) if esperados else 0.0
    if precision + recall == 0:
        return 0.0
    return 2 * precision * recall / (precision + recall)


def rodar_eval() -> dict:
    gabaritos = listar_gabaritos()
    casos = len(list(CASES_DIR.glob("*.pdf")))

    if not gabaritos:
        return {
            "status": "placeholder",
            "casos_baixados": casos,
            "gabaritos": 0,
            "f1": None,
            "mensagem": "Gabarito manual pendente — ver docs/09 - Gabarito e Rotulagem.md",
        }

    # Implementação completa quando gabarito existir
    f1_total = []
    for gpath in gabaritos:
        gabarito = json.loads(gpath.read_text(encoding="utf-8"))
        esperados = {a["id"] for a in gabarito.get("atos", []) if a.get("relevante")}
        obtidos: set[str] = set()  # pipeline ainda não integrado
        f1_total.append(calcular_f1(esperados, obtidos))

    return {
        "status": "ok",
        "casos_baixados": casos,
        "gabaritos": len(gabaritos),
        "f1": sum(f1_total) / len(f1_total) if f1_total else 0.0,
    }


def main() -> int:
    console = Console()
    resultado = rodar_eval()

    table = Table(title="Apura — Eval Harness")
    table.add_column("Métrica")
    table.add_column("Valor")
    table.add_row("Status", resultado["status"])
    table.add_row("Casos baixados (PDF)", str(resultado["casos_baixados"]))
    table.add_row("Gabaritos", str(resultado["gabaritos"]))
    table.add_row("F1", "—" if resultado["f1"] is None else f"{resultado['f1']:.3f}")
    if "mensagem" in resultado:
        table.add_row("Nota", resultado["mensagem"])

    console.print(table)
    return 0


if __name__ == "__main__":
    sys.exit(main())
