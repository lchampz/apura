"""Testes do classificador LLM híbrido."""

from apura.classificador import classificar
from apura.llm_classifier import StubClassificadorLLM, classificar_bloco, eh_ambiguo


def test_eh_ambiguo_faixa_confianca():
    ato = {"confianca": 0.5, "tipo": "expediente", "texto": "texto neutro"}
    assert eh_ambiguo(ato) is True


def test_eh_ambiguo_alta_confianca_nao():
    ato = {"confianca": 0.9, "tipo": "dispensa_licitacao", "texto": "dispensa"}
    assert eh_ambiguo(ato) is False


def test_stub_offline_mantem_regras():
    bloco = {
        "indice": 0,
        "texto": (
            "2º Termo Aditivo ao Contrato nº 001/2022 – Procedimento de Contratação: "
            "Dispensa nº 001/2022 – Contratado: Matias Ltda (CNPJ nº 14.813.501/0001-00)"
        ),
    }
    stub = StubClassificadorLLM()
    out = stub.classificar_ambiguo(bloco, data_diario="2024-02-29")
    assert out["llm_usado"] is False
    assert out["classificador"] == "regras_stub"
    assert out["relevante"] is True


def test_classificar_bloco_dispensa_sem_llm():
    bloco = {
        "indice": 0,
        "texto": "DISPENSA DE LICITAÇÃO nº 001/2024. Contrato firmado.",
    }
    out = classificar_bloco(bloco, data_diario="2024-02-29")
    assert out["tipo"] == "dispensa_licitacao"
    assert out.get("llm_usado") is False
