"""Testes de ranking fiscal e cap em diários densos."""

from apura.ranking import limitar_atos_diario, score_relevancia_fiscal


def test_score_prefere_extrato_contrato_com_valor():
    extrato = {
        "tipo": "dispensa_licitacao",
        "valor": 421_947.4,
        "contratado_cnpj": "07.137.727/0001-64",
        "evidencia_trecho": "EXTRATO DO CONTRATO Nº 005/2021",
    }
    aditivo = {
        "tipo": "dispensa_licitacao",
        "valor": None,
        "evidencia_trecho": "TERMO ADITIVO Nº 003 AO CONTRATO Nº 085/2019",
    }
    assert score_relevancia_fiscal(extrato) > score_relevancia_fiscal(aditivo)


def test_cap_diario_denso_mantem_top_n():
    atos = [
        {"tipo": "dispensa_licitacao", "valor": 10.0, "evidencia_trecho": "TERMO ADITIVO"},
        {"tipo": "dispensa_licitacao", "valor": 500_000.0, "evidencia_trecho": "EXTRATO DO CONTRATO Nº 1"},
        {"tipo": "dispensa_licitacao", "valor": 400_000.0, "evidencia_trecho": "EXTRATO DO CONTRATO Nº 2"},
        {"tipo": "dispensa_licitacao", "valor": 300_000.0, "evidencia_trecho": "EXTRATO DO CONTRATO Nº 3"},
        {"tipo": "dispensa_licitacao", "valor": 200_000.0, "evidencia_trecho": "EXTRATO DO CONTRATO Nº 4"},
        {"tipo": "dispensa_licitacao", "valor": 100_000.0, "evidencia_trecho": "EXTRATO DO CONTRATO Nº 5"},
    ]
    out = limitar_atos_diario(atos, chars_diario=90_000)
    assert len(out) == 3
    assert all("EXTRATO DO CONTRATO" in a["evidencia_trecho"] for a in out)


def test_cap_nao_aplica_diario_curto():
    atos = [{"tipo": "dispensa_licitacao", "valor": 1.0, "evidencia_trecho": "EXTRATO DO CONTRATO"}] * 6
    assert len(limitar_atos_diario(atos, chars_diario=2_000)) == 6
