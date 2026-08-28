"""Validadores determinísticos — custo zero de token."""

from __future__ import annotations

import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation


def _apenas_digitos(valor: str) -> str:
    return re.sub(r"\D", "", valor)


def validar_cnpj(cnpj: str) -> bool:
    """Valida CNPJ pelo algoritmo de dígitos verificadores."""
    numeros = _apenas_digitos(cnpj)
    if len(numeros) != 14:
        return False
    if len(set(numeros)) == 1:
        return False

    def calcular_digito(base: str, pesos: list[int]) -> str:
        soma = sum(int(d) * p for d, p in zip(base, pesos, strict=True))
        resto = soma % 11
        return "0" if resto < 2 else str(11 - resto)

    pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]

    d1 = calcular_digito(numeros[:12], pesos1)
    d2 = calcular_digito(numeros[:12] + d1, pesos2)
    return numeros[-2:] == d1 + d2


def formatar_cnpj(cnpj: str) -> str | None:
    numeros = _apenas_digitos(cnpj)
    if not validar_cnpj(numeros):
        return None
    return f"{numeros[:2]}.{numeros[2:5]}.{numeros[5:8]}/{numeros[8:12]}-{numeros[12:]}"


def validar_data(
    valor: str,
    *,
    formato: str | None = None,
    minima: date | None = None,
    maxima: date | None = None,
) -> bool:
    """Valida data em formatos comuns de diários oficiais."""
    valor = valor.strip()
    formatos = [formato] if formato else ["%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d.%m.%Y"]

    parsed: date | None = None
    for fmt in formatos:
        if fmt is None:
            continue
        try:
            parsed = datetime.strptime(valor, fmt).date()
            break
        except ValueError:
            continue

    if parsed is None:
        return False
    if minima and parsed < minima:
        return False
    if maxima and parsed > maxima:
        return False
    return True


def parse_data(valor: str) -> date | None:
    if validar_data(valor):
        for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d.%m.%Y"):
            try:
                return datetime.strptime(valor.strip(), fmt).date()
            except ValueError:
                continue
    return None


def validar_valor_monetario(valor: str | float | Decimal) -> bool:
    """Valida valor monetário positivo."""
    try:
        if isinstance(valor, str):
            limpo = valor.strip().replace("R$", "").replace(".", "").replace(",", ".").strip()
            numero = Decimal(limpo)
        else:
            numero = Decimal(str(valor))
        return numero >= 0
    except (InvalidOperation, ValueError):
        return False


def extrair_cnpjs(texto: str) -> list[str]:
    """Extrai e valida CNPJs presentes em texto."""
    padrao = re.compile(r"\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}")
    encontrados: list[str] = []
    for match in padrao.findall(texto):
        formatado = formatar_cnpj(match)
        if formatado and formatado not in encontrados:
            encontrados.append(formatado)
    return encontrados


def datas_coerentes(data_inicio: str, data_fim: str) -> bool:
    """Verifica se intervalo de datas é coerente (início <= fim)."""
    inicio = parse_data(data_inicio)
    fim = parse_data(data_fim)
    if inicio is None or fim is None:
        return False
    return inicio <= fim
