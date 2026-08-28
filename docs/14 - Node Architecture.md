# Node Architecture — Apura Engine Migration

> **Status:** proposed (ADR-006)  
> **Audience:** engineers, judges (reproducibility)  
> **Supersedes:** `docs/03 - Arquitetura.md` § repo layout (Python-centric) once migration completes.

## Summary

Migrate the Apura pipeline from Python 3.12 to **Node 22 LTS + TypeScript 5.x (strict)**, unify the demo surface into a single React app, and retire the Makefile in favour of npm scripts. Python moves to `legacy/python/` as read-only reference until parity is proven, then archived.

**Invariant boundaries** (from ADR-002, ADR-004, ADR-005) are unchanged: Querido Diário API only, no legal judgment, 3–5 fixed municipalities, offline demo from versioned cases, frozen gabarito, human gate before external distribution.

---

## Toolchain

| Layer | Choice | Rationale |
|---|---|---|
| Runtime | **Node 22 LTS** | Active LTS through 2027; native `fetch`, stable ESM, aligns with React/Vite stack already in `landing/`. |
| Language | **TypeScript 5.x, `strict: true`** | Schema safety replaces pydantic; catches regressions at compile time. |
| Package manager | **pnpm workspaces** | Monorepo with `apps/web` + `packages/engine`; faster installs than npm, strict dependency graph. |
| Test runner | **Vitest** | Native TS, same config surface as Vite; replaces pytest for engine + web unit tests. |
| Schema | **Zod** | Runtime validation + inferred types; 1:1 role of pydantic in Python. |
| PDF text | **pdf-parse** (or `pdfjs-dist` if layout fidelity fails) | Replaces pdfplumber; evaluate on 3–5 municipality samples before locking. |
| HTTP | **native `fetch`** | Replaces `requests`; zero extra dependency. |
| CLI output | **picocolors + custom table** | Replaces rich; eval harness prints F1 table to stdout. |

No Python runtime in the production path after D3. Dev may keep `legacy/python/` for diffing only.

---

## Repository layout

```
hackaton/
├── package.json                 # root scripts, workspace orchestration
├── pnpm-workspace.yaml
├── tsconfig.base.json           # shared strict TS config
│
├── apps/
│   └── web/                     # unified React demo (landing + edition + embed)
│       ├── package.json
│       ├── vite.config.ts
│       ├── index.html
│       ├── public/              # static assets (og-card, story-cards)
│       └── src/
│           ├── main.tsx
│           ├── routes/
│           │   ├── Landing.tsx      # was landing/
│           │   ├── Edition.tsx      # was site/edicao.*
│           │   └── Embed.tsx        # was site/embed.html
│           ├── components/          # Hero, LiveTicker, Proof, …
│           └── lib/
│               └── loadEdicao.ts    # fetch edicao.json
│
├── packages/
│   └── engine/                  # Apura pipeline (was src/apura/)
│       ├── package.json
│       ├── tsconfig.json
│       ├── vitest.config.ts
│       └── src/
│           ├── index.ts
│           ├── collector/       # coletor.py
│           ├── reader/          # leitor.py
│           ├── classifier/      # classificador.py + llm_classifier.py
│           ├── validators/      # validadores.py
│           ├── verifier/        # verificador.py
│           ├── memory/          # memoria.py
│           ├── ranking/         # ranking.py
│           ├── similarity/      # similaridade.py (layer 3, optional)
│           ├── trajectory/      # trajetoria.py
│           ├── pipeline/        # pipeline.py + baseline_runner.py
│           ├── editor/          # editor.py
│           ├── distribution/    # distribuicao.py
│           ├── eval/            # eval/run.py
│           ├── llm/             # llm.py
│           ├── queue/           # fila.py (human-in-the-loop)
│           └── types/           # shared Zod schemas (Act, Edition, Gabarito)
│
├── data/                        # UNCHANGED — do not move or rename
│   ├── cases/                   # PDF + txt + meta (versioned)
│   ├── gabarito/                # manual labels (frozen post-baseline)
│   ├── solution/
│   ├── baseline-llm/
│   ├── fixtures/llm/
│   ├── memoria/
│   └── trajetorias/
│
├── legacy/
│   └── python/                  # read-only reference until parity sign-off
│       ├── pyproject.toml
│       ├── src/apura/           # current Python modules
│       ├── eval/run.py
│       ├── tests/
│       └── scripts/
│
├── scripts/                     # thin Node CLIs invoked by npm scripts
│   ├── pipeline.ts
│   ├── eval.ts
│   ├── download-cases.ts
│   └── select-municipios.ts
│
├── baseline/
│   └── prompt.md                # unchanged — baseline prompt reference
│
└── .env.example                 # APURA_USE_FIXTURES, LLM keys
```

### Build outputs

| Artifact | Producer | Consumer |
|---|---|---|
| `apps/web/dist/` | `pnpm run build:web` | GitHub Pages / static host |
| `data/solution/*.json` | `pnpm run pipeline` | `pnpm run eval` |
| `apps/web/public/edicao.json` | `pnpm run boletim` | Edition + Embed routes |
| `apps/web/public/widget/feed.json` | `pnpm run distribute` | iframe embed |

During migration, outputs may temporarily mirror `site/` paths; D3 removes the old `site/` tree.

---

## Module map (Python → TypeScript)

| Python (`legacy/python/src/apura/`) | TS package (`packages/engine/src/`) | Role |
|---|---|---|
| `coletor.py` | `collector/` | Querido Diário API → download cases to `data/cases/` |
| `leitor.py` | `reader/` | Segment diary into candidate acts (LLM or rules) |
| `classificador.py`, `llm_classifier.py` | `classifier/` | Type acts: dispensa, emergencial, nomeação, … |
| `validadores.py` | `validators/` | Deterministic: CNPJ, dates, values, extract↔body coherence |
| `verificador.py` | `verifier/` | Adversarial pass: literal evidence per field (ADR-004 layer 2) |
| `memoria.py` | `memory/` | Per-municipality notebook: layout quirks, corrected false positives |
| `ranking.py` | `ranking/` | Score and order findings for bulletin |
| `similaridade.py` | `similarity/` | Embedding claim↔snippet similarity (ADR-004 layer 3, optional) |
| `trajetoria.py` | `trajectory/` | Canonical trajectory JSON for demo ticker |
| `pipeline.py`, `baseline_runner.py` | `pipeline/` | Orchestrate stages; offline fixture mode |
| `editor.py` | `editor/` | Generate `edicao.json` journalistic bulletin |
| `distribuicao.py` | `distribution/` | WhatsApp digest, email HTML, widget feed (ADR-005) |
| `fila.py` | `queue/` | Human review queue for low-confidence / high-severity acts |
| `llm.py` | `llm/` | Provider-agnostic client + `data/fixtures/llm/` replay |
| — | `eval/` | F1 vs `data/gabarito/`; field accuracy; holdout split |
| — | `types/` | Zod schemas shared across modules |

### Pipeline flow (unchanged semantics)

```
collector → reader → classifier → validators → verifier → memory → ranking
    → queue (human gate) → editor → distribution
                              ↑
                         eval (offline harness)
```

Validators run **before** LLM-heavy stages where possible (profile invariant: regex is free, tokens are not).

---

## React app: `apps/web/`

Merge three surfaces that today live in separate trees:

| Current | Target route | Notes |
|---|---|---|
| `landing/` (Vite React) | `/` | Hero, LiveTicker, Proof, CTAs |
| `site/edicao.*` + `edicao.json` | `/edition` | Mobile-first bulletin reader |
| `site/embed.html` | `/embed` | Read-only iframe for observatories |
| `site/landing.html` | redirect → `/` | Remove duplicate entry |

**Stack:** React 19, Vite 6, React Router 7, TypeScript strict. Reuse existing components from `landing/src/components/` with minimal visual change (ADR-005 design tokens: lacre `#8B1E2F`, WhatsApp green only on share button).

**i18n:** UI labels EN for judges; diary excerpts remain PT with EN summary layer (ADR-005).

---

## Data contract (frozen)

These paths are **not migrated** — only read/written by path constant:

```
data/cases/{ibge}_{date}.{pdf,txt,meta.json}
data/gabarito/{ibge}_{date}.json
data/fixtures/llm/{hash}.json
```

JSON shapes produced by `editor` and consumed by `eval` must remain compatible with existing gabarito files. Any schema change requires rerunning full eval and updating HOLDOUT documentation.

---

## npm scripts (Makefile replacement)

Root `package.json` scripts:

| Script | Replaces | Action |
|---|---|---|
| `pnpm install` | `make setup` | Install all workspaces |
| `pnpm run pipeline` | `make pipeline` / `make baseline` | Run offline pipeline → `data/solution/` |
| `pnpm run eval` | `make eval` | F1 table vs gabarito (`--holdout` flag) |
| `pnpm run eval:holdout` | `make eval HOLDOUT=1` | Holdout split only |
| `pnpm run boletim` | `make boletim` | Generate edition JSON |
| `pnpm run distribute` | `make distribute` | Widget feed + digest artifacts |
| `pnpm run dev` | `make site` + `make landing` | Vite dev server for `apps/web` |
| `pnpm run build` | — | Build engine + web for production |
| `pnpm run test` | `make test` | Vitest across `packages/engine` |
| `pnpm run download-cases` | `make download-cases` | Fetch cases from QD API |
| `pnpm run municipios` | `make municipios` | Municipality selection helper |
| `pnpm run trajetorias` | `make trajetorias` | Regenerate trajectory fixtures |

Quality gate (unchanged intent, new commands):

```bash
pnpm run test    # deterministic validators + unit tests
pnpm run eval    # F1 vs gabarito — must pass before card close
```

---

## Migration phases (3 production days)

### D1 — Foundation + deterministic core

**Goal:** Monorepo boots; validators and eval harness reach parity with Python on deterministic paths.

| Task | Done when |
|---|---|
| Scaffold pnpm workspace, TS strict, Node 22 pin (`.nvmrc`) | `pnpm install` succeeds |
| Move Python tree → `legacy/python/` | `src/apura/` gone from root; Python eval still runnable from legacy path |
| Port `validators/` + Zod types | Vitest green; CNPJ/date/value tests match Python |
| Port `eval/` harness | Same F1 numbers as `legacy/python/eval/run.py` on baseline JSON |
| Root npm scripts: `test`, `eval`, `pipeline` (stub pipeline OK) | Makefile targets documented as deprecated |

**Exit gate:** `pnpm run test && pnpm run eval` passes; F1 on existing baseline output ≥ Python reference.

### D2 — LLM pipeline + engine parity

**Goal:** Full pipeline in TypeScript; fixture mode; F1 ≥ current Python production scores on train split.

| Task | Done when |
|---|---|
| Port `llm/` with `APURA_USE_FIXTURES=1` replay | Zero-network CI path works |
| Port `reader`, `classifier`, `verifier`, `memory`, `ranking`, `pipeline` | Offline pipeline produces baseline JSON |
| Port `similarity/` (optional flag) | Layer 3 behind env var, default off |
| Parity test: run Python + Node on same 7 train cases | ΔF1 ≤ 0.02 (document deltas in changelog) |
| Port `collector/` + `download-cases` script | Can refresh cases when API available |

**Exit gate:** `pnpm run pipeline && pnpm run eval` beats ADR-003 baseline (F1 > 0.556 on train); 21+ Vitest tests green.

### D3 — Web unification + distribution + cutover

**Goal:** Single React app replaces `landing/` + `site/`; Makefile deleted; demo fully offline.

| Task | Done when |
|---|---|
| Create `apps/web/`; migrate landing components | `/` renders current landing |
| Port edition + embed routes | `/edition`, `/embed` match current `site/` behaviour |
| Port `editor/` + `distribution/` + `queue/` | `pnpm run boletim && pnpm run distribute` produce artifacts |
| Wire `trajetoria/` for LiveTicker | Ticker loads from canonical JSON |
| GitHub Pages workflow targets `apps/web/dist` | Deploy succeeds |
| Remove root `Makefile`, `landing/`, `site/` | README documents npm scripts only |
| Run holdout eval | Document score in `docs/04 - Changelog de Melhoria.md` |

**Exit gate:** Full demo offline from `pnpm run build && pnpm run preview`; holdout eval recorded; no Python in CI path.

---

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| PDF text extraction differs from pdfplumber | Golden-file test on 3 fixed PDFs; compare segment counts before merging reader |
| F1 regression during port | Daily parity run Python vs Node; block D2 exit on train split |
| Monorepo complexity | Only two workspaces (`engine`, `web`); no premature package splitting |
| Embedding layer (similarity) heavy in Node | Keep behind optional flag; default off; evaluate `@xenova/transformers` vs API |
| Gabarito schema drift | Zod `.strict()` on I/O; eval fails loudly on unknown fields |

---

## Revisit triggers

Reopen ADR-006 when:

- F1 on holdout drops > 5 pp vs Python legacy after D3 sign-off
- PDF parser swap required for > 1 municipality case
- Second consumer needs the engine as a published npm package (would split `packages/engine` API surface)

---

## Related documents

- [[03 - Arquitetura]] — agent pipeline semantics (still authoritative for *behaviour*)
- [[13 - Distribuição e Canais]] — distribution scope (ADR-005)
- `.squad/decisions.md` ADR-006 — decision record
- `.squad/profile.md` — update stack row after D3 cutover
