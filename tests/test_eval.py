"""Testes do harness de avaliação."""

from eval.run import (
    TRAIN_CASES,
    calcular_acuracia_campos,
    calcular_f1,
    calcular_f1_atos,
    parear_atos,
    rodar_eval,
)


def test_holdout_split_tamanho():
    resultado = rodar_eval(holdout=True)
    ho = resultado["holdout"]
    assert ho["train"]["casos"] == 5
    assert ho["holdout"]["casos"] == 15
    assert len(TRAIN_CASES) == 5


def test_f1_perfeito():
    esp = {"evidencia_trecho": "contrato aditivo dispensa 001"}
    obt = {"evidencia_trecho": "contrato aditivo dispensa 001"}
    keys_e = {"contrato aditivo dispensa 001"}
    keys_o = {"contrato aditivo dispensa 001"}
    assert calcular_f1(keys_e, keys_o) == 1.0
    pares = parear_atos([esp], [obt])
    assert len(pares) == 1


def test_f1_falso_positivo():
    esp = [{"evidencia_trecho": "contrato aditivo dispensa 001", "contratado_cnpj": "11.111.111/0001-11"}]
    obt = [
        {"evidencia_trecho": "contrato aditivo dispensa 001", "contratado_cnpj": "11.111.111/0001-11"},
        {"evidencia_trecho": "falso positivo aposentadoria", "contratado_cnpj": None},
    ]
    f1 = calcular_f1_atos(esp, obt)
    assert 0.5 < f1 < 0.75


def test_f1_esperado_vazio_com_deteccoes():
    assert calcular_f1_atos([], [{"evidencia_trecho": "fp1"}]) == 0.0


def test_f1_ambos_vazios():
    assert calcular_f1_atos([], []) == 1.0


def test_acuracia_campos_cnpj():
    gabarito = {
        "atos": [
            {
                "tipo": "dispensa_licitacao",
                "contratado_cnpj": "06.121.325/0001-09",
                "fundamento": "Lei 14.133/2021",
                "evidencia_trecho": "inexigibilidade serquip",
                "relevante": True,
            }
        ]
    }
    saida = {
        "atos": [
            {
                "tipo": "dispensa_licitacao",
                "contratado_cnpj": "06.121.325/0001-09",
                "fundamento": "Lei Federal nº 14.133/2021 (art. 74, inciso II)",
                "evidencia_trecho": "inexigibilidade serquip resíduos",
            }
        ]
    }
    acc = calcular_acuracia_campos(gabarito, saida)
    assert acc is not None
    assert acc >= 0.66
