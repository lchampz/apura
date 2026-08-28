#!/usr/bin/env python3
"""Harness de avaliação — compara saída baseline vs gabarito."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]
GABARITO_DIR = ROOT / "data" / "gabarito"
BASELINE_DIR = ROOT / "data" / "baseline"
CASES_DIR = ROOT / "data" / "cases"

CAMPOS_ACURACIA = ("tipo", "contratado_cnpj", "fundamento")


def listar_gabaritos() -> list[Path]:
    return sorted(GABARITO_DIR.glob("*.json"))


def normalizar_texto(s: str | None) -> str:
    if not s:
        return ""
    return re.sub(r"\s+", " ", s.strip().lower())


def chave_ato(ato: dict, indice: int) -> str:
    """Identificador estável para matching F1."""
    if ato_id := ato.get("id"):
        return str(ato_id)
    evidencia = ato.get("evidencia_trecho") or ato.get("evidencia") or ""
    if evidencia:
        return normalizar_texto(evidencia)[:80]
    return f"ato-{indice:03d}"


def atos_relevantes(atos: list[dict]) -> list[dict]:
    return [
        a
        for a in atos
        if a.get("relevante") is not False
        and (a.get("tipo") or a.get("evidencia_trecho") or a.get("evidencia"))
    ]


def atos_esperados(gabarito: dict) -> set[str]:
    atos = atos_relevantes(gabarito.get("atos", []))
    return {chave_ato(ato, i) for i, ato in enumerate(atos)}


def atos_obtidos(saida: dict) -> set[str]:
    atos = saida.get("atos", [])
    return {chave_ato(ato, i) for i, ato in enumerate(atos)}


def _cnpj_norm(cnpj: str | None) -> str:
    if not cnpj:
        return ""
    return re.sub(r"\D", "", cnpj)


def atos_match(esperado: dict, obtido: dict) -> bool:
    """Heurística: overlap de evidência ou CNPJ igual."""
    ev_e = normalizar_texto(esperado.get("evidencia_trecho") or esperado.get("evidencia"))
    ev_o = normalizar_texto(obtido.get("evidencia_trecho") or obtido.get("evidencia"))
    if ev_e and ev_o and (ev_e[:60] in ev_o or ev_o[:60] in ev_e):
        return True
    cnpj_e = _cnpj_norm(esperado.get("contratado_cnpj"))
    cnpj_o = _cnpj_norm(obtido.get("contratado_cnpj"))
    if cnpj_e and cnpj_o and cnpj_e == cnpj_o:
        return True
    return False


def parear_atos(esperados: list[dict], obtidos: list[dict]) -> list[tuple[dict, dict]]:
    pares: list[tuple[dict, dict]] = []
    usados: set[int] = set()
    for esp in esperados:
        for j, obt in enumerate(obtidos):
            if j in usados:
                continue
            if atos_match(esp, obt):
                pares.append((esp, obt))
                usados.add(j)
                break
    return pares


def calcular_f1(esperados: set[str], obtidos: set[str]) -> float:
    """F1 por chaves (legado). Prefira calcular_f1_atos."""
    if not esperados and not obtidos:
        return 1.0
    if not esperados or not obtidos:
        return 0.0
    tp = 0
    obtidos_list = list(obtidos)
    for e in esperados:
        for o in obtidos_list:
            if e == o or e[:40] in o or o[:40] in e:
                tp += 1
                break
    precision = tp / len(obtidos) if obtidos else 0.0
    recall = tp / len(esperados) if esperados else 0.0
    if precision + recall == 0:
        return 0.0
    return 2 * precision * recall / (precision + recall)


def calcular_f1_atos(esperados: list[dict], obtidos: list[dict]) -> float:
    """F1 por matching semântico (evidência/CNPJ), não por id."""
    if not esperados and not obtidos:
        return 1.0
    if not esperados or not obtidos:
        return 0.0
    tp = 0
    usados: set[int] = set()
    for esp in esperados:
        for j, obt in enumerate(obtidos):
            if j in usados:
                continue
            if atos_match(esp, obt):
                tp += 1
                usados.add(j)
                break
    precision = tp / len(obtidos)
    recall = tp / len(esperados)
    if precision + recall == 0:
        return 0.0
    return 2 * precision * recall / (precision + recall)


def calcular_acuracia_campos(gabarito: dict, saida: dict) -> float | None:
    esp_list = atos_relevantes(gabarito.get("atos", []))
    obt_list = saida.get("atos", [])
    pares = parear_atos(esp_list, obt_list)
    if not pares:
        return None
    corretos = 0
    total = 0
    for esp, obt in pares:
        for campo in CAMPOS_ACURACIA:
            total += 1
            ve = esp.get(campo)
            vo = obt.get(campo)
            if campo == "contratado_cnpj":
                if _cnpj_norm(str(ve or "")) == _cnpj_norm(str(vo or "")):
                    corretos += 1
            elif campo == "fundamento":
                ne, no = normalizar_texto(str(ve or "")), normalizar_texto(str(vo or ""))
                if ne and no and (ne[:30] in no or no[:30] in ne):
                    corretos += 1
                elif not ne and not no:
                    corretos += 1
            elif normalizar_texto(str(ve or "")) == normalizar_texto(str(vo or "")):
                corretos += 1
    return corretos / total if total else None


def carregar_saida(case_id: str) -> dict | None:
    path = BASELINE_DIR / f"{case_id}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def contar_casos() -> int:
    return len(list(CASES_DIR.glob("*.txt")))


def rodar_eval() -> dict:
    gabaritos = listar_gabaritos()
    casos = contar_casos()

    if not gabaritos:
        return {
            "status": "placeholder",
            "casos_baixados": casos,
            "gabaritos": 0,
            "f1": None,
            "acuracia_campos": None,
            "casos_cobertos": 0,
            "mensagem": "Gabarito manual pendente — ver docs/09 - Gabarito e Rotulagem.md",
        }

    f1_por_caso: list[float] = []
    acuracia_por_caso: list[float] = []
    casos_cobertos = 0
    total_esperados = 0
    total_obtidos = 0
    baseline_ausente = False
    total_atos_gabarito = 0

    for gpath in gabaritos:
        gabarito = json.loads(gpath.read_text(encoding="utf-8"))
        atos = gabarito.get("atos", [])
        total_atos_gabarito += len(atos)

        case_id = gpath.stem
        saida = carregar_saida(case_id)
        esp_list = atos_relevantes(gabarito.get("atos", []))
        obt_list = saida.get("atos", []) if saida else []

        if saida is None:
            baseline_ausente = True

        if esp_list or obt_list:
            casos_cobertos += 1
        total_esperados += len(esp_list)
        total_obtidos += len(obt_list)
        f1_por_caso.append(calcular_f1_atos(esp_list, obt_list))

        if saida and esp_list:
            acc = calcular_acuracia_campos(gabarito, saida)
            if acc is not None:
                acuracia_por_caso.append(acc)

    f1_medio = sum(f1_por_caso) / len(f1_por_caso) if f1_por_caso else 0.0
    acuracia_media = (
        sum(acuracia_por_caso) / len(acuracia_por_caso) if acuracia_por_caso else None
    )

    status = "ok"
    mensagem = None
    rotulagem_pendente = total_atos_gabarito == 0
    if rotulagem_pendente:
        status = "aguardando_rotulagem"
        mensagem = "Gabaritos existem mas atos[] vazios — F1=0 baseline até rotulagem manual"
    elif baseline_ausente:
        status = "aguardando_baseline"
        mensagem = "Gabarito rotulado — rode make baseline antes do eval"

    return {
        "status": status,
        "casos_baixados": casos,
        "gabaritos": len(gabaritos),
        "f1": f1_medio,
        "f1_por_caso": f1_por_caso,
        "acuracia_campos": acuracia_media,
        "casos_cobertos": casos_cobertos,
        "atos_esperados": total_esperados,
        "atos_detectados": total_obtidos,
        "mensagem": mensagem,
    }


def main() -> int:
    console = Console()
    resultado = rodar_eval()

    table = Table(title="Apura — Eval Harness")
    table.add_column("Métrica")
    table.add_column("Valor")
    table.add_row("Status", resultado["status"])
    table.add_row("Casos baixados", str(resultado["casos_baixados"]))
    table.add_row("Gabaritos", str(resultado["gabaritos"]))
    table.add_row("Casos cobertos", str(resultado.get("casos_cobertos", "—")))
    table.add_row("Atos esperados (gabarito)", str(resultado.get("atos_esperados", "—")))
    table.add_row("Atos detectados (baseline)", str(resultado.get("atos_detectados", "—")))
    table.add_row("F1", "—" if resultado["f1"] is None else f"{resultado['f1']:.3f}")
    acc = resultado.get("acuracia_campos")
    table.add_row("Acurácia campos", "—" if acc is None else f"{acc:.3f}")
    if resultado.get("f1_por_caso"):
        for i, f1 in enumerate(resultado["f1_por_caso"]):
            table.add_row(f"  F1 caso {i + 1}", f"{f1:.3f}")
    if resultado.get("mensagem"):
        table.add_row("Nota", resultado["mensagem"])

    console.print(table)
    return 0


if __name__ == "__main__":
    sys.exit(main())
