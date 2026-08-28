# Apura (`apura.ai`)

Agent-journalist that reads municipal official gazettes and produces a **verified,
citable bulletin** — every finding with a literal excerpt, link to the original PDF,
and calibrated confidence.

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

Full spec: `docs/13 - Distribuição e Canais.md` (Obsidian vault submodule).

**Language:** README and submission docs are in English for international judges.
Gazette excerpts stay in Portuguese (Brazil) with an English summary layer on cards.

## Full documentation

Planning, architecture, eval log, and design live in the Obsidian vault linked as
submodule `docs/`:

```bash
git submodule update --init docs
```

See `docs/00 - Índice.md` in the vault. Judge-facing summary: **SUBMISSION.md**.  
Full reproduction guide: **REPRODUCTION.md**.

## Node engine (primary)

Phase 1 of the TypeScript migration (`packages/engine/`). Python remains in
`legacy/python/` as read-only reference until full parity (ADR-006).

**Requirements:** Node 22 LTS, [pnpm](https://pnpm.io/) 9+.

```bash
nvm use          # reads .nvmrc → Node 22
pnpm install
pnpm run build   # compile @apura/engine
pnpm test        # Vitest — validators, collector, eval harness
pnpm run eval    # F1 table vs data/gabarito/
pnpm run eval:holdout  # train (5) vs holdout (15) split
```

Deterministic validators (CNPJ, dates, monetary values) and the eval harness are
ported from Python. The offline pipeline CLI is a Phase 1 stub — use existing
`data/baseline/` for eval, or `legacy/python` until Phase 2.

## Reproduction

Reproduce the full pipeline offline, without an API key:

```bash
make setup      # uv sync — Python 3.12 (via uv)
make test       # deterministic validators (47 tests)
make eval       # F1 vs ground truth (20 cases; F1≈0.908 expected)
make eval HOLDOUT=1  # F1 train (5) vs holdout (15) — split in data/gabarito/HOLDOUT.md
make baseline   # run pipeline on data/cases/ → data/baseline/
make boletim    # generate site/edicao.json from baseline
make distribute # export WhatsApp cards, email digest, widget feed (see SUBMISSION.md)
make trajetorias # export sample agent trajectories to data/trajetorias/
make landing    # build React home → site/landing/ (http://localhost:8080/landing/)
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

**Data:** 20 gazette editions versioned in `data/cases/` (5 D1 municipalities +
Teresina PI + Caxias MA in R1 holdout).

## Structure

```
src/apura/     agent pipeline
eval/          baseline vs solution comparison
data/cases/    versioned gazettes (CC-BY Querido Diário)
site/          static edition demo + distribution surfaces
docs/          second brain (Obsidian submodule)
SUBMISSION.md  rubric-aligned summary for judges
REPRODUCTION.md  step-by-step reproduction for judges
```

## Licenses

- Code in this repo: TBD at submission.
- Querido Diário data: CC-BY · OKBR code MIT.
