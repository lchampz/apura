"""Executa baseline (LLM ou offline determinístico) nos casos versionados."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

from apura.llm import REPO_ROOT, completar
from apura.validadores import extrair_cnpjs, formatar_cnpj

CASES_DIR = REPO_ROOT / "data" / "cases"
BASELINE_DIR = REPO_ROOT / "data" / "baseline"
PROMPT_PATH = REPO_ROOT / "baseline" / "prompt.md"

MARCADOR_FIM = re.compile(r"^Código Identificador:", re.MULTILINE)
RE_DISPENSA = re.compile(
    r"(?i)(dispensa|inexigibilidade|extrato de aditivo|aditivo contratual|contrato n[º°])"
)
RE_APOSENTADORIA = re.compile(r"(?i)aposentadoria volunt[aá]ria")


def normalizar_bloco(texto: str) -> str:
    linhas = [ln.strip() for ln in texto.splitlines() if ln.strip()]
    return "\n".join(linhas)


def _extrair_fundamento(bloco: str) -> str | None:
    m = re.search(
        r"(?i)(Fundamenta[cç][aã]o Legal:[^\n–]+(?:–[^\n–]+)?)",
        bloco.replace("\n", " "),
    )
    return m.group(1).strip() if m else None


def _classificar_tipo(bloco: str) -> str:
    if re.search(r"(?i)inexigibilidade", bloco):
        return "dispensa_licitacao"
    if re.search(r"(?i)dispensa", bloco):
        return "dispensa_licitacao"
    if RE_APOSENTADORIA.search(bloco):
        return "nomeacao"
    return "outros_relevantes"


def _evidencia_aditivo(bloco: str) -> str:
    """Trecho literal mínimo útil para matching."""
    linhas = [ln.strip() for ln in bloco.splitlines() if ln.strip()]
    trecho_linhas: list[str] = []
    for ln in linhas:
        if re.search(r"(?i)(termo aditivo|procedimento de contrata|contratado:|cnpj)", ln):
            trecho_linhas.append(ln)
        if len(" ".join(trecho_linhas)) >= 120:
            break
    if trecho_linhas:
        return " ".join(trecho_linhas)
    return bloco[:400]


def extrair_atos_offline(txt: str) -> list[dict]:
    """Baseline determinístico: regex/keywords — piso justo temporário sem LLM."""
    atos: list[dict] = []
    partes = MARCADOR_FIM.split(txt)
    for parte in partes:
        bloco = normalizar_bloco(parte)
        if len(bloco) < 40:
            continue

        if RE_DISPENSA.search(bloco):
            cnpjs = extrair_cnpjs(bloco.replace(" ", ""))
            cnpj = cnpjs[0] if cnpjs else None
            atos.append(
                {
                    "tipo": _classificar_tipo(bloco),
                    "valor": None,
                    "contratado_cnpj": cnpj,
                    "fundamento": _extrair_fundamento(bloco),
                    "evidencia_trecho": _evidencia_aditivo(bloco),
                    "gravidade": "media",
                }
            )
        elif RE_APOSENTADORIA.search(bloco):
            atos.append(
                {
                    "tipo": "nomeacao",
                    "valor": None,
                    "contratado_cnpj": None,
                    "fundamento": None,
                    "evidencia_trecho": _evidencia_aditivo(bloco)[:200],
                    "gravidade": "baixa",
                }
            )
    return atos


def _parse_resposta_llm(content: str) -> list[dict]:
    """Extrai atos de JSON na resposta do LLM."""
    m = re.search(r"\{[\s\S]*\"atos\"[\s\S]*\}", content)
    if not m:
        return []
    try:
        payload = json.loads(m.group(0))
    except json.JSONDecodeError:
        return []
    atos_raw = payload.get("atos", [])
    atos: list[dict] = []
    for item in atos_raw:
        cnpj = item.get("cnpj") or item.get("contratado_cnpj")
        if cnpj:
            cnpj = formatar_cnpj(re.sub(r"\D", "", str(cnpj))) or str(cnpj)
        atos.append(
            {
                "tipo": item.get("tipo", "outros_relevantes"),
                "valor": item.get("valor"),
                "contratado_cnpj": cnpj,
                "fundamento": item.get("fundamento_legal") or item.get("fundamento"),
                "evidencia_trecho": item.get("evidencia") or item.get("evidencia_trecho", ""),
                "gravidade": item.get("gravidade", "media"),
            }
        )
    return atos


def processar_caso(case_id: str, *, offline: bool) -> dict:
    txt_path = CASES_DIR / f"{case_id}.txt"
    txt = txt_path.read_text(encoding="utf-8")

    if offline:
        atos = extrair_atos_offline(txt)
        modo = "offline"
    else:
        template = PROMPT_PATH.read_text(encoding="utf-8")
        prompt = template.replace("{conteudo_diario}", txt)
        resposta = completar(prompt)
        if resposta.startswith("[stub]"):
            atos = extrair_atos_offline(txt)
            modo = "offline_fallback"
        else:
            atos = _parse_resposta_llm(resposta)
            modo = "llm"

    territory_id, date = case_id.rsplit("_", 1)
    return {
        "case_id": case_id,
        "territory_id": territory_id,
        "date": date,
        "modo": modo,
        "atos": atos,
    }


def rodar_baseline(*, force_offline: bool | None = None) -> list[Path]:
    """Processa todos os casos e grava JSON em data/baseline/."""
    BASELINE_DIR.mkdir(parents=True, exist_ok=True)
    use_fixtures = os.getenv("APURA_USE_FIXTURES", "0") == "1"
    api_key = os.getenv("LLM_API_KEY", "")
    offline = force_offline if force_offline is not None else (not api_key and not use_fixtures)

    saidas: list[Path] = []
    for txt_path in sorted(CASES_DIR.glob("*.txt")):
        case_id = txt_path.stem
        resultado = processar_caso(case_id, offline=offline)
        out_path = BASELINE_DIR / f"{case_id}.json"
        out_path.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
        saidas.append(out_path)
    return saidas


def main() -> int:
    import sys

    offline_flag = "--offline" in sys.argv
    paths = rodar_baseline(force_offline=True if offline_flag else None)
    modo = json.loads(paths[0].read_text(encoding="utf-8"))["modo"] if paths else "?"
    print(f"Baseline: {len(paths)} caso(s) → {BASELINE_DIR} (modo={modo})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
