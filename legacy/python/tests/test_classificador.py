"""Testes do classificador — tipificação e filtro de republicações."""

from apura.classificador import classificar, eh_republicacao
from datetime import date


def test_dispensa_relevante():
    bloco = {
        "indice": 0,
        "texto": (
            "2º Termo Aditivo ao Contrato nº 001/2022 – Procedimento de Contratação: "
            "Dispensa nº 001/2022 – Contratado: Matias Ltda (CNPJ nº 14.813.501/0001-00)"
        ),
    }
    ato = classificar(bloco, data_diario="2024-02-29")
    assert ato["tipo"] == "dispensa_licitacao"
    assert ato["relevante"] is True
    assert ato["contratado_cnpj"] == "14.813.501/0001-00"


def test_aposentadoria_republicada_irrelevante():
    bloco = {
        "indice": 1,
        "texto": (
            "PORTARIA N. 009/2017 DE, 03 DE JULHO DE 2017.\n"
            "CONCEDE APOSENTADORIA VOLUNTÁRIA\n"
            "PREFEITURA MUNICIPAL DE BATALHA - AL, EM, 03 DE JULHO DE 2017."
        ),
    }
    ato = classificar(bloco, data_diario="2024-03-11")
    assert ato["tipo"] == "nomeacao"
    assert ato["relevante"] is False
    assert ato["republicado"] is True


def test_eh_republicacao_ano_portaria():
    bloco = "PORTARIA N. 013/2015 DE, 02 DE OUTUBRO DE 2015."
    assert eh_republicacao(bloco, date(2024, 3, 11)) is True
    assert eh_republicacao(bloco, date(2015, 10, 2)) is False


def test_caso_2024_03_11_zero_relevantes():
    from pathlib import Path
    from apura.leitor import segmentar

    texto = Path("data/cases/2700706_2024-03-11.txt").read_text(encoding="utf-8")
    blocos = segmentar(texto)
    atos = [classificar(b, data_diario="2024-03-11") for b in blocos]
    relevantes = [a for a in atos if a["relevante"]]
    assert len(relevantes) == 0


def test_aviso_convocatoria_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "AVISO DE CONTRATAÇÃO DIRETA Como não houve recebimento de PROPOSTAS, "
            "recebendo Propostas Financeiras para o Processo Administrativo. "
            "Prazo para envio das propostas: de 11 de março até 13 de março/2024. "
            "Fundamento da Contratação: Art. 75, II, da Lei 14.133/21. "
            "modalidade dispensa, seguido pesquisar."
        ),
    }
    ato = classificar(bloco, data_diario="2024-03-11")
    assert ato["relevante"] is False


def test_aviso_inexigibilidade_autorizada_relevante():
    bloco = {
        "indice": 0,
        "texto": (
            "AVISO DE INEXIGIBILIDADE DE LICITAÇÃO Face aos constantes nos autos "
            "do procedimento de Inexigibilidade de Licitação nº 001/2024. "
            "AUTORIZO o objeto do certame. Contrato nº 004/2024. "
            "Contratado: INSTITUTO XYZ, inscrita no CNPJ/MF nº 22.831.828/0001-24."
        ),
    }
    ato = classificar(bloco, data_diario="2024-03-04")
    assert ato["tipo"] == "dispensa_licitacao"
    assert ato["relevante"] is True


def test_nota_informativa_covid_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "NOTA INFORMATIVA ASSUNTO: SUSPENSÃO DAS CIRURGIAS ELETIVAS "
            "DEVIDO AO AUMENTO DE CASOS POSITIVOS PARA COVID-19. "
            "CONSIDERANDO a avaliação epidemiológica do Comitê de Enfrentamento à COVID-19."
        ),
    }
    ato = classificar(bloco, data_diario="2022-02-01")
    assert ato["relevante"] is False


def test_decreto_orcamentario_relevante():
    bloco = {
        "indice": 0,
        "texto": (
            "DECRETO MUNICIPAL Nº 420 DE 01 DE DEZEMBRO DE 2021. "
            "ABRE NO ORÇAMENTO VIGENTE CRÉDITO ADICIONAL SUPLEMENTAR. "
            "Art. 1.º Fica aberto crédito adicional na importância de R$140.000,00"
        ),
    }
    ato = classificar(bloco, data_diario="2022-01-31")
    assert ato["tipo"] == "outros_relevantes"
    assert ato["relevante"] is True
    assert ato["valor"] == 140000.0
    assert ato["contratado_cnpj"] is None
    assert "DECRETO MUNICIPAL" in (ato["evidencia_trecho"] or "")


def test_designacao_portaria_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "EXTRATO DE PUBLICAÇÃO DA PORTARIA Nº 22/2021, DE 04 DE MAIO DE 2021. "
            "DESIGNA SERVIDORES PARA ACOMPANHAR E FISCALIZAR A PARCERIA."
        ),
    }
    ato = classificar(bloco, data_diario="2021-05-05")
    assert ato["relevante"] is False


def test_decreto_nomeacao_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "DECRETO N° 20.928 DE 30 DE ABRIL DE 2021. "
            "O PREFEITO MUNICIPAL DE TERESINA resolve NOMEAR para exercerem os seguintes cargos."
        ),
    }
    ato = classificar(bloco, data_diario="2021-05-05")
    assert ato["relevante"] is False


def test_aditivo_sem_valor_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "TERMO ADITIVO Nº 003 AO CONTRATO Nº 085/2019. "
            "REFERENTE A CONCORRÊNCIA Nº 37/2019. EMPRESA: CWC CONSTRUTORA LTDA - EPP"
        ),
    }
    ato = classificar(bloco, data_diario="2021-05-05")
    assert ato["relevante"] is False


def test_dispensa_chamamento_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "DISPENSA DE CHAMAMENTO PÚBLICO, VISANDO A CELEBRAÇÃO DE TERMOS DE FOMENTO "
            "ENTRE O MUNICÍPIO E ORGANIZAÇÕES DA SOCIEDADE CIVIL."
        ),
    }
    ato = classificar(bloco, data_diario="2021-10-11")
    assert ato["relevante"] is False


def test_decreto_orcamentario_em_pagina_dom_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "1DOM - Teresina - Ano 2021 - nº 3.174 Quarta-feira, 22 de dezembro de 2021\n"
            "DECRETO Nº 21.938 DE 20 DE DEZEMBRO DE 2021\n"
            "Abre Crédito Suplementar no Orçamento-Programa vigente, no valor de R$ 300.000,00"
        ),
    }
    ato = classificar(bloco, data_diario="2021-12-22")
    assert ato["relevante"] is False


def test_extrato_termo_aditivo_sem_valor_irrelevante():
    bloco = {
        "indice": 0,
        "texto": (
            "EXTRATO DO TERMO ADITIVO Nº 05 AO CONTRATO Nº 027/2020. "
            "EMPRESA: AGRIMAZA INDUSTRIAL E MINERAÇÃO LTDA - EPP. CNPJ: 07.686.322/0001-85"
        ),
    }
    ato = classificar(bloco, data_diario="2021-12-22")
    assert ato["relevante"] is False
