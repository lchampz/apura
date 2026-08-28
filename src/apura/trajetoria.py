"""Log estruturado de trajetórias de agentes — entregável hackathon."""

from __future__ import annotations

import json
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
TRAJETORIAS_DIR = REPO_ROOT / "data" / "trajetorias"


@dataclass
class EventoTrajetoria:
    agente: str
    input: Any
    tool: str | None = None
    output: Any = None
    retry: int = 0
    ts: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@dataclass
class Trajetoria:
    case_id: str
    eventos: list[EventoTrajetoria] = field(default_factory=list)
    run_id: str = field(default_factory=lambda: uuid.uuid4().hex[:12])

    def registrar(
        self,
        agente: str,
        input: Any,
        *,
        tool: str | None = None,
        output: Any = None,
        retry: int = 0,
    ) -> None:
        self.eventos.append(
            EventoTrajetoria(
                agente=agente,
                input=_truncar(input),
                tool=tool,
                output=_truncar(output),
                retry=retry,
            )
        )

    def exportar(self, destino: Path | None = None) -> Path:
        out_dir = destino or TRAJETORIAS_DIR
        out_dir.mkdir(parents=True, exist_ok=True)
        path = out_dir / f"{self.case_id}_{self.run_id}.json"
        payload = {
            "case_id": self.case_id,
            "run_id": self.run_id,
            "gerado_em": datetime.now(timezone.utc).isoformat(),
            "eventos": [asdict(e) for e in self.eventos],
        }
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        return path


def _truncar(val: Any, max_len: int = 2000) -> Any:
    if isinstance(val, str) and len(val) > max_len:
        return val[:max_len] + "…"
    if isinstance(val, dict):
        return {k: _truncar(v, max_len // 2) for k, v in val.items()}
    if isinstance(val, list) and len(val) > 20:
        return [_truncar(v, max_len // 2) for v in val[:20]] + [f"…+{len(val) - 20}"]
    return val


def exportar_trajetorias(casos: list[str] | None = None) -> list[Path]:
    """Roda pipeline instrumentado em casos exemplo e exporta JSON legível."""
    from apura.pipeline import processar_caso_com_trajetoria

    CASES_DIR = REPO_ROOT / "data" / "cases"
    if casos is None:
        # 2–3 casos exemplo (AL holdout-friendly: mix de municípios)
        candidatos = [
            "2700706_2024-02-29",
            "2700904_2024-02-28",
            "2100105_2023-07-10",
        ]
        casos = [c for c in candidatos if (CASES_DIR / f"{c}.txt").exists()]
        if not casos:
            casos = [p.stem for p in sorted(CASES_DIR.glob("*.txt"))[:3]]

    saidas: list[Path] = []
    for case_id in casos:
        traj, _ = processar_caso_com_trajetoria(case_id)
        saidas.append(traj.exportar())
    return saidas


def main() -> int:
    paths = exportar_trajetorias()
    print(f"Trajetórias: {len(paths)} arquivo(s) → {TRAJETORIAS_DIR}")
    for p in paths:
        print(f"  {p.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
