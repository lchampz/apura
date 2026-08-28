#!/usr/bin/env python3
"""Generate 1080×1920 story cards from site/edicao.json.

Outputs PNG when Pillow is available, otherwise SVG (and optional standalone HTML).
"""

from __future__ import annotations

import argparse
import html
import json
import textwrap
from pathlib import Path

WIDTH = 1080
HEIGHT = 1920
ROOT = Path(__file__).resolve().parents[1]
DEFAULT_EDICAO = ROOT / "site" / "edicao.json"
DEFAULT_OUT = ROOT / "site" / "story-cards"

COLORS = {
    "papel": "#f7f4ef",
    "tinta": "#1a1a1a",
    "tinta_suave": "#4a4a4a",
    "lacre": "#8b1e2f",
}


def load_edicao(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def shareable_items(edicao: dict) -> list[dict]:
    return [
        n
        for n in edicao.get("noticias", [])
        if not n.get("em_apuracao")
        and n.get("selo") != "em_apuracao"
        and n.get("human_approved", True) is not False
    ]


def card_title(n: dict) -> str:
    return n.get("titulo_en") or n.get("titulo", "Untitled")


def card_summary(n: dict) -> str:
    return n.get("resumo_en") or n.get("lead", "")


def card_evidence(n: dict, limit: int = 220) -> str:
    text = n.get("evidencia") or n.get("lead") or ""
    if len(text) > limit:
        return text[: limit - 1].rstrip() + "…"
    return text


def wrap_lines(text: str, width: int, max_lines: int) -> list[str]:
    lines = textwrap.wrap(text, width=width) or [""]
    if len(lines) > max_lines:
        lines = lines[: max_lines - 1]
        lines.append(lines[-1].rstrip(".,;") + "…")
    return lines


def svg_escape(text: str) -> str:
    return (
        html.escape(text, quote=True)
        .replace("\n", " ")
        .replace("&#x27;", "'")
    )


def build_svg(n: dict, edicao_date: str) -> str:
    title = card_title(n)
    summary = card_summary(n)
    evidence = card_evidence(n)
    meta = f"{n.get('municipio', '')}, {n.get('uf', '')} · {n.get('data', edicao_date)}"

    title_lines = wrap_lines(title, 28, 4)
    summary_lines = wrap_lines(summary, 42, 3)
    evidence_lines = wrap_lines(evidence, 44, 6)

    y = 120
    title_svg = []
    for line in title_lines:
        title_svg.append(
            f'<text x="72" y="{y}" font-family="Georgia, serif" font-size="56" font-weight="700" fill="{COLORS["tinta"]}">{svg_escape(line)}</text>'
        )
        y += 68

    y += 24
    meta_svg = f'<text x="72" y="{y}" font-family="system-ui, sans-serif" font-size="28" fill="{COLORS["tinta_suave"]}">{svg_escape(meta)}</text>'
    y += 56

    summary_svg = []
    for line in summary_lines:
        summary_svg.append(
            f'<text x="72" y="{y}" font-family="Georgia, serif" font-size="34" fill="{COLORS["tinta_suave"]}">{svg_escape(line)}</text>'
        )
        y += 46

    y += 32
    evidence_svg = [
        f'<rect x="72" y="{y - 36}" width="4" height="{len(evidence_lines) * 40 + 16}" fill="{COLORS["lacre"]}"/>'
    ]
    for line in evidence_lines:
        evidence_svg.append(
            f'<text x="96" y="{y}" font-family="Georgia, serif" font-size="30" font-style="italic" fill="{COLORS["tinta_suave"]}">{svg_escape(line)}</text>'
        )
        y += 40

    footer_y = HEIGHT - 120
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}">
  <rect width="{WIDTH}" height="{HEIGHT}" fill="{COLORS["papel"]}"/>
  <rect x="0" y="0" width="{WIDTH}" height="10" fill="{COLORS["lacre"]}"/>
  <text x="72" y="88" font-family="Georgia, serif" font-size="36" font-weight="700" fill="{COLORS["tinta"]}" letter-spacing="12">APURA</text>
  {chr(10).join(title_svg)}
  {meta_svg}
  {chr(10).join(summary_svg)}
  {chr(10).join(evidence_svg)}
  <text x="72" y="{footer_y}" font-family="system-ui, sans-serif" font-size="24" fill="{COLORS["lacre"]}">Verified excerpt · apura.ai</text>
  <text x="72" y="{footer_y + 36}" font-family="system-ui, sans-serif" font-size="22" fill="{COLORS["tinta_suave"]}">Querido Diário (CC-BY)</text>
</svg>"""


def build_html(n: dict, edicao_date: str) -> str:
    svg = build_svg(n, edicao_date)
    title = html.escape(card_title(n))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>{title} — APURA story</title>
  <style>
    html, body {{ margin: 0; padding: 0; background: #111; }}
    body {{ display: flex; justify-content: center; align-items: center; min-height: 100vh; }}
    svg {{ width: min(100vw, 1080px); height: auto; box-shadow: 0 8px 40px rgba(0,0,0,.35); }}
  </style>
</head>
<body>
{svg}
</body>
</html>"""


def render_png(svg_content: str, out_path: Path) -> bool:
    try:
        from PIL import Image
        import io

        try:
            import cairosvg
        except ImportError:
            return _render_png_pillow_draw(out_path.parent / out_path.stem, out_path)

        png_bytes = cairosvg.svg2png(bytestring=svg_content.encode("utf-8"))
        img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
        img.save(out_path, "PNG", optimize=True)
        return True
    except ImportError:
        return False


def _render_png_pillow_draw(stem_path: Path, out_path: Path) -> bool:
    """Fallback rasterizer without cairosvg — basic layout via Pillow."""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return False

    # Re-load item from stem filename not available here; caller uses SVG path instead.
    return False


def render_png_from_item(n: dict, edicao_date: str, out_path: Path) -> bool:
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return False

    img = Image.new("RGB", (WIDTH, HEIGHT), COLORS["papel"])
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, WIDTH, 10], fill=COLORS["lacre"])

    try:
        font_display_lg = ImageFont.truetype("/System/Library/Fonts/Supplemental/Georgia.ttf", 52)
        font_display_sm = ImageFont.truetype("/System/Library/Fonts/Supplemental/Georgia.ttf", 34)
        font_ui = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 26)
        font_ui_sm = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 22)
    except OSError:
        font_display_lg = ImageFont.load_default()
        font_display_sm = font_display_lg
        font_ui = font_display_lg
        font_ui_sm = font_display_lg

    y = 56
    draw.text((72, y), "APURA", fill=COLORS["tinta"], font=font_ui)
    y = 140

    for line in wrap_lines(card_title(n), 26, 4):
        draw.text((72, y), line, fill=COLORS["tinta"], font=font_display_lg)
        y += 64

    y += 16
    meta = f"{n.get('municipio', '')}, {n.get('uf', '')} · {n.get('data', edicao_date)}"
    draw.text((72, y), meta, fill=COLORS["tinta_suave"], font=font_ui)
    y += 48

    for line in wrap_lines(card_summary(n), 40, 3):
        draw.text((72, y), line, fill=COLORS["tinta_suave"], font=font_display_sm)
        y += 42

    y += 24
    draw.rectangle([72, y, 76, y + 200], fill=COLORS["lacre"])
    y += 8
    for line in wrap_lines(card_evidence(n), 42, 5):
        draw.text((96, y), line, fill=COLORS["tinta_suave"], font=font_display_sm)
        y += 38

    draw.text((72, HEIGHT - 100), "Verified excerpt · apura.ai", fill=COLORS["lacre"], font=font_ui_sm)
    draw.text((72, HEIGHT - 68), "Querido Diário (CC-BY)", fill=COLORS["tinta_suave"], font=font_ui_sm)
    img.save(out_path, "PNG", optimize=True)
    return True


def pick_format(requested: str) -> str:
    if requested != "auto":
        return requested
    try:
        import PIL  # noqa: F401

        return "png"
    except ImportError:
        return "svg"


def generate(
    edicao_path: Path,
    out_dir: Path,
    fmt: str,
    limit: int | None,
) -> list[Path]:
    edicao = load_edicao(edicao_path)
    items = shareable_items(edicao)
    if limit is not None:
        items = items[:limit]

    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    edicao_date = edicao.get("edicao", "")

    for n in items:
        card_id = n.get("id", "card")
        if fmt == "png":
            path = out_dir / f"{card_id}.png"
            if not render_png_from_item(n, edicao_date, path):
                path = out_dir / f"{card_id}.svg"
                path.write_text(build_svg(n, edicao_date), encoding="utf-8")
        elif fmt == "html":
            path = out_dir / f"{card_id}.html"
            path.write_text(build_html(n, edicao_date), encoding="utf-8")
        else:
            path = out_dir / f"{card_id}.svg"
            path.write_text(build_svg(n, edicao_date), encoding="utf-8")
        written.append(path)

    return written


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate story cards from edicao.json")
    parser.add_argument("--edicao", type=Path, default=DEFAULT_EDICAO, help="Path to edicao.json")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT, help="Output directory")
    parser.add_argument(
        "--format",
        choices=("auto", "png", "svg", "html"),
        default="auto",
        help="Output format (auto: PNG if Pillow installed, else SVG)",
    )
    parser.add_argument("--limit", type=int, default=None, help="Max cards to generate")
    args = parser.parse_args()

    fmt = pick_format(args.format)
    paths = generate(args.edicao, args.output, fmt, args.limit)
    print(f"Wrote {len(paths)} story card(s) ({fmt}) → {args.output}")
    for p in paths[:5]:
        print(f"  {p.relative_to(ROOT)}")
    if len(paths) > 5:
        print(f"  … and {len(paths) - 5} more")


if __name__ == "__main__":
    main()
