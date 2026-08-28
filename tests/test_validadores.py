"""Testes dos validadores determinísticos."""

from apura.validadores import (
    datas_coerentes,
    extrair_cnpjs,
    formatar_cnpj,
    validar_cnpj,
    validar_data,
    validar_valor_monetario,
)


def test_cnpj_valido():
    assert validar_cnpj("11.444.777/0001-61")
    assert formatar_cnpj("11444777000161") == "11.444.777/0001-61"


def test_cnpj_invalido():
    assert not validar_cnpj("11.444.777/0001-00")
    assert not validar_cnpj("123")
    assert formatar_cnpj("00000000000000") is None


def test_data_formatos():
    assert validar_data("28/08/2026")
    assert validar_data("2026-08-28")
    assert not validar_data("32/13/2026")


def test_valor_monetario():
    assert validar_valor_monetario("R$ 1.234,56")
    assert validar_valor_monetario(100.50)
    assert not validar_valor_monetario("abc")


def test_datas_coerentes():
    assert datas_coerentes("01/01/2024", "31/12/2024")
    assert not datas_coerentes("31/12/2024", "01/01/2024")


def test_extrair_cnpjs():
    texto = "Contrato com EMPRESA X, CNPJ 11.444.777/0001-61 e outro 11.444.777/0001-61"
    cnpjs = extrair_cnpjs(texto)
    assert cnpjs == ["11.444.777/0001-61"]
