"""Memória por município — caderno JSON (stub)."""

from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MEMORIA_DIR = REPO_ROOT / "data" / "memoria"


def _path(territory_id: str) -> Path:
    MEMORIA_DIR.mkdir(parents=True, exist_ok=True)
    return MEMORIA_DIR / f"{territory_id}.json"


def carregar(territory_id: str) -> dict:
    path = _path(territory_id)
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"territory_id": territory_id, "peculiaridades": [], "falsos_positivos": []}


def salvar(territory_id: str, dados: dict) -> None:
    _path(territory_id).write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
