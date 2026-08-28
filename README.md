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

## Node engine (primary)

The TypeScript engine is the primary runtime for pipeline, eval, and CLI.
Python lives in `legacy/python/` as read-only reference during the migration.

**Layout**

| Path | Role |
|---|---|
| `packages/engine/` | Full offline pipeline, eval harness, collector, validators |
| `scripts/cli.ts` | `npm run pipeline \| eval \| baseline \| collect` |
| `apps/web/` | Placeholder — React landing stays in `landing/` until Phase 2 merge |
| `legacy/python/` | Original `src/apura`, `eval/`, `tests/` |

**Requirements:** Node 22 LTS (`engines` in `package.json`).

```bash
npm install
npm run build    # compile @apura/engine
npm test         # Vitest — 65 tests (pipeline modules, eval harness)
npm run eval     # F1 table vs data/gabarito/ + data/solution/
npm run eval -- --holdout   # train (5) vs holdout (15) split
npm run baseline # offline pipeline: data/cases/ → data/solution/
npm run collect  # download gazettes (default: Batalha 2700706)
```

Deterministic validators (CNPJ, dates, monetary values), the hybrid classifier,
and the eval harness are ported from Python. Run `APURA_USE_FIXTURES=1 npm run pipeline`
for a fully offline baseline regeneration without LLM API keys.

## Reproduction

Reproduce eval and validators with Node (no Python required):

```bash
npm install
npm test
npm run eval
npm run eval -- --holdout
```

Full offline pipeline (legacy Python, highest parity today):

```bash
make setup      # uv sync — Python 3.12 (via uv)
make test       # pytest — legacy/python/tests/
make eval       # legacy/python/eval/run.py
make eval HOLDOUT=1
make baseline   # hybrid pipeline → data/solution/
make boletim    # generate site/edicao.json from solution
make distribute # export WhatsApp cards, email digest, widget feed (see SUBMISSION.md)
make trajetorias
make landing    # build React home → site/landing/
make site       # static edition at http://localhost:8080
```

**Requirements:** `uv` installed. **Total time:** ~2 minutes on a local machine.

**Offline mode (default):** `make baseline` uses `--offline` → hybrid deterministic
pipeline (rules + TF-IDF similarity). **No API key required.**

**Semantic embeddings (optional):** install MiniLM for better claim↔evidence similarity:

```bash
uv sync --extra embedding
```

Without the extra, similarity falls back to TF-IDF automatically.

**Hybrid LLM demo (fixtures):** ambiguous blocks may call an LLM via `apura.llm`.
Without `LLM_API_KEY`, the stub falls back to rules. With fixtures, reproduce LLM
calls offline:

```bash
APURA_USE_FIXTURES=1 make baseline
```

Cached responses live in `data/fixtures/llm/` (3 Teresina ambiguous blocks).

**Data:** **20** gazette editions versioned in `data/cases/` (eval covers **13** cases, **19** expected acts in ground truth; 5 D1 municipalities + Teresina PI + Caxias MA in R1 holdout).

## Structure

```
packages/core/   Node engine — collector, validators, pipeline stubs
packages/eval/   F1 harness vs ground truth
legacy/python/   original Python pipeline (reference)
data/cases/      versioned gazettes (CC-BY Querido Diário)
site/            static edition demo + distribution surfaces
landing/         React home (→ apps/web in Phase 2)
docs/            planning vault (Obsidian snapshot)
SUBMISSION.md    rubric-aligned summary for judges
REPRODUCTION.md  step-by-step reproduction for judges
```

## Licenses

- Code in this repo: TBD at submission.
- Querido Diário data: CC-BY · OKBR code MIT.
