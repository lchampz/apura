# Apura (`apura.ai`)

Agent-journalist that reads municipal official gazettes and produces a **verified,
citable bulletin** — every finding with a literal excerpt, link to the original PDF,
and calibrated confidence.

**Repository:** https://github.com/lchampz/apura  
**Live demo:** https://lchampz.github.io/apura/

## Who has this problem

**2,504 Brazilian municipalities** (45% of the total) are **news deserts** — no active
local journalism outlet. **20.66 million people** live in them (Atlas da Notícia, 7th ed.,
Jul 2025). Concrete users: social observatories, regional journalists, and city
councillors without newsroom support.

## The bottleneck

City halls publish legally binding acts (procurement waivers, emergency contracts,
appointments, subsidies) in chaotic daily PDF gazettes — and **nobody reads them**.
Auditing one municipality means dozens of PDF pages per day.

## The value

A daily verified bulletin that turns administrative silence into citable news, with a
human queue only for uncertain or high-severity items.

**Mobile-first delivery:** audiences in news deserts consume on phones — WhatsApp,
email, NGO site widgets — not newspaper homepages. See § Distribution below.

## Distribution channels

| Channel | What it does | Human gate |
|---|---|---|
| **WhatsApp share** | Shareable link with OG preview; `wa.me` opens pre-filled digest | No auto-send; human approves before share is enabled |
| **Email digest** | HTML template per municipality/day | Preview/export only in hackathon; no automated SMTP |
| **Embeddable widget** | `<iframe>` for observatory / NGO sites | Read-only; UI in EN, gazette excerpts in PT |
| **Static site** | Editorial demo + source of truth | "Under review" queue blocks sharing until cleared |

Full spec: `docs/13 - Distribuição e Canais.md`.

**Language:** README and submission docs are in English for international judges.
Gazette excerpts stay in Portuguese (Brazil) with an English summary layer on cards.

## Full documentation

Planning, architecture, eval log, and design live in `docs/` (Obsidian vault snapshot,
included in the repo). See `docs/00 - Índice.md` for the index. Judge-facing summary:
**SUBMISSION.md**. Full reproduction guide: **REPRODUCTION.md**.

## Node engine

The TypeScript engine is the **only required runtime** for pipeline, eval, and CLI.
Python lives in `legacy/python/` as read-only reference (see end of this file).

**Layout**

| Path | Role |
|---|---|
| `packages/engine/` | Full offline pipeline, eval harness, collector, validators |
| `scripts/cli.ts` | `npm run pipeline \| eval \| baseline \| collect` |
| `apps/web/` | Placeholder — React landing stays in `landing/` until Phase 2 merge |
| `legacy/python/` | Original `src/apura`, `eval/`, `tests/` (frozen reference) |

**Requirements:** Node **22** (`.nvmrc` pins `22`; `package.json` `engines.node` is `>=22`).

## Reproduction

Copy-paste from a clean clone — **no API key required** for tests or solution eval:

```bash
git clone https://github.com/lchampz/apura.git hackaton
cd hackaton
npm install
npm run build
npm test
npm run eval -- --holdout
npm run eval -- --baseline-dir data/baseline-llm
```

**Offline guarantee:** `npm test` and `npm run eval` (solution and stored baseline) run
**100% offline** — no `LLM_API_KEY`, no network after clone.

**Baseline LLM:** evaluating the stored baseline (`--baseline-dir data/baseline-llm`) is
offline. **Regenerating** baseline output (`npm run baseline:llm`) requires
`LLM_API_KEY` in a local `.env` (gitignored; see `.env.example`).

Regenerate the hybrid pipeline from versioned cases (offline):

```bash
npm run baseline    # data/cases/ → data/solution/
```

Preview the static site locally (edition data is pre-committed in `site/`):

```bash
cd landing && npm ci && npm run build && cd ..
cd site && python3 -m http.server 8080
# → http://localhost:8080/landing/  ·  http://localhost:8080/index.html
```

Or use the live demo: https://lchampz.github.io/apura/

Full step-by-step with expected metrics: **REPRODUCTION.md**.

**Data:** **20** gazette editions versioned in `data/cases/` (eval covers **13** cases,
**19** expected acts in ground truth; 5 D1 municipalities + Teresina PI + Caxias MA in
R1 holdout).

## Structure

```
packages/core/   Node engine — collector, validators, pipeline stubs
packages/eval/   F1 harness vs ground truth
legacy/python/   original Python pipeline (frozen reference)
data/cases/      versioned gazettes (CC-BY Querido Diário)
site/            static edition demo + distribution surfaces
landing/         React home (→ apps/web in Phase 2)
docs/            planning vault (Obsidian snapshot)
SUBMISSION.md    rubric-aligned summary for judges
REPRODUCTION.md  step-by-step reproduction for judges
```

## Legacy Python reference (frozen, not required)

Nothing in the evaluation harness depends on Python or `make`. These commands are kept
for historical reference during the Node migration:

```bash
make setup      # uv sync — Python 3.12 (via uv)
make test       # pytest — legacy/python/tests/
make eval       # legacy/python/eval/run.py
make eval HOLDOUT=1
make baseline   # wraps npm run baseline
make boletim    # generate site/edicao.json from data/solution/
make distribute # export WhatsApp cards, email digest, widget feed
make trajetorias
make landing    # build React home → site/landing/
make site       # static edition at http://localhost:8080
```

Requires `uv` and Python 3.12+. Total time ~2 minutes. Offline by default (`make baseline`
uses `--offline`). Optional semantic embeddings: `uv sync --extra embedding`.

## Licenses

- Code in this repo: TBD at submission.
- Querido Diário data: CC-BY · OKBR code MIT.
