"""Coleta diários oficiais via API Querido Diário."""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import requests

API_BASE = "https://api.queridodiario.ok.org.br"
DEFAULT_TIMEOUT = 30
REPO_ROOT = Path(__file__).resolve().parents[2]
CASES_DIR = REPO_ROOT / "data" / "cases"


@dataclass
class Diario:
    territory_id: str
    territory_name: str
    state_code: str
    date: str
    edition: str
    pdf_url: str
    txt_url: str | None
    is_extra_edition: bool

    def slug(self) -> str:
        return f"{self.territory_id}_{self.date}"


def _get(path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
    url = f"{API_BASE}{path}"
    response = requests.get(url, params=params, timeout=DEFAULT_TIMEOUT)
    response.raise_for_status()
    return response.json()


def listar_cidades() -> list[dict[str, Any]]:
    """Retorna todas as cidades indexadas pelo Querido Diário."""
    payload = _get("/cities")
    return payload.get("cities", [])


def listar_cidades_nivel(nivel: str = "3") -> list[dict[str, Any]]:
    return [c for c in listar_cidades() if str(c.get("level")) == nivel]


def buscar_diarios(
    territory_id: str,
    *,
    size: int = 10,
    start_date: str | None = None,
    end_date: str | None = None,
) -> list[Diario]:
    """Busca gazettes de um município (código IBGE)."""
    params: dict[str, Any] = {"territory_ids": territory_id, "size": size}
    if start_date:
        params["start_date"] = start_date
    if end_date:
        params["end_date"] = end_date

    payload = _get("/gazettes", params)
    diarios: list[Diario] = []
    for item in payload.get("gazettes", []):
        diarios.append(
            Diario(
                territory_id=item["territory_id"],
                territory_name=item.get("territory_name", ""),
                state_code=item.get("state_code", ""),
                date=item["date"],
                edition=str(item.get("edition", "")),
                pdf_url=item["url"],
                txt_url=item.get("txt_url"),
                is_extra_edition=bool(item.get("is_extra_edition", False)),
            )
        )
    return diarios


def baixar_arquivo(url: str, destino: Path) -> Path:
    destino.parent.mkdir(parents=True, exist_ok=True)
    response = requests.get(url, timeout=DEFAULT_TIMEOUT)
    response.raise_for_status()
    destino.write_bytes(response.content)
    return destino


def baixar_diario(diario: Diario, dest_dir: Path | None = None) -> dict[str, Path]:
    """Baixa PDF e texto (se disponível) para data/cases/."""
    base = dest_dir or CASES_DIR
    slug = diario.slug()
    paths: dict[str, Path] = {}

    pdf_path = base / f"{slug}.pdf"
    baixar_arquivo(diario.pdf_url, pdf_path)
    paths["pdf"] = pdf_path

    if diario.txt_url:
        txt_path = base / f"{slug}.txt"
        baixar_arquivo(diario.txt_url, txt_path)
        paths["txt"] = txt_path

    meta_path = base / f"{slug}.meta.json"
    meta_path.write_text(
        json.dumps(asdict(diario), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    paths["meta"] = meta_path
    return paths


def baixar_diarios_teste(
    territory_id: str = "2700706",
    quantidade: int = 3,
) -> list[dict[str, Path]]:
    """Baixa diários de teste (default: Batalha AL)."""
    diarios = buscar_diarios(territory_id, size=quantidade)
    if not diarios:
        raise RuntimeError(f"Nenhum diário encontrado para {territory_id}")
    return [baixar_diario(d) for d in diarios[:quantidade]]


if __name__ == "__main__":
    from rich.console import Console

    console = Console()
    diarios = buscar_diarios("2700706", size=3)
    for d in diarios:
        console.print(f"[bold]{d.territory_name}/{d.state_code}[/] {d.date} ed.{d.edition}")
