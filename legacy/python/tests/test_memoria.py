"""Testes da memória por município."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from apura.memoria import (
    MEMORIA_DIR,
    aplicar_correcoes_tipo,
    carregar,
    eh_falso_positivo,
    filtrar_atos,
    salvar,
)

TERESINA = "2211001"


def test_carregar_teresina_seed():
    mem = carregar(TERESINA)
    assert mem["territory_id"] == TERESINA
    assert len(mem["false_positive_patterns"]) >= 3
    assert any("designação" in h.lower() or "designacao" in h.lower() for h in mem["layout_hints"])


def test_carregar_municipio_sem_arquivo():
    mem = carregar("9999999")
    assert mem["false_positive_patterns"] == []
    assert mem["layout_hints"] == []


def test_salvar_e_recarregar(tmp_path, monkeypatch):
    monkeypatch.setattr("apura.memoria.MEMORIA_DIR", tmp_path)
    dados = {
        "false_positive_patterns": ["(?i)teste fp"],
        "layout_hints": ["hint layout"],
        "corrected_types": [{"when_pattern": "(?i)x", "tipo": "expediente"}],
    }
    salvar("1234567", dados)
    path = tmp_path / "1234567.json"
    assert path.exists()
    loaded = carregar("1234567")
    assert loaded["false_positive_patterns"] == ["(?i)teste fp"]
    assert loaded["layout_hints"] == ["hint layout"]


def test_filtra_designacao_fiscal():
    ato = {
        "tipo": "dispensa_licitacao",
        "evidencia_trecho": (
            "PORTARIA Nº 05/2021. Dispõe sobre a designação de Gestor e Fiscal "
            "do Contrato nº 03/2021"
        ),
    }
    suprimir, motivo = eh_falso_positivo(ato, carregar(TERESINA), data_diario="2021-05-05")
    assert suprimir is True
    assert motivo == "designacao_fiscal_contrato"


def test_nao_suprime_contrato_legitimo():
    ato = {
        "tipo": "dispensa_licitacao",
        "evidencia_trecho": (
            "EXTRATO DO CONTRATO Nº 005/2021 – SDU/LESTE-PMT. CONCORRÊNCIA Nº 024/2020"
        ),
    }
    suprimir, _ = eh_falso_positivo(ato, carregar(TERESINA), data_diario="2021-05-05")
    assert suprimir is False


def test_republicacao_ano_anterior_generica():
    mem = {
        "false_positive_patterns": [
            {"kind": "republicacao_ano_anterior", "reason": "republicacao"}
        ]
    }
    ato = {
        "tipo": "nomeacao",
        "evidencia_trecho": "2 DOM - Teresina - Ano 2017 - nº 2.141 aposentadoria",
    }
    suprimir, motivo = eh_falso_positivo(ato, mem, data_diario="2021-10-11")
    assert suprimir is True
    assert motivo == "republicacao"


def test_filtrar_atos_separa_mantidos_e_suprimidos():
    atos = [
        {
            "tipo": "dispensa_licitacao",
            "evidencia_trecho": "EXTRATO DO CONTRATO Nº 001/2021",
        },
        {
            "tipo": "dispensa_licitacao",
            "evidencia_trecho": "Dispõe sobre a designação de Gestor e Fiscal do Contrato",
        },
    ]
    mantidos, suprimidos = filtrar_atos(atos, TERESINA, data_diario="2021-05-05", log=False)
    assert len(mantidos) == 1
    assert len(suprimidos) == 1
    assert suprimidos[0]["motivo_memoria"] == "designacao_fiscal_contrato"


def test_aplicar_correcoes_tipo():
    mem = carregar(TERESINA)
    ato = {"tipo": "dispensa_licitacao", "evidencia_trecho": "TERMO DE COLABORAÇÃO Nº 03/2020"}
    out = aplicar_correcoes_tipo(ato, mem)
    assert out["tipo"] == "outros_relevantes"
    assert out.get("tipo_corrigido_memoria") is True
