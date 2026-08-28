"""Gera edicao.json para o site estático."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def gerar_edicao(destino: Path | None = None) -> Path:
    dest = destino or REPO_ROOT / "site" / "edicao.json"
    edicao = {
        "edicao": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "municipios": [
            {"id": "2700706", "nome": "Batalha", "uf": "AL"},
            {"id": "2700904", "nome": "Belo Monte", "uf": "AL"},
            {"id": "2701209", "nome": "Cacimbinhas", "uf": "AL"},
            {"id": "2100105", "nome": "Afonso Cunha", "uf": "MA"},
            {"id": "2100303", "nome": "Aldeias Altas", "uf": "MA"},
        ],
        "noticias": [],
        "meta": {
            "gerado_em": datetime.now(timezone.utc).isoformat(),
            "versao_pipeline": "0.1.0-stub",
        },
    }
    dest.write_text(json.dumps(edicao, ensure_ascii=False, indent=2), encoding="utf-8")
    return dest
