"""Testes do verificador adversarial."""

from apura.verificador import verificar


def test_evidencia_literal_ok():
    texto = "2º Termo Aditivo ao Contrato nº 001/2022 – Dispensa nº 001/2022"
    ato = {
        "relevante": True,
        "confianca": 0.7,
        "evidencia_trecho": "2º Termo Aditivo ao Contrato nº 001/2022",
    }
    out = verificar(ato, texto)
    assert out["verificado"] is True
    assert out["confianca"] > 0.7


def test_evidencia_ausente_derruba():
    ato = {
        "relevante": True,
        "confianca": 0.8,
        "evidencia_trecho": "texto inventado que não existe no diário",
    }
    out = verificar(ato, "conteúdo real do diário oficial")
    assert out["verificado"] is False
    assert out["confianca"] < 0.5
