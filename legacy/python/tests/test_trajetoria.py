"""Testes de trajetória estruturada."""

import json
from pathlib import Path

from apura.trajetoria import Trajetoria, exportar_trajetorias


def test_trajetoria_registra_eventos(tmp_path):
    traj = Trajetoria(case_id="teste_2024-01-01")
    traj.registrar("leitor", {"n": 1}, tool="segmentar", output=3)
    traj.registrar("classificador", {"bloco": 0}, tool="classificar", output={"relevante": True})
    path = traj.exportar(destino=tmp_path)
    payload = json.loads(path.read_text(encoding="utf-8"))
    assert payload["case_id"] == "teste_2024-01-01"
    assert len(payload["eventos"]) == 2
    assert payload["eventos"][0]["agente"] == "leitor"


def test_exportar_trajetorias_casos_exemplo(tmp_path, monkeypatch):
    monkeypatch.setattr("apura.trajetoria.TRAJETORIAS_DIR", tmp_path)
    paths = exportar_trajetorias(["2700706_2024-02-29"], limpar=False)
    assert len(paths) == 2  # pipeline + editor
    payload = json.loads(paths[0].read_text(encoding="utf-8"))
    assert "eventos" in payload
    assert any(e["agente"] == "pipeline" for e in payload["eventos"])
    editor_payload = json.loads(paths[1].read_text(encoding="utf-8"))
    assert any(e["agente"] == "editor" for e in editor_payload["eventos"])
