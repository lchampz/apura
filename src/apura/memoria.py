"""Memória por município — caderno JSON com FP conhecidos e dicas de layout."""

from __future__ import annotations

import json
import logging
import re
from datetime import date
from pathlib import Path

logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parents[2]
MEMORIA_DIR = REPO_ROOT / "data" / "memoria"

RE_ANO_DOM = re.compile(r"(?i)(?:DOM|Di[aá]rio).*?Ano\s+(\d{4})")
RE_PORTARIA_ANO = re.compile(r"(?i)portaria\s+n\.?\s*\d+/\s*(\d{4})")

_SCHEMA_VAZIO = {
    "false_positive_patterns": [],
    "layout_hints": [],
    "corrected_types": [],
}


def _path(territory_id: str) -> Path:
    MEMORIA_DIR.mkdir(parents=True, exist_ok=True)
    return MEMORIA_DIR / f"{territory_id}.json"


def _normalizar_entrada(dados: dict, territory_id: str) -> dict:
    """Garante schema atual e migra chaves legadas do stub."""
    return {
        "territory_id": territory_id,
        "false_positive_patterns": list(
            dados.get("false_positive_patterns") or dados.get("falsos_positivos") or []
        ),
        "layout_hints": list(dados.get("layout_hints") or dados.get("peculiaridades") or []),
        "corrected_types": list(dados.get("corrected_types") or []),
    }


def carregar(territory_id: str) -> dict:
    path = _path(territory_id)
    if path.exists():
        raw = json.loads(path.read_text(encoding="utf-8"))
        return _normalizar_entrada(raw, territory_id)
    return {"territory_id": territory_id, **_SCHEMA_VAZIO}


def salvar(territory_id: str, dados: dict) -> None:
    payload = _normalizar_entrada({**dados, "territory_id": territory_id}, territory_id)
    _path(territory_id).write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _texto_ato(ato: dict) -> str:
    partes = [
        ato.get("evidencia_trecho") or ato.get("evidencia") or "",
        ato.get("fundamento") or "",
    ]
    return " ".join(p for p in partes if p)


def _parse_ano_diario(data_diario: str | None) -> int | None:
    if not data_diario:
        return None
    try:
        return date.fromisoformat(data_diario).year
    except ValueError:
        return None


def _match_pattern(pattern: str, texto: str) -> bool:
    if not pattern or not texto:
        return False
    try:
        return bool(re.search(pattern, texto, re.IGNORECASE | re.DOTALL))
    except re.error:
        return pattern.lower() in texto.lower()


def _eh_republicacao_generica(texto: str, ano_diario: int | None) -> bool:
    """Ato datado antes do ano do diário — republicação rotineira (docs/07)."""
    if ano_diario is None:
        return False
    for rx in (RE_ANO_DOM, RE_PORTARIA_ANO):
        for m in rx.finditer(texto):
            if int(m.group(1)) < ano_diario:
                return True
    return False


def _normalizar_pattern(entry: str | dict) -> tuple[str, str, str | None]:
    if isinstance(entry, str):
        return entry, entry, None
    kind = entry.get("kind")
    pattern = entry.get("pattern") or entry.get("regex") or ""
    reason = entry.get("reason") or pattern or kind or "fp_memoria"
    return pattern, reason, kind


def aplicar_correcoes_tipo(ato: dict, memoria: dict) -> dict:
    """Aplica corrected_types quando evidência bate gatilho."""
    texto = _texto_ato(ato)
    for corr in memoria.get("corrected_types", []):
        trigger = corr.get("when_pattern", "")
        if trigger and _match_pattern(trigger, texto):
            novo = corr.get("tipo")
            if novo:
                return {**ato, "tipo": novo, "tipo_corrigido_memoria": True}
    return ato


def eh_falso_positivo(
    ato: dict,
    memoria: dict,
    *,
    data_diario: str | None = None,
) -> tuple[bool, str | None]:
    """Retorna (suprimir, motivo) se o ato bate padrão FP da memória."""
    texto = _texto_ato(ato)
    ano_diario = _parse_ano_diario(data_diario)

    for entry in memoria.get("false_positive_patterns", []):
        pattern, reason, kind = _normalizar_pattern(entry)
        if kind == "republicacao_ano_anterior":
            if _eh_republicacao_generica(texto, ano_diario):
                return True, reason
            continue
        if pattern and _match_pattern(pattern, texto):
            return True, reason

    return False, None


def filtrar_atos(
    atos: list[dict],
    territory_id: str,
    *,
    data_diario: str | None = None,
    log: bool = True,
) -> tuple[list[dict], list[dict]]:
    """Filtra FPs conhecidos após verificador. Retorna (mantidos, suprimidos)."""
    memoria = carregar(territory_id)
    mantidos: list[dict] = []
    suprimidos: list[dict] = []

    for ato in atos:
        ato = aplicar_correcoes_tipo(ato, memoria)
        suprimir, motivo = eh_falso_positivo(ato, memoria, data_diario=data_diario)
        if suprimir:
            suprimidos.append({**ato, "suprimido_memoria": True, "motivo_memoria": motivo})
            if log:
                evidencia = (ato.get("evidencia_trecho") or "")[:80]
                logger.info(
                    "memoria[%s] suprimiu ato tipo=%s motivo=%s evidencia=%s",
                    territory_id,
                    ato.get("tipo"),
                    motivo,
                    evidencia,
                )
        else:
            mantidos.append(ato)

    return mantidos, suprimidos
