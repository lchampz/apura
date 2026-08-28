# Data utilities (optional, outside runtime)

These scripts are **not** part of the Apura pipeline or eval harness. They help with
dataset curation and marketing assets during hackathon prep. The submission runs entirely
on Node 22 (`npm install`, `npm test`, `npm run eval`).

**Requirements:** Python 3.12+ and dependencies from the repo root:

```bash
pip install -e ".[dev,story-cards]"   # or: uv pip install -e ".[dev,story-cards]"
```

## Scripts

| Script | Purpose |
|---|---|
| `selecionar_municipios.py` | Cross-reference Querido Diário level-3 cities with IBGE 2022 population for municipality selection |
| `rotular_gabarito.py` | List candidate excerpts from case `.txt` files to support manual ground-truth labelling |
| `generate_story_cards.py` | Regenerate 1080×1920 story-card PNGs in `site/story-cards/` from `site/edicao.json` (Pillow optional) |

### Examples

```bash
python tools/selecionar_municipios.py
python tools/rotular_gabarito.py 2700706_2024-02-29
python tools/generate_story_cards.py --edicao site/edicao.json --out site/story-cards
```

Run `npm run boletim` first if you regenerate story cards from fresh pipeline output.
The three PNG files under `site/story-cards/` are already versioned for judges who skip
this step.
