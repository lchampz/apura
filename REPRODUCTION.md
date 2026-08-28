# Reproduction Guide — Apura

Step-by-step instructions to reproduce the hackathon submission from a **clean environment**.
All gazette data is versioned in the repo; no network required after clone.

**Tests and solution eval run 100% offline — no API key required.**
Regenerating baseline LLM output (`npm run baseline:llm`) requires `LLM_API_KEY` in a local
`.env` (gitignored). Evaluating the stored baseline is offline.

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| **git** | 2.x | system package manager |
| **Node.js** | **22** (`.nvmrc` = `22`; `engines.node` = `>=22` in `package.json`) | [nodejs.org](https://nodejs.org/) or `nvm use` |

Optional for local site preview: any browser and Python 3 (built-in HTTP server only).

---

## 1. Clone

```bash
git clone https://github.com/lchampz/apura.git hackaton
cd hackaton
```

The `docs/` folder (planning, architecture, eval log) is included in the repo. It is optional for `npm test` and `npm run eval`.

---

## 2. Setup

```bash
npm install
npm run build
```

`npm run build` compiles `packages/engine/` to `dist/` (gitignored; not shipped in the clone).
Required before `npm run eval` — the eval script imports `@apura/engine` from compiled output.

**No `.env` file is required** for tests or eval. Copy `.env.example` → `.env` only if you want to regenerate baseline LLM output (`npm run baseline:llm`).

---

## 3. Run quality gate

### Tests (Vitest)

```bash
npm test
```

Expected: **65 passed** in ~1 s.

### Evaluation (F1 vs ground truth)

```bash
npm run eval -- --holdout
```

Expected (2026-08-28):

| Metric | Expected |
|---|---|
| Status | `ok` |
| Cases versioned | 20 downloaded, 20 ground-truth labels |
| Cases covered (solution) | **13** |
| Expected acts | **19** |
| Detected acts (solution) | **20** |
| F1 (global) | **0.990** |
| Field accuracy | **0.910** |
| Human escalation | **5.0%** (1/20 acts) |
| F1 train | **1.000** (5 cases) |
| F1 holdout (informative) | **0.987** (15 cases) |
| F1 holdout (defended) | **0.879** (15 cases, pre-tuning) |

Baseline on same harness (stored output in `data/baseline-llm/` — offline, no key):

```bash
npm run eval -- --baseline-dir data/baseline-llm
```

| Metric | Expected |
|---|---|
| Cases covered | **18** |
| Expected acts | **19** |
| Detected acts | **131** |
| F1 | **0.447** |
| Field accuracy | **0.306** |
| Human escalation | **0.0%** (0/131 acts) |

Holdout split is frozen in `data/gabarito/HOLDOUT.md` — tuning must never use holdout cases.

Global eval without split:

```bash
npm run eval
```

---

## 4. Regenerate pipeline output (optional)

Regenerate solution from versioned cases (offline, no API key):

```bash
npm run baseline    # data/cases/ → data/solution/  (~5–15 s)
```

To **regenerate** baseline LLM output (requires `LLM_API_KEY` in `.env`):

```bash
npm run baseline:llm    # → data/baseline-llm/
```

---

## 5. Preview static site locally

Edition data (`site/edicao.json`) is pre-committed. Build the React landing and serve:

```bash
cd landing && npm ci && npm run build && cd ..
cd site && python3 -m http.server 8080
```

In the browser:

| URL | What to check |
|---|---|
| **http://localhost:8080/landing/** | Hero headline, **2,504** / **20.7M** stats, live ticker from `edicao.json` |
| **http://localhost:8080/index.html?city=2700904** | Edition filtered to Belo Monte AL (deep link pre-selects municipality) |
| **http://localhost:8080/embed.html** | Embeddable widget demo |

Press `Ctrl+C` to stop the server.

Live demo (no local setup): https://lchampz.github.io/apura/

Share buttons on the site stay disabled for items in the **Under review** queue (`em_apuracao: true`).

---

## Runtime & cost summary

| Step | Approx. time | API cost |
|---|---|---|
| `npm install` (first run) | 15–30 s | $0 |
| `npm run build` | ~2 s | $0 |
| `npm test` | ~1 s | $0 |
| `npm run eval -- --holdout` | ~2 s | $0 |
| `npm run eval -- --baseline-dir data/baseline-llm` | ~2 s | $0 |
| `npm run baseline` | ~5–15 s | $0 |
| **Full reproduction (steps 2–3)** | **~1 min** | **$0** |

Offline eval uses no LLM tokens. Regenerating baseline LLM output with `npm run baseline:llm`
requires `LLM_API_KEY` (~$0.01–0.05 per gazette edition; see `docs/05 - FinOps e Modelos.md`).

---

## Versions pinned

| Component | Source |
|---|---|
| Node.js | `.nvmrc` = `22`; `package.json` `engines.node` = `>=22` |
| Dependencies | `package.json` + `package-lock.json` |
| Ground truth | 20 JSON files in `data/gabarito/` |
| Gazette PDFs/text | 20 cases in `data/cases/` (CC-BY Querido Diário) |

---

## What existed before the hackathon

- **Querido Diário API** (OKBR, CC-BY) — public gazette source; no custom crawler.
- **Squad agent harness** (`.squad/`) — internal workflow tooling; not required to run Apura.
- **Baseline prompt** — `baseline/prompt.md`; fair single-prompt floor at F1=**0.447** on 20 cases (claude-opus-5, same gabarito/harness). Earlier F1=0.556 on 3 cases is **RETIRADA** (not comparable).

---

## GitHub repository & Pages demo

| Resource | URL |
|---|---|
| **Repository** | https://github.com/lchampz/apura |
| **Live demo (Pages)** | https://lchampz.github.io/apura/ |

Pages uses **GitHub Actions** (`.github/workflows/pages.yml`). Each push to `main` rebuilds `landing/` and deploys `site/`.

To redeploy manually: **Actions** → **Deploy site to GitHub Pages** → **Run workflow**.

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Node version error | `nvm use` (reads `.nvmrc`) or install Node 22+ |
| Eval status `aguardando_baseline` | Run `npm run baseline` first |
| Empty `site/edicao.json` | Pre-committed in repo; or regenerate pipeline then rebuild bulletin (see Legacy section) |

---

## Evidence files for judges

| Artifact | Path |
|---|---|
| Submission summary | `SUBMISSION.md` |
| Rubric checklist | `docs/12 - Checklist Rubric.md` |
| Improvement changelog | `docs/04 - Changelog de Melhoria.md` + `CHANGELOG.md` |
| Hot takes / failures | `docs/07 - Hot Takes e Falhas.md` |
| Distribution spec | `docs/13 - Distribuição e Canais.md` |

---

## Verified clean-room run (2026-08-28)

Reproduced from a fresh clone of the local repository into `/tmp/apura-cleanroom`
(no `.env`, no `node_modules`, no copied secrets). Origin: local git clone of this repo.

**Total wall time (install → baseline eval): 6 s**

```
=== node --version ===
v22.23.2
=== npm install ===

added 67 packages, and audited 71 packages in 2s

17 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
=== npm run build ===

> apura@0.1.0 build
> npm run build --workspaces --if-present


> @apura/engine@0.1.0 build
> tsc -p tsconfig.json

=== npm test ===

> apura@0.1.0 test
> vitest run


 RUN  v3.2.7 /private/tmp/apura-cleanroom

 ✓ packages/engine/src/memory/memory.test.ts (8 tests) 11ms
 ✓ packages/engine/src/llm/llm.test.ts (5 tests) 19ms
 ✓ packages/engine/src/ranking/ranking.test.ts (3 tests) 2ms
 ✓ packages/engine/src/classifier/classifier.test.ts (14 tests) 9ms
 ✓ packages/engine/src/classifier/llm-classifier.test.ts (5 tests) 12ms
 ✓ packages/engine/src/similarity/similarity.test.ts (6 tests) 3ms
 ✓ packages/engine/src/validators/validators.test.ts (6 tests) 3ms
 ✓ packages/engine/src/verifier/verifier.test.ts (3 tests) 2ms
 ✓ packages/engine/src/eval/run.test.ts (6 tests) 287ms
 ✓ packages/engine/src/collector/collector.test.ts (1 test) 4ms
 ✓ packages/engine/src/reader/reader.test.ts (8 tests) 565ms
   ✓ segment > golden PDF 2700706_2024-02-29 extracts and segments  538ms

 Test Files  11 passed (11)
      Tests  65 passed (65)
   Start at  17:11:27
   Duration  938ms (transform 375ms, setup 0ms, collect 964ms, tests 919ms, environment 1ms, prepare 832ms)

=== npm run eval -- --holdout ===

> apura@0.1.0 eval
> tsx scripts/eval.ts --holdout

Apura — Eval Harness
────────────────────────────────────────────────
Status              ok
Cases downloaded    20
Gabaritos           20
Cases covered       13
Expected acts       19
Detected acts       20
F1                  0.990
Field accuracy      0.910
Human escalation    5.0% (1/20 acts)
────────────────────────────────────────────────
F1 train            1.000 (5 cases)
F1 holdout          0.987 (15 cases)
  holdout ↓ 2211001_2021-05-05F1=0.800 (3/2 acts)
=== npm run eval -- --baseline-dir data/baseline-llm ===

> apura@0.1.0 eval
> tsx scripts/eval.ts --baseline-dir data/baseline-llm

Apura — Eval Harness
────────────────────────────────────────────────
Status              ok
Cases downloaded    20
Gabaritos           20
Cases covered       18
Expected acts       19
Detected acts       131
F1                  0.447
Field accuracy      0.306
Human escalation    0.0% (0/131 acts)
```

`docs/` contained **20** markdown files after clone (vault snapshot present; no broken submodule).

---

## Legacy Python reference (frozen, not required)

Nothing in the evaluation harness depends on Python or `make`. These commands are kept
for historical reference during the Node migration.

### Prerequisites (legacy only)

| Tool | Version tested | Install |
|---|---|---|
| **uv** | 0.11+ | [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/) |
| **Python** | **3.12+** (installed by uv) | `uv python install 3.12` if needed |

### Legacy commands

```bash
make setup      # uv sync — Python 3.12 (via uv)
make test       # pytest — legacy/python/tests/
make eval       # legacy/python/eval/run.py
make eval HOLDOUT=1
make baseline   # wraps npm run baseline
make boletim    # data/solution/ → site/edicao.json
make distribute # site/edicao.json → dist/ + site/widget/feed.json
make trajetorias
make landing    # build React home → site/landing/
make site       # static edition at http://localhost:8080
```

| Command | Output | Notes |
|---|---|---|
| `make boletim` | `site/edicao.json` | Editorial bulletin fed to the static site |
| `make distribute` | `dist/email/digest.html` | Email digest HTML (preview only) |
| | `dist/whatsapp/*.txt` | WhatsApp share card text per story |
| | `dist/draft/` | Items still under human review |
| | `site/widget/feed.json` | Embeddable widget feed (approved items only) |

`dist/` is gitignored — regenerate with `make distribute` after `make boletim`.

Optional — generate social story cards (requires `make boletim` first):

```bash
uv run python scripts/generate_story_cards.py
# → site/story-cards/*.png (or SVG if Pillow unavailable)
```

Agent trajectories:

```bash
make trajetorias
# → data/trajetorias/*.json
```

Offline mode uses no LLM tokens. With `LLM_API_KEY` set, ambiguous blocks may call
`gpt-4o-mini` (~$0.01–0.05 per gazette edition).
