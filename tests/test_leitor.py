"""Testes do leitor — segmentação por Código Identificador."""

from pathlib import Path

from apura.leitor import ler_arquivo, segmentar

CASES = Path(__file__).resolve().parents[1] / "data" / "cases"


def test_segmentar_vazio():
    assert segmentar("") == []
    assert segmentar("   ") == []


def test_segmentar_batalha_2024_03_05():
    texto = (CASES / "2700706_2024-03-05.txt").read_text(encoding="utf-8")
    blocos = segmentar(texto)
    assert len(blocos) >= 1
    assert any("inexigibilidade" in b["texto"].lower() for b in blocos)


def test_segmentar_batalha_2024_03_11_sem_republicacao_como_bloco_unico():
    texto = (CASES / "2700706_2024-03-11.txt").read_text(encoding="utf-8")
    blocos = segmentar(texto)
    # Três aposentadorias republicadas = 3 blocos (ou mais com cabeçalho)
    assert len(blocos) >= 3
    assert all("codigo_identificador" in b for b in blocos)


def test_ler_arquivo():
    path = CASES / "2700706_2024-02-29.txt"
    assert len(ler_arquivo(path)) > 100


def test_segmentar_caxias_codigo_minusculo():
    texto = (CASES / "2103000_2022-01-31.txt").read_text(encoding="utf-8")
    blocos = segmentar(texto)
    assert len(blocos) >= 2
    assert any("crédito adicional" in b["texto"].lower() for b in blocos)


def test_segmentar_teresina_denso():
    texto = (CASES / "2211001_2021-05-05.txt").read_text(encoding="utf-8")
    blocos = segmentar(texto)
    assert len(blocos) >= 8
    assert any("extrato do contrato nº 005/2021" in b["texto"].lower() for b in blocos)
