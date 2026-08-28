#!/usr/bin/env python3
"""Lista trechos candidatos do .txt para facilitar rotulagem manual do gabarito."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from rich.console import Console
from rich.panel import Panel

ROOT = Path(__file__).resolve().parents[1]
CASES_DIR = ROOT / "data" / "cases"
GABARITO_DIR = ROOT / "data" / "gabarito"

MARCADOR_FIM = re.compile(r"^Código Identificador:", re.MULTILINE)
PALAVRAS_CHAVE = re.compile(
    r"(?i)(extrato|portaria|decreto|dispensa|inexigibilidade|contrato|"
    r"aposentadoria|nomeação|exoneração|licitação|emergência|subsidio|subsídio)"
)


def normalizar_bloco(texto: str) -> str:
    linhas = [ln.strip() for ln in texto.splitlines() if ln.strip()]
    return "\n".join(linhas)


def extrair_trechos(txt: str) -> list[dict]:
    partes = MARCADOR_FIM.split(txt)
    trechos: list[dict] = []
    for i, parte in enumerate(partes):
        bloco = normalizar_bloco(parte)
        if len(bloco) < 40:
            continue
        preview = bloco.replace("\n", " ")[:120]
        trechos.append(
            {
                "indice": len(trechos) + 1,
                "chars": len(bloco),
                "tem_palavra_chave": bool(PALAVRAS_CHAVE.search(bloco)),
                "preview": preview + ("…" if len(bloco) > 120 else ""),
                "texto": bloco,
            }
        )
    return trechos


def carregar_meta(case_id: str) -> dict | None:
    meta_path = CASES_DIR / f"{case_id}.meta.json"
    if not meta_path.exists():
        return None
    return json.loads(meta_path.read_text(encoding="utf-8"))


def listar_case_ids(explicitos: list[str] | None) -> list[str]:
    if explicitos:
        return explicitos
    return sorted(p.stem for p in GABARITO_DIR.glob("*.json"))


def exibir_case(console: Console, case_id: str) -> None:
    txt_path = CASES_DIR / f"{case_id}.txt"
    if not txt_path.exists():
        console.print(f"[red]Arquivo não encontrado:[/red] {txt_path}")
        return

    meta = carregar_meta(case_id)
    titulo = case_id
    if meta:
        titulo = f"{meta.get('territory_name', case_id)} — {meta.get('date', '')}"

    txt = txt_path.read_text(encoding="utf-8")
    trechos = extrair_trechos(txt)

    console.print()
    console.rule(f"[bold]{titulo}[/bold] ({len(trechos)} trechos candidatos)")

    for t in trechos:
        tag = "[green]★[/green] " if t["tem_palavra_chave"] else ""
        console.print(
            Panel(
                f"{tag}[dim]#{t['indice']} · {t['chars']} chars[/dim]\n\n{t['texto']}",
                title=t["preview"][:60],
                border_style="cyan" if t["tem_palavra_chave"] else "dim",
            )
        )

    gabarito_path = GABARITO_DIR / f"{case_id}.json"
    if gabarito_path.exists():
        gab = json.loads(gabarito_path.read_text(encoding="utf-8"))
        n_atos = len(gab.get("atos", []))
        console.print(
            f"[dim]Gabarito:[/dim] {gabarito_path.name} — {n_atos} ato(s) rotulado(s)"
        )


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Lista trechos candidatos do diário para rotulagem manual."
    )
    parser.add_argument(
        "case_ids",
        nargs="*",
        help="IDs no formato territory_id_YYYY-MM-DD (ex.: 2700706_2024-03-05)",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Processa todos os gabaritos em data/gabarito/",
    )
    args = parser.parse_args()

    if args.all:
        case_ids = listar_case_ids(None)
    elif args.case_ids:
        case_ids = args.case_ids
    else:
        parser.print_help()
        return 1

    console = Console()
    for case_id in case_ids:
        exibir_case(console, case_id)

    console.print()
    console.print(
        "[dim]Copie trechos literais para data/gabarito/{case}.json → atos[].evidencia_trecho[/dim]"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
