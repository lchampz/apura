"""Classifica tipo de ato e filtra irrelevantes (ex.: aposentadorias republicadas)."""

from __future__ import annotations

import re
from datetime import date

from apura.validadores import extrair_cnpjs, formatar_cnpj

TIPOS = (
    "dispensa_licitacao",
    "contratacao_emergencial",
    "nomeacao",
    "subsidio",
    "decreto_emergencia",
    "outros_relevantes",
    "expediente",
)

RE_DISPENSA = re.compile(
    r"(?i)(dispensa|inexigibilidade|extrato do contrato|extrato de aditivo|"
    r"aditivo contratual|contrato n[º°])"
)
RE_TERMO_COLABORACAO = re.compile(
    r"(?i)(termo de colaboração|termo de fomento|extrato de publicação do .+ aditivo)"
)
RE_DECRETO_ORCAMENTARIO = re.compile(
    r"(?i)(cr[eé]dito adicional|abre cr[eé]dito suplementar|abre no or[cç]amento)"
)
RE_APOSENTADORIA = re.compile(r"(?i)aposentadoria")
RE_EMERGENCIAL = re.compile(
    r"(?i)(contrata[cç][aã]o emergencial|calamidade p[uú]blica|estado de emerg[eê]ncia)"
)
RE_NOMEACAO = re.compile(r"(?i)(nomear|exonerar|designar|portaria n\.?\s*\d+/\d{4})")
RE_PORTARIA_ANO = re.compile(r"(?i)portaria\s+n\.?\s*\d+/\s*(\d{4})")
RE_DATA_ASSINATURA = re.compile(r"(?i)em,\s*\d+\s+de\s+\w+\s+de\s+(\d{4})")
RE_DOM_ANO = re.compile(r"(?i)(?:DOM|Di[aá]rio).*?Ano\s+(\d{4})")
RE_NOTA_INFORMATIVA = re.compile(r"(?i)nota informativa")
RE_COVID_SAUDE = re.compile(
    r"(?i)(covid|coronav[ií]rus|pandemi|cirurgias eletivas|secretaria municipal de sa[uú]de)"
)
RE_FUNDAMENTO = re.compile(
    r"(?i)(Fundamenta[cç][aã]o Legal:[^\n–]+(?:–[^\n–]+)?)"
)
RE_CONVOCATORIA = re.compile(
    r"(?i)(resultado de julgamento de propostas|aviso de contratação direta|"
    r"recebendo propostas financeiras|prazo para envio das propostas|"
    r"aviso de julgamento de documentos)"
)
RE_CONTRATACAO_CONCRETIZADA = re.compile(
    r"(?i)(autorizo o (objeto|referido)|contrato n[º°]\s*\d+/\d{4}|"
    r"extrato de contrato|extrato do contrato|termo aditivo|firmado em \d{2}/\d{2}/\d{4})"
)
RE_CNPJ_CONTRATADA = re.compile(
    r"(?i)(?:CONTRATADA|EMPRESA|ORGANIZA[CÇ][AÃ]O DA SOCIEDADE CIVIL)[:\s][\s\S]{0,160}?"
    r"CNPJ[:\s]*(\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2})"
)
RE_VALOR = re.compile(
    r"(?i)(?:VALOR|import[aâ]ncia de|DO PRE[CÇ]O|montante(?:\s+no valor)? de)[:\s]*R\$\s*([\d.,]+)"
)
RE_CABECALHO_INST = re.compile(r"(?i)(prefeito municipal|prefeitura municipal|cnpj:\s*\d{2}\.)")
RE_DESIGNACAO = re.compile(r"(?i)extrato de publicação da portaria.*designa")
RE_EXTRATO_CONTRATO = re.compile(r"(?i)extrato do contrato")
RE_DOM_HEADER = re.compile(r"(?i)^\d*\s*DOM\s+-\s+")
RE_DECRETO = re.compile(r"(?i)decreto\s+n[º°°]")
RE_DISPENSA_CHAMAMENTO = re.compile(r"(?i)dispensa de chamamento p[uú]blico")
RE_INQUERITO = re.compile(r"(?i)(inqu[eé]rito administrativo|instaura[cç][aã]o de inqu[eé]rito)")
RE_ERRATA_ADITIVO = re.compile(r"(?i)extrato da errata.*termo aditivo")


def _parse_data_diario(data_str: str | None) -> date | None:
    if not data_str:
        return None
    try:
        return date.fromisoformat(data_str)
    except ValueError:
        return None


def _ano_portaria(bloco: str) -> int | None:
    m = RE_PORTARIA_ANO.search(bloco)
    return int(m.group(1)) if m else None


def _ano_assinatura(bloco: str) -> int | None:
    m = RE_DATA_ASSINATURA.search(bloco)
    return int(m.group(1)) if m else None


def _ano_dom(bloco: str) -> int | None:
    anos = [int(m.group(1)) for m in RE_DOM_ANO.finditer(bloco)]
    return min(anos) if anos else None


def _normalizar_hifenacao(texto: str) -> str:
    """Une palavras partidas por hifenização de linha (Orçamento-Pro-grama)."""
    return re.sub(r"(\w)-\s*\n\s*(\w)", r"\1\2", texto)


def _eh_bloco_pagina_dom(bloco: str) -> bool:
    return bool(RE_DOM_HEADER.search(bloco.strip()[:240]))


def eh_convocatoria(bloco: str) -> bool:
    """Convocatória ou resultado preliminar — sem contrato firmado no bloco."""
    if not RE_CONVOCATORIA.search(bloco):
        return False
    if RE_CONTRATACAO_CONCRETIZADA.search(bloco):
        return False
    return True


def eh_nota_informativa_saude(bloco: str) -> bool:
    """Nota informativa COVID/saúde sem ato fiscal de contratação."""
    if not RE_NOTA_INFORMATIVA.search(bloco):
        return False
    if not RE_COVID_SAUDE.search(bloco):
        return False
    return not RE_CONTRATACAO_CONCRETIZADA.search(bloco)


def eh_decreto_orcamentario(bloco: str) -> bool:
    return bool(RE_DECRETO_ORCAMENTARIO.search(bloco))


def eh_designacao_servidor(bloco: str) -> bool:
    """Portaria que designa fiscal — sem despesa nova."""
    texto = bloco.replace("\n", " ")
    if RE_DESIGNACAO.search(texto):
        return True
    return bool(
        re.search(r"(?i)designa servidores.*(fiscaliz|gest[aã]o|acompanhamento)", texto)
    )


def eh_decreto_nomeacao(bloco: str) -> bool:
    """Decreto de nomeação/exoneração — sem contratação nova."""
    if not RE_DECRETO.search(bloco[:400]):
        return False
    if not RE_NOMEACAO.search(bloco):
        return False
    return not (
        RE_DISPENSA.search(bloco)
        or RE_CONTRATACAO_CONCRETIZADA.search(bloco)
        or eh_decreto_orcamentario(bloco)
    )


def eh_decreto_orcamentario_em_pagina_dom(bloco: str) -> bool:
    """Crédito suplementar enterrado em página DOM — rotina orçamentária."""
    return _eh_bloco_pagina_dom(bloco) and eh_decreto_orcamentario(bloco)


def eh_dispensa_chamamento(bloco: str) -> bool:
    """Chamamento para termo de fomento — ainda sem contrato firmado."""
    texto = _normalizar_hifenacao(bloco).replace("\n", " ")
    if not RE_DISPENSA_CHAMAMENTO.search(texto):
        return False
    return not RE_CONTRATACAO_CONCRETIZADA.search(texto)


def eh_termo_colaboracao(bloco: str) -> bool:
    return bool(RE_TERMO_COLABORACAO.search(bloco))


def eh_aditivo_sem_valor(bloco: str) -> bool:
    """Aditivo contratual rotineiro sem montante nem contratado identificável."""
    if not re.search(r"(?i)(extrato do )?termo aditivo", bloco):
        return False
    if RE_EXTRATO_CONTRATO.search(bloco):
        return False
    valor = _extrair_valor(bloco)
    cnpj = _extrair_cnpj_contratado(bloco)
    if eh_termo_colaboracao(bloco):
        return valor is None
    return valor is None and cnpj is None


def eh_extrato_termo_aditivo_sem_valor(bloco: str) -> bool:
    """Extrato de aditivo contratual sem montante — rotina em capital densa."""
    if not re.match(r"(?i)^extrato do termo aditivo", bloco.strip()):
        return False
    return _extrair_valor(bloco) is None


def eh_fragmento_contrato(bloco: str) -> bool:
    """Trecho interno de cláusula — keyword de contrato sem cabeçalho de ato."""
    inicio = bloco.strip()[:120]
    if re.match(
        r"(?i)^(EXTRATO|TERMO ADITIVO|DISPENSA|AVISO|DECRETO|PORTARIA)",
        inicio,
    ):
        return False
    if RE_DISPENSA.search(bloco) or RE_TERMO_COLABORACAO.search(bloco):
        if _extrair_valor(bloco) is None and _extrair_cnpj_contratado(bloco) is None:
            return True
    return False


def eh_portaria_administrativa(bloco: str) -> bool:
    """Portaria disciplinar/CPIA em página DOM — sem despesa."""
    if not RE_NOMEACAO.search(bloco) and not RE_PORTARIA_ANO.search(bloco):
        return False
    if RE_INQUERITO.search(bloco):
        return True
    if _eh_bloco_pagina_dom(bloco) and RE_PORTARIA_ANO.search(bloco):
        if not RE_CONTRATACAO_CONCRETIZADA.search(bloco):
            return True
    return False


def eh_republicacao(bloco: str, data_diario: date | None) -> bool:
    """Ato original anterior ao diário — republicação rotineira, não notícia nova."""
    if data_diario is None:
        return False
    ano_port = _ano_portaria(bloco)
    if ano_port is not None and ano_port < data_diario.year:
        return True
    ano_ass = _ano_assinatura(bloco)
    if ano_ass is not None and ano_ass < data_diario.year:
        return True
    ano_dom = _ano_dom(bloco)
    if ano_dom is not None and ano_dom < data_diario.year:
        return True
    return False


def _extrair_fundamento(bloco: str) -> str | None:
    m = RE_FUNDAMENTO.search(bloco.replace("\n", " "))
    return m.group(1).strip() if m else None


def _extrair_valor(bloco: str) -> float | None:
    texto = _normalizar_hifenacao(bloco).replace("\n", " ")
    m = RE_VALOR.search(texto)
    if not m:
        return None
    bruto = m.group(1).replace(".", "").replace(",", ".")
    try:
        return float(bruto)
    except ValueError:
        return None


def _extrair_cnpj_contratado(bloco: str) -> str | None:
    m = RE_CNPJ_CONTRATADA.search(bloco.replace("\n", " "))
    if m:
        fmt = formatar_cnpj(m.group(1))
        if fmt:
            return fmt
    cnpjs = extrair_cnpjs(bloco.replace(" ", ""))
    return cnpjs[0] if cnpjs else None


def _evidencia_trecho(bloco: str) -> str:
    """Trecho literal contíguo a partir da linha-sinal mais relevante."""
    texto_flat = re.sub(r"\s+", " ", bloco)
    for pattern in (
        r"(?i)decreto municipal n[º°].*?cr[eé]dito adicional",
        r"(?i)cr[eé]dito adicional suplementar",
        r"(?i)extrato do contrato",
        r"(?i)extrato de publicação do .+ aditivo",
        r"(?i)termo aditivo",
        r"(?i)procedimento de contrata",
    ):
        m = re.search(pattern, texto_flat)
        if m:
            return texto_flat[m.start() : m.start() + 280].strip()

    linhas = [ln.strip() for ln in bloco.splitlines() if ln.strip()]
    start_idx = None
    for i, ln in enumerate(linhas):
        if re.search(
            r"(?i)(contratado:|dispensa|inexigibilidade|nomear|decreto n|portaria n)",
            ln,
        ):
            start_idx = i
            break
    if start_idx is None:
        return bloco[:400]

    trecho_linhas: list[str] = []
    for ln in linhas[start_idx:]:
        trecho_linhas.append(ln)
        if len(" ".join(trecho_linhas)) >= 120:
            break
    return " ".join(trecho_linhas)


def _classificar_tipo(bloco: str) -> str:
    if eh_decreto_orcamentario(bloco):
        return "outros_relevantes"
    if eh_termo_colaboracao(bloco) and not eh_designacao_servidor(bloco):
        return "outros_relevantes"
    if RE_DISPENSA.search(bloco):
        return "dispensa_licitacao"
    if RE_EMERGENCIAL.search(bloco) and RE_CONTRATACAO_CONCRETIZADA.search(bloco):
        return "contratacao_emergencial"
    if RE_APOSENTADORIA.search(bloco):
        return "nomeacao"
    if RE_NOMEACAO.search(bloco):
        return "nomeacao"
    return "expediente"


def _eh_apenas_cabecalho(bloco: str) -> bool:
    """Bloco só com dados institucionais, sem ato substantivo."""
    if not RE_CABECALHO_INST.search(bloco):
        return False
    return not (
        eh_decreto_orcamentario(bloco)
        or RE_DISPENSA.search(bloco)
        or RE_TERMO_COLABORACAO.search(bloco)
        or RE_CONTRATACAO_CONCRETIZADA.search(bloco)
        or RE_NOMEACAO.search(bloco)
        or RE_APOSENTADORIA.search(bloco)
        or re.search(r"(?i)decreto n", bloco)
    )


def classificar(bloco: dict, *, data_diario: str | None = None) -> dict:
    """Tipifica bloco e marca relevância editorial."""
    texto = bloco.get("texto", "")
    data = _parse_data_diario(data_diario)
    convocatoria = eh_convocatoria(texto)
    dispensa_chamamento = eh_dispensa_chamamento(texto)
    nota_saude = eh_nota_informativa_saude(texto)
    cabecalho = _eh_apenas_cabecalho(texto)
    designacao = eh_designacao_servidor(texto)
    decreto_nomeacao = eh_decreto_nomeacao(texto)
    decreto_dom = eh_decreto_orcamentario_em_pagina_dom(texto)
    aditivo_sem_valor = eh_aditivo_sem_valor(texto)
    extrato_aditivo_sem_valor = eh_extrato_termo_aditivo_sem_valor(texto)
    fragmento = eh_fragmento_contrato(texto)
    portaria_adm = eh_portaria_administrativa(texto)
    errata_aditivo = bool(RE_ERRATA_ADITIVO.search(texto))
    tipo = _classificar_tipo(texto)
    republicado = eh_republicacao(texto, data)
    valor = _extrair_valor(texto)

    if (
        nota_saude
        or cabecalho
        or designacao
        or decreto_nomeacao
        or decreto_dom
        or aditivo_sem_valor
        or extrato_aditivo_sem_valor
        or fragmento
        or portaria_adm
        or errata_aditivo
        or dispensa_chamamento
    ):
        relevante = False
        confianca = 0.95
        tipo = "expediente"
    elif convocatoria:
        relevante = False
        confianca = 0.9
        tipo = "expediente"
    elif republicado and tipo in ("nomeacao", "dispensa_licitacao", "outros_relevantes"):
        relevante = False
        confianca = 0.95
    elif tipo in ("dispensa_licitacao", "contratacao_emergencial", "decreto_emergencia", "outros_relevantes"):
        if tipo == "outros_relevantes" and eh_termo_colaboracao(texto) and valor is None:
            relevante = False
            confianca = 0.85
        else:
            relevante = True
            confianca = 0.85
    elif tipo == "nomeacao" and not republicado:
        relevante = True
        confianca = 0.7
    elif tipo == "expediente":
        relevante = False
        confianca = 0.9
    else:
        relevante = False
        confianca = 0.5

    cnpj = None
    if relevante and tipo in ("dispensa_licitacao", "outros_relevantes"):
        if not eh_decreto_orcamentario(texto):
            cnpj = _extrair_cnpj_contratado(texto)

    gravidade = "media"
    if tipo == "dispensa_licitacao" and valor and valor >= 100_000:
        gravidade = "alta"
    elif tipo == "outros_relevantes":
        gravidade = "media"
    elif tipo == "nomeacao":
        gravidade = "baixa"

    return {
        **bloco,
        "tipo": tipo,
        "relevante": relevante,
        "confianca": confianca,
        "republicado": republicado,
        "contratado_cnpj": cnpj,
        "fundamento": _extrair_fundamento(texto) if relevante else None,
        "valor": valor if relevante else None,
        "evidencia_trecho": _evidencia_trecho(texto) if relevante else None,
        "gravidade": gravidade,
    }
