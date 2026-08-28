"""Testes do verificador adversarial."""

from apura.verificador import verificar


def test_evidencia_literal_ok():
    texto = "2º Termo Aditivo ao Contrato nº 001/2022 – Dispensa nº 001/2022"
    ato = {
        "relevante": True,
        "tipo": "dispensa_licitacao",
        "confianca": 0.7,
        "evidencia_trecho": "2º Termo Aditivo ao Contrato nº 001/2022",
    }
    out = verificar(ato, texto)
    assert out["verificado"] is True
    assert out["confianca"] > 0.7
    assert "similaridade_score" in out


def test_similaridade_baixa_em_apuracao():
    texto = "PORTARIA DE NOMEAÇÃO do servidor João Silva"
    ato = {
        "relevante": True,
        "tipo": "nomeacao",
        "confianca": 0.55,
        "evidencia_trecho": "DISPENSA DE LICITAÇÃO contrato emergencial",
    }
    out = verificar(ato, texto)
    assert out["verificado"] is False
    assert out.get("em_apuracao") is True


def test_evidencia_ausente_derruba():
    ato = {
        "relevante": True,
        "confianca": 0.8,
        "evidencia_trecho": "texto inventado que não existe no diário",
    }
    out = verificar(ato, "conteúdo real do diário oficial")
    assert out["verificado"] is False
    assert out["confianca"] < 0.5
