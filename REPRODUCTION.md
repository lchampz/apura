# Reproduction Guide — Apura

Step-by-step instructions to reproduce the hackathon submission from a **clean environment**, without an API key. All gazette data is versioned in the repo; no network required after clone.

---

## Node engine (primary)

The TypeScript engine is the **primary** path to reproduce tests and metrics. From a clean clone:

```bash
git clone https://github.com/lchampz/apura.git hackaton
cd hackaton
npm install
npm run build
npm test
npm run eval
npm run eval:holdout
```

**Requirements:** Node 22 LTS (see `engines` in `package.json`).

**Obsidian vault (`docs/`):** `.gitmodules` may point at a local path on the author's machine. If `docs/` is empty after clone, run `git submodule update --init docs` when you want planning and architecture notes — **optional** for `npm test` and `npm run eval` (no separate public docs repo required for evaluation).

---

## Legacy Python / make (reference)

The sections below describe the original Python + `make` workflow kept under `legacy/python/` for reference during migration.

---

## Prerequisites

| Tool | Version tested | Install |
|---|---|---|
| **git** | 2.x | system package manager |
| **uv** | 0.11+ | [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/) |
| **Python** | **3.12+** (installed by uv) | `uv python install 3.12` if needed |

Optional for local site preview: any browser. `make site` uses Python's built-in HTTP server.

---

## 1. Clone

```bash
git clone --recurse-submodules https://github.com/lchampz/apura.git hackaton
cd hackaton
```

If you already cloned without submodules:

```bash
git submodule update --init --recursive docs
```

The `docs/` folder is the Obsidian vault (planning, architecture, eval log). If the submodule did not checkout (local URL in `.gitmodules`), run `git submodule update --init docs` — **optional** for eval; tests and `npm run eval` do not depend on it.

---

## 2. Setup

```bash
make setup
```

This runs `uv sync --all-extras`, creates `.venv/`, and installs pinned dependencies from `pyproject.toml`.

**No `.env` file is required.** The default pipeline runs offline (deterministic rules + TF-IDF similarity). Copy `.env.example` → `.env` only if you want to experiment with a live LLM API key.

---

## 3. Run quality gate

### Tests (deterministic validators)

```bash
make test
```

Expected: **72 passed** in ~1 s.

### Evaluation (F1 vs ground truth, 20 cases)

```bash
make eval HOLDOUT=1
```

Expected (2026-08-28, Caminho B):

| Metric | Expected |
|---|---|
| Status | `ok` |
| Cases | 20 downloaded, 20 ground-truth labels |
| F1 (global) | **0.990** |
| Field accuracy | **0.910** |
| Human escalation | **35.0%** (7/20 acts) |
| F1 train | **1.000** (5 cases) |
| F1 holdout | **0.987** (15 cases) |

Holdout split is frozen in `data/gabarito/HOLDOUT.md` — tuning must never use holdout cases.

Global eval without split:

```bash
make eval
```

---

## 4. Generate bulletin & distribution

Regenerate pipeline output from versioned cases (offline):

```bash
make baseline    # data/cases/ → data/baseline/  (~5–15 s)
make boletim     # data/baseline/ → site/edicao.json
make distribute  # site/edicao.json → dist/ + site/widget/feed.json
```

| Command | Output | Notes |
|---|---|---|
| `make boletim` | `site/edicao.json` | Editorial bulletin fed to the static site |
| `make distribute` | `dist/email/digest.html` | Email digest HTML (preview only) |
| | `dist/whatsapp/*.txt` | WhatsApp share card text per story |
| | `dist/draft/` | Items still under human review |
| | `site/widget/feed.json` | Embeddable widget feed (approved items only) |

`dist/` is gitignored — regenerate with `make distribute` after `make boletim`.

Share buttons on the site stay disabled for items in the **Under review** queue (`em_apuracao: true`).

---

## 5. Preview static site locally

```bash
make site
```

In the browser:

| URL | What to check |
|---|---|
| **http://localhost:8080/landing.html** | Hero headline, **2,504** / **20.7M** stats, live ticker from `edicao.json` |
| **http://localhost:8080/index.html?city=2700904** | Edition filtered to Belo Monte AL (deep link pre-selects municipality) |
| **http://localhost:8080/embed.html** | Embeddable widget demo |

Press `Ctrl+C` to stop the server.

Optional — generate social story cards (requires `make boletim` first):

```bash
uv run python scripts/generate_story_cards.py
# → site/story-cards/*.png (or SVG if Pillow unavailable)
```

---

## 6. Optional: agent trajectories

```bash
make trajetorias
```

Exports sample agent traces to `data/trajetorias/*.json` (prompt → actions → result).

---

## Runtime & cost summary

| Step | Approx. time | API cost |
|---|---|---|
| `make setup` (first run) | 15–30 s | $0 |
| `make test` | ~1 s | $0 |
| `make eval HOLDOUT=1` | ~2 s | $0 |
| `make baseline` + `make boletim` + `make distribute` | ~10–20 s | $0 |
| **Full reproduction (steps 2–5)** | **~1–2 min** | **$0** |

Offline mode uses no LLM tokens. With `LLM_API_KEY` set, ambiguous blocks may call `gpt-4o-mini` (~$0.01–0.05 per gazette edition; see `docs/05 - FinOps e Modelos.md`).

---

## Versions pinned

| Component | Source |
|---|---|
| Python | `>=3.12` in `pyproject.toml`; uv selects 3.12.x |
| Dependencies | `pyproject.toml` (requests, pdfplumber, pydantic, rich, pytest) |
| Ground truth | 20 JSON files in `data/gabarito/` |
| Gazette PDFs/text | 20 cases in `data/cases/` (CC-BY Querido Diário) |

---

## What existed before the hackathon

- **Querido Diário API** (OKBR, CC-BY) — public gazette source; no custom crawler.
- **Squad agent harness** (`.squad/`) — internal workflow tooling; not required to run Apura.
- **Baseline prompt** — `baseline/prompt.md`; fair single-prompt floor at F1=0.556.

---

## Push to GitHub & enable Pages

No remote is configured in the submission workspace. After creating a GitHub repository:

```bash
# From repo root
git remote add origin git@github.com:<YOUR_USER>/<YOUR_REPO>.git
git push -u origin main
```

### Enable GitHub Pages

1. GitHub → **Settings** → **Pages**
2. **Build and deployment** → Source: **GitHub Actions**
3. Push to `main` triggers `.github/workflows/pages.yml`
4. Live URL: `https://<YOUR_USER>.github.io/<YOUR_REPO>/`

Or trigger manually: **Actions** → **Deploy site to GitHub Pages** → **Run workflow**.

Update `README.md` and `SUBMISSION.md` with the live Pages URL once deployed.

### Obsidian vault submodule

If the vault lives in a separate GitHub repo:

```bash
git submodule set-url docs git@github.com:<YOUR_USER>/hackaton-docs.git
git add .gitmodules docs
git commit -m "chore: point docs submodule to public GitHub URL"
git push
```

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `uv: command not found` | Install uv (see Prerequisites) |
| Python version error | `uv python install 3.12 && uv sync --all-extras` |
| Eval status `aguardando_baseline` | Run `make baseline` first |
| Empty `site/edicao.json` | Run `make baseline && make boletim` |
| Submodule empty | `git submodule update --init docs` |

---

## Evidence files for judges

| Artifact | Path |
|---|---|
| Submission summary | `SUBMISSION.md` |
| Rubric checklist | `docs/12 - Checklist Rubric.md` |
| Improvement changelog | `docs/04 - Changelog de Melhoria.md` + `CHANGELOG.md` |
| Hot takes / failures | `docs/07 - Hot Takes e Falhas.md` |
| Distribution spec | `docs/13 - Distribuição e Canais.md` |
