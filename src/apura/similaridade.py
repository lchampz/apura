"""Similaridade semântica claim vs evidência — camada 3 do verificador.

Fallback TF-IDF + cosseno (stdlib). sentence-transformers opcional se instalado.
"""

from __future__ import annotations

import math
import re
from collections import Counter

LIMIAR_SIMILARIDADE = 0.35

_ST_MODEL = None
_ST_DISPONIVEL: bool | None = None
_MINILM_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"


def _tokenizar(texto: str) -> list[str]:
    return re.findall(r"\w+", texto.lower())


def _tfidf_vetor(texto: str, idf: dict[str, float]) -> dict[str, float]:
    tokens = _tokenizar(texto)
    if not tokens:
        return {}
    tf = Counter(tokens)
    total = len(tokens)
    return {t: (c / total) * idf.get(t, 1.0) for t, c in tf.items()}


def _cosine(a: dict[str, float], b: dict[str, float]) -> float:
    if not a or not b:
        return 0.0
    keys = set(a) | set(b)
    dot = sum(a.get(k, 0) * b.get(k, 0) for k in keys)
    norm_a = math.sqrt(sum(v * v for v in a.values()))
    norm_b = math.sqrt(sum(v * v for v in b.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def _idf_simples(textos: list[str]) -> dict[str, float]:
    n = len(textos)
    df: Counter[str] = Counter()
    for t in textos:
        df.update(set(_tokenizar(t)))
    return {term: math.log((n + 1) / (df[term] + 1)) + 1.0 for term in df}


def similaridade_tfidf(claim: str, evidencia: str) -> float:
    """Cosseno TF-IDF entre claim e evidência (0–1)."""
    if not claim.strip() or not evidencia.strip():
        return 0.0
    idf = _idf_simples([claim, evidencia])
    va = _tfidf_vetor(claim, idf)
    vb = _tfidf_vetor(evidencia, idf)
    return round(_cosine(va, vb), 3)


def embedding_disponivel() -> bool:
    """True quando sentence-transformers está instalado e carregável."""
    return _carregar_sentence_transformer() is not None


def _carregar_sentence_transformer():
    global _ST_MODEL, _ST_DISPONIVEL
    if _ST_DISPONIVEL is not None:
        return _ST_MODEL
    try:
        from sentence_transformers import SentenceTransformer

        _ST_MODEL = SentenceTransformer(_MINILM_MODEL)
        _ST_DISPONIVEL = True
    except Exception:
        _ST_MODEL = None
        _ST_DISPONIVEL = False
    return _ST_MODEL


def similaridade_embedding(claim: str, evidencia: str) -> float:
    """Embedding via sentence-transformers; fallback TF-IDF."""
    model = _carregar_sentence_transformer()
    if model is None:
        return similaridade_tfidf(claim, evidencia)
    emb = model.encode([claim, evidencia])
    return round(float(_cosine_dict_from_array(emb[0], emb[1])), 3)


def _cosine_dict_from_array(a, b) -> float:
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


TIPO_CLAIM: dict[str, str] = {
    "dispensa_licitacao": "dispensa licitação contrato contratação direta",
    "contratacao_emergencial": "contratação emergencial calamidade",
    "nomeacao": "portaria nomeação exoneração aposentadoria",
    "subsidio": "subsídio verba repasse",
    "decreto_emergencia": "decreto emergência calamidade",
    "outros_relevantes": "ato relevante diário oficial",
    "expediente": "expediente",
}


def montar_claim(ato: dict) -> str:
    """Monta string do achado extraído para comparar com evidência."""
    tipo = ato.get("tipo", "")
    partes = [TIPO_CLAIM.get(tipo, tipo.replace("_", " "))]
    if ato.get("contratado_cnpj"):
        partes.append(f"CNPJ {ato['contratado_cnpj']}")
    if ato.get("fundamento"):
        partes.append(str(ato["fundamento"])[:200])
    if ato.get("valor"):
        partes.append(f"valor {ato['valor']}")
    return " ".join(p for p in partes if p)


def similaridade(claim: str, evidencia: str, *, usar_embedding: bool | None = None) -> float:
    """API principal — MiniLM quando disponível; fallback TF-IDF."""
    if usar_embedding is None:
        usar_embedding = embedding_disponivel()
    if usar_embedding:
        return similaridade_embedding(claim, evidencia)
    return similaridade_tfidf(claim, evidencia)


def tokens_overlap(a: str, b: str) -> bool:
    return bool(set(_tokenizar(a)) & set(_tokenizar(b)))


def abaixo_limiar(score: float, limiar: float = LIMIAR_SIMILARIDADE) -> bool:
    return score < limiar
