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


# Representative cases — one highlight per agent role (see data/trajetorias/README.md).
CANONICAL_CASES = [
    "2700706_2024-02-29",  # Batalha AL: leitor → classificador → verificador
    "2211001_2021-05-05",  # Teresina PI: memória suprime FP de designação fiscal
    "2700904_2024-02-28",  # Belo Monte AL: mix de tipos + escalonamento
    "2100105_2023-07-10",  # Afonso Cunha MA: edição menor, classificador por regras
]
CANONICAL_RUN_ID = "canonical"


def _limpar_exports_anteriores() -> None:
    for path in TRAJETORIAS_DIR.glob("*.json"):
        path.unlink()


def exportar_trajetoria_editor(destino: Path | None = None) -> Path:
    """Exporta trajetória do editor (solution → edicao.json)."""
    from apura.editor import gerar_edicao

    out_dir = destino or TRAJETORIAS_DIR
    solution_dir = REPO_ROOT / "data" / "solution"
    traj = Trajetoria(case_id="editor_boletim", run_id=CANONICAL_RUN_ID)
    n_casos = len(list(solution_dir.glob("*.json")))
    traj.registrar(
        "editor",
        {"fonte": "data/solution/", "n_casos": n_casos},
        tool="gerar_edicao",
    )
    dest = gerar_edicao(REPO_ROOT / "site" / "edicao.json")
    payload = json.loads(dest.read_text(encoding="utf-8"))
    traj.registrar(
        "editor",
        {"destino": str(dest.relative_to(REPO_ROOT))},
        tool="gerar_edicao",
        output={
            "n_noticias": len(payload.get("noticias", [])),
            "versao_pipeline": payload.get("meta", {}).get("versao_pipeline"),
        },
    )
    return traj.exportar(destino=out_dir)


def exportar_trajetorias(casos: list[str] | None = None, *, limpar: bool = True) -> list[Path]:
    """Roda pipeline instrumentado em casos canônicos e exporta JSON legível."""
    from apura.pipeline import processar_texto

    CASES_DIR = REPO_ROOT / "data" / "cases"
    if casos is None:
        casos = [c for c in CANONICAL_CASES if (CASES_DIR / f"{c}.txt").exists()]
        if not casos:
            casos = [p.stem for p in sorted(CASES_DIR.glob("*.txt"))[:3]]

    if limpar:
        _limpar_exports_anteriores()

    saidas: list[Path] = []
    for case_id in casos:
        traj = Trajetoria(case_id=case_id, run_id=CANONICAL_RUN_ID)
        txt_path = CASES_DIR / f"{case_id}.txt"
        texto = txt_path.read_text(encoding="utf-8")
        resultado = processar_texto(texto, case_id=case_id, trajetoria=traj)
        traj.registrar(
            "pipeline",
            {"case_id": case_id},
            tool="processar_texto",
            output={"n_atos": len(resultado["atos"])},
        )
        saidas.append(traj.exportar())
    saidas.append(exportar_trajetoria_editor())
    return saidas


def main() -> int:
    paths = exportar_trajetorias()
    print(f"Trajetórias: {len(paths)} arquivo(s) → {TRAJETORIAS_DIR}")
    for p in paths:
        print(f"  {p.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
