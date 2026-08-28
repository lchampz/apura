"""Classificador híbrido: regras filtram volume, LLM só em blocos ambíguos.

Modo offline (sem LLM_API_KEY): stub determinístico com mesma interface.
Configure LLM_API_KEY no .env ou APURA_USE_FIXTURES=1 para fixtures cacheadas.
"""

from __future__ import annotations

import json
import os
import re
from typing import Protocol

from apura.classificador import TIPOS, classificar
from apura.llm import completar

# Blocos com confiança nesta faixa ou tipo expediente com sinais mistos → LLM
CONFIANCA_AMBIGUA_MIN = 0.45
CONFIANCA_AMBIGUA_MAX = 0.75
RE_SINAL_RELEVANTE = re.compile(
    r"(?i)(dispensa|inexigibilidade|contrato|cnpj|emergencial|nomear|decreto)"
)


class ClassificadorLLM(Protocol):
    """Interface para classificação de blocos ambíguos."""

    def classificar_ambiguo(self, bloco: dict, *, data_diario: str | None) -> dict: ...


def eh_ambiguo(resultado_regras: dict) -> bool:
    """True quando regras não fecham relevância/tipo com confiança alta."""
    conf = resultado_regras.get("confianca", 0.5)
    if CONFIANCA_AMBIGUA_MIN <= conf <= CONFIANCA_AMBIGUA_MAX:
        return True
    if resultado_regras.get("tipo") == "expediente" and RE_SINAL_RELEVANTE.search(
        resultado_regras.get("texto", "")
    ):
        return True
    return False


def _prompt_classificacao(bloco: dict, data_diario: str | None) -> str:
    texto = bloco.get("texto", "")[:3000]
    tipos = ", ".join(TIPOS)
    return f"""Classifique o bloco abaixo de um diário oficial ({data_diario or "data desconhecida"}).

Responda APENAS com JSON válido:
{{"tipo": "<um de: {tipos}>", "relevante": true/false, "confianca": 0.0-1.0, "motivo": "..."}}

Bloco:
{texto}
"""


def _parse_resposta_llm(content: str) -> dict | None:
    if content.startswith("[stub]"):
        return None
    m = re.search(r"\{[\s\S]*\}", content)
    if not m:
        return None
    try:
        return json.loads(m.group(0))
    except json.JSONDecodeError:
        return None


class StubClassificadorLLM:
    """Offline: mantém resultado das regras, marca origem stub."""

    def classificar_ambiguo(self, bloco: dict, *, data_diario: str | None) -> dict:
        base = classificar(bloco, data_diario=data_diario)
        return {
            **base,
            "classificador": "regras_stub",
            "llm_usado": False,
        }


class HybridClassificadorLLM:
    """Usa LLM apenas quando API key ou fixtures disponíveis."""

    def __init__(self) -> None:
        self._api_disponivel = bool(os.getenv("LLM_API_KEY")) or os.getenv("APURA_USE_FIXTURES", "0") == "1"

    def classificar_ambiguo(self, bloco: dict, *, data_diario: str | None) -> dict:
        base = classificar(bloco, data_diario=data_diario)
        if not self._api_disponivel:
            return {**base, "classificador": "regras_offline", "llm_usado": False}

        prompt = _prompt_classificacao(bloco, data_diario)
        resposta = completar(prompt)
        parsed = _parse_resposta_llm(resposta)
        if not parsed:
            return {**base, "classificador": "regras_fallback", "llm_usado": False}

        tipo = parsed.get("tipo", base["tipo"])
        if tipo not in TIPOS:
            tipo = base["tipo"]

        return {
            **bloco,
            **base,
            "tipo": tipo,
            "relevante": bool(parsed.get("relevante", base["relevante"])),
            "confianca": float(parsed.get("confianca", base["confianca"])),
            "classificador": "llm_hibrido",
            "llm_usado": True,
            "llm_motivo": parsed.get("motivo"),
        }


def obter_classificador_llm() -> ClassificadorLLM:
    """Factory: híbrido se API/fixtures, senão stub offline."""
    if os.getenv("LLM_API_KEY") or os.getenv("APURA_USE_FIXTURES", "0") == "1":
        return HybridClassificadorLLM()
    return StubClassificadorLLM()


def classificar_bloco(bloco: dict, *, data_diario: str | None = None) -> dict:
    """Pipeline híbrido: regras primeiro; LLM só se ambíguo."""
    regras = classificar(bloco, data_diario=data_diario)
    if not eh_ambiguo(regras):
        return {**regras, "classificador": "regras", "llm_usado": False}

    llm = obter_classificador_llm()
    return llm.classificar_ambiguo(bloco, data_diario=data_diario)
