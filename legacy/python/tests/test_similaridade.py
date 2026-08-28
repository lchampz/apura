"""Testes de similaridade TF-IDF."""

from apura.similaridade import (
    LIMIAR_SIMILARIDADE,
    abaixo_limiar,
    embedding_disponivel,
    montar_claim,
    similaridade,
    similaridade_embedding,
    similaridade_tfidf,
)


def test_similaridade_identica():
    texto = "dispensa de licitação contrato cnpj 14.813.501/0001-00"
    score = similaridade_tfidf(texto, texto)
    assert score == 1.0


def test_similaridade_diferente_baixa():
    score = similaridade_tfidf("nomeação portaria prefeito", "dispensa licitação contrato")
    assert score < LIMIAR_SIMILARIDADE


def test_montar_claim():
    ato = {"tipo": "dispensa_licitacao", "contratado_cnpj": "14.813.501/0001-00", "fundamento": "Art. 75 II"}
    claim = montar_claim(ato)
    assert "dispensa" in claim
    assert "14.813.501" in claim


def test_abaixo_limiar():
    assert abaixo_limiar(0.1) is True
    assert abaixo_limiar(0.9) is False


def test_similaridade_api():
    a = "dispensa licitação contrato aditivo"
    b = "termo aditivo dispensa licitação contrato"
    assert similaridade(a, b, usar_embedding=False) > 0.3


def test_similaridade_embedding_fallback_tfidf():
    a = "dispensa licitação contrato aditivo"
    b = "termo aditivo dispensa licitação contrato"
    score = similaridade_embedding(a, b)
    assert 0.0 <= score <= 1.0


def test_embedding_disponivel_bool():
    assert isinstance(embedding_disponivel(), bool)
