#!/usr/bin/env python3
"""Cruza cidades nível 3 do Querido Diário com população IBGE."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from apura.coletor import listar_cidades_nivel

CANDIDATOS = {
    "2700706": "Batalha AL",
    "2700904": "Belo Monte AL",
    "2701209": "Cacimbinhas AL",
    "2100105": "Afonso Cunha MA",
    "2100303": "Aldeias Altas MA",
    "2211001": "Teresina PI (contraste)",
    "2103000": "Caxias MA (contraste)",
}


def populacao_ibge(territory_id: str) -> int | None:
    import requests

    url = (
        "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/2022"
        f"/variaveis/9324?localidades=N6[{territory_id}]"
    )
    try:
        data = requests.get(url, timeout=15).json()
        return int(data[0]["resultados"][0]["series"][0]["serie"]["2022"])
    except (IndexError, KeyError, ValueError, requests.RequestException):
        return None


def main() -> None:
    from rich.console import Console
    from rich.table import Table

    console = Console()
    nivel3 = {c["territory_id"]: c for c in listar_cidades_nivel("3")}

    table = Table(title="Apura — municípios candidatos (nível 3 + população IBGE 2022)")
    table.add_column("IBGE")
    table.add_column("Nome")
    table.add_column("UF")
    table.add_column("Pop.")
    table.add_column("Disponível desde")
    table.add_column("Papel")

    for tid, label in CANDIDATOS.items():
        city = nivel3.get(tid)
        if not city:
            table.add_row(tid, label, "—", "—", "—", "não encontrado nível 3")
            continue
        pop = populacao_ibge(tid)
        papel = "candidato" if "contraste" not in label else "contraste"
        table.add_row(
            tid,
            city["territory_name"],
            city["state_code"],
            f"{pop:,}".replace(",", ".") if pop else "—",
            city.get("availability_date", "—"),
            papel,
        )

    console.print(table)
    console.print(f"\nTotal cidades nível 3 na API: {len(nivel3)}")


if __name__ == "__main__":
    main()
