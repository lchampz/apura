"""Pipeline v0: leitor → classificador → validadores → verificador → JSON."""

from __future__ import annotations

import json
from pathlib import Path

from apura.classificador import classificar
from apura.leitor import ler_arquivo, segmentar
from apura.validadores import formatar_cnpj, validar_data
from apura.verificador import verificar

REPO_ROOT = Path(__file__).resolve().parents[2]
CASES_DIR = REPO_ROOT / "data" / "cases"
BASELINE_DIR = REPO_ROOT / "data" / "baseline"


def _aplicar_validadores(ato: dict) -> dict:
    """Enriquece e corrige campos com validadores determinísticos."""
    cnpj = ato.get("contratado_cnpj")
    if cnpj:
        fmt = formatar_cnpj(str(cnpj).replace(" ", ""))
        if fmt:
            ato["contratado_cnpj"] = fmt
        else:
            ato["contratado_cnpj"] = None
            ato["confianca"] = max(0.1, ato.get("confianca", 0.5) - 0.2)

    fundamento = ato.get("fundamento") or ""
    if fundamento and not validar_data(fundamento):
        pass  # fundamento não é data — ok

    return ato


def processar_texto(texto: str, *, case_id: str) -> dict:
    """Executa pipeline completo em texto bruto do diário."""
    _, data = case_id.rsplit("_", 1)
    territory_id = case_id[: -(len(data) + 1)]

    blocos = segmentar(texto)
    atos_classificados = [classificar(b, data_diario=data) for b in blocos]
    atos_relevantes = [a for a in atos_classificados if a.get("relevante")]

    atos_validados = [_aplicar_validadores(a) for a in atos_relevantes]
    atos_verificados = [verificar(a, texto) for a in atos_validados]

    # Verificador adversarial: só mantém atos com evidência literal no texto fonte
    atos_finais = [a for a in atos_verificados if a.get("verificado")]

    # Saída limpa — só campos do schema de baseline
    atos_saida: list[dict] = []
    for a in atos_finais:
        atos_saida.append(
            {
                "tipo": a["tipo"],
                "valor": a.get("valor"),
                "contratado_cnpj": a.get("contratado_cnpj"),
                "fundamento": a.get("fundamento"),
                "evidencia_trecho": a.get("evidencia_trecho"),
                "gravidade": a.get("gravidade", "media"),
            }
        )

    return {
        "case_id": case_id,
        "territory_id": territory_id,
        "date": data,
        "modo": "pipeline_v0",
        "atos": atos_saida,
    }


def processar_caso(case_id: str) -> dict:
    txt_path = CASES_DIR / f"{case_id}.txt"
    texto = txt_path.read_text(encoding="utf-8")
    return processar_texto(texto, case_id=case_id)


def rodar_pipeline(*, destino: Path | None = None) -> list[Path]:
    """Processa todos os casos e grava JSON em data/baseline/."""
    out_dir = destino or BASELINE_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    saidas: list[Path] = []

    for txt_path in sorted(CASES_DIR.glob("*.txt")):
        case_id = txt_path.stem
        resultado = processar_caso(case_id)
        out_path = out_dir / f"{case_id}.json"
        out_path.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
        saidas.append(out_path)

    return saidas
