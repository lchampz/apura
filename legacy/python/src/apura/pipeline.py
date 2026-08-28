"""Pipeline v0: leitor → classificador híbrido → validadores → verificador → memória → JSON."""

from __future__ import annotations

import json
import logging
from pathlib import Path

from apura.leitor import ler_arquivo, segmentar
from apura.llm_classifier import classificar_bloco
from apura.fila import LIMIAR_CONFIANCA, deve_escalar
from apura.memoria import filtrar_atos
from apura.ranking import limitar_atos_diario
from apura.trajetoria import Trajetoria
from apura.validadores import formatar_cnpj, validar_data
from apura.verificador import verificar

logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parents[2]
CASES_DIR = REPO_ROOT / "data" / "cases"
SOLUTION_DIR = REPO_ROOT / "data" / "solution"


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


def _atos_internos(texto: str, *, data_diario: str, territory_id: str) -> list[dict]:
    """Atos relevantes após classificador/validadores/verificador/memória."""
    blocos = segmentar(texto)
    verificados: list[dict] = []
    for b in blocos:
        ato = classificar_bloco(b, data_diario=data_diario)
        if not ato.get("relevante"):
            continue
        ato = _aplicar_validadores(ato)
        verificados.append(verificar(ato, texto))

    candidatos = [a for a in verificados if a.get("verificado") or a.get("em_apuracao")]
    mantidos, _ = filtrar_atos(candidatos, territory_id, data_diario=data_diario)
    return limitar_atos_diario(mantidos, chars_diario=len(texto))


def calcular_escalonamento(atos_internos: list[dict]) -> dict:
    """% de atos que iriam para fila humana (confiança baixa ou evidência fraca)."""
    total = len(atos_internos)
    if total == 0:
        return {"total_atos": 0, "escalados": 0, "pct_escalonamento": 0.0}

    escalados = sum(
        1
        for ato in atos_internos
        if deve_escalar(ato) or not ato.get("verificado") or ato.get("em_apuracao")
    )
    return {
        "total_atos": total,
        "escalados": escalados,
        "pct_escalonamento": round(100.0 * escalados / total, 1),
        "limiar_confianca": LIMIAR_CONFIANCA,
    }


def metricas_escalonamento_caso(case_id: str) -> dict:
    txt_path = CASES_DIR / f"{case_id}.txt"
    if not txt_path.exists():
        return calcular_escalonamento([])
    territory_id, data = case_id.rsplit("_", 1)
    texto = txt_path.read_text(encoding="utf-8")
    return calcular_escalonamento(_atos_internos(texto, data_diario=data, territory_id=territory_id))


def processar_texto(
    texto: str,
    *,
    case_id: str,
    trajetoria: Trajetoria | None = None,
) -> dict:
    """Executa pipeline completo em texto bruto do diário."""
    _, data = case_id.rsplit("_", 1)
    territory_id = case_id[: -(len(data) + 1)]

    if trajetoria:
        trajetoria.registrar("leitor", {"case_id": case_id, "chars": len(texto)}, tool="segmentar")

    blocos = segmentar(texto)
    if trajetoria:
        trajetoria.registrar("leitor", {"n_blocos": len(blocos)}, tool="segmentar", output=len(blocos))

    atos_classificados: list[dict] = []
    for b in blocos:
        ato = classificar_bloco(b, data_diario=data)
        if trajetoria:
            trajetoria.registrar(
                "classificador",
                {"indice": b.get("indice"), "chars": len(b.get("texto", ""))},
                tool="classificar_bloco",
                output={
                    "tipo": ato.get("tipo"),
                    "relevante": ato.get("relevante"),
                    "llm_usado": ato.get("llm_usado", False),
                },
            )
        atos_classificados.append(ato)

    atos_relevantes = [a for a in atos_classificados if a.get("relevante")]

    atos_validados = [_aplicar_validadores(a) for a in atos_relevantes]
    if trajetoria:
        trajetoria.registrar("validadores", {"n_atos": len(atos_validados)}, tool="validadores")

    atos_verificados = [verificar(a, texto) for a in atos_validados]
    if trajetoria:
        for a in atos_verificados:
            trajetoria.registrar(
                "verificador",
                {"tipo": a.get("tipo")},
                tool="verificar",
                output={
                    "verificado": a.get("verificado"),
                    "similaridade_score": a.get("similaridade_score"),
                    "em_apuracao": a.get("em_apuracao"),
                },
            )

    candidatos = [a for a in atos_verificados if a.get("verificado") or a.get("em_apuracao")]
    atos_finais, suprimidos = filtrar_atos(candidatos, territory_id, data_diario=data)
    atos_finais = limitar_atos_diario(atos_finais, chars_diario=len(texto))
    if trajetoria:
        for s in suprimidos:
            trajetoria.registrar(
                "memoria",
                {"tipo": s.get("tipo"), "motivo": s.get("motivo_memoria")},
                tool="filtrar_atos",
                output={"suprimido": True},
            )
    if suprimidos:
        logger.info(
            "memoria[%s] suprimiu %d ato(s) em %s",
            territory_id,
            len(suprimidos),
            case_id,
        )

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
                "confianca": a.get("confianca"),
                "em_apuracao": a.get("em_apuracao", False),
                "similaridade_score": a.get("similaridade_score"),
            }
        )

    return {
        "case_id": case_id,
        "territory_id": territory_id,
        "date": data,
        "modo": "pipeline_hibrido_v1",
        "atos": atos_saida,
    }


def processar_caso(case_id: str) -> dict:
    txt_path = CASES_DIR / f"{case_id}.txt"
    texto = txt_path.read_text(encoding="utf-8")
    return processar_texto(texto, case_id=case_id)


def processar_caso_com_trajetoria(
    case_id: str,
    *,
    run_id: str | None = None,
) -> tuple[Trajetoria, dict]:
    traj = Trajetoria(case_id=case_id, run_id=run_id) if run_id else Trajetoria(case_id=case_id)
    txt_path = CASES_DIR / f"{case_id}.txt"
    texto = txt_path.read_text(encoding="utf-8")
    resultado = processar_texto(texto, case_id=case_id, trajetoria=traj)
    traj.registrar("pipeline", {"case_id": case_id}, tool="processar_texto", output={"n_atos": len(resultado["atos"])})
    return traj, resultado


def rodar_pipeline(*, destino: Path | None = None) -> list[Path]:
    """Processa todos os casos e grava JSON em data/solution/."""
    out_dir = destino or SOLUTION_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    saidas: list[Path] = []

    for txt_path in sorted(CASES_DIR.glob("*.txt")):
        case_id = txt_path.stem
        resultado = processar_caso(case_id)
        out_path = out_dir / f"{case_id}.json"
        out_path.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
        saidas.append(out_path)

    return saidas
