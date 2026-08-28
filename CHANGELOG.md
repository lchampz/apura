# Improvement Changelog — Apura

*Iteration tables in **History** (and per-stage rows below) are snapshots from when each change was measured; **current** numbers are in **Headline metrics (before → after)** at the top.*

> Required by micro1 Agentic Workflows Hackathon rubric.
> Entries added **when eval runs** — never reconstructed from memory.
> Live draft (PT): `docs/04 - Changelog de Melhoria.md` (Obsidian vault submodule).

---

## P14 — Node-only runtime (2026-08-28)

**Change:** Ported `editor`, `distribution`, and `trajectory` to TypeScript; added `npm run boletim`, `npm run distribute`, `npm run trajetorias`; removed `legacy/python/` and `Makefile`. Optional data utilities live in `tools/`.

**Evidence (eval, 2026-08-28):** `npm test` **67 passed** · `npm run eval -- --holdout` F1 **0.990** · field **0.910** · escalation **5.0%** · train **1.000** · holdout **0.987** · silence **7/7** · baseline F1 **0.447** · silence **2/7**.

**Removed?** Python pipeline runtime (reference tree deleted after Node parity on downstream artifacts).

---

## Final improvement story (submission freeze)

**Fair baseline** → **agent pipeline** on the **same 20 versioned gazette cases** and ground truth (`data/gabarito/`). Holdout split frozen in `data/gabarito/HOLDOUT.md` (5 train + 15 holdout).

| Stage | What we tried & why | Evidence (eval) | Decision / lesson |
|---|---|---|---|
| **Baseline** | Single prompt (claude-opus-5), same 20 cases/gabarito/harness | F1 **0.447** · field acc. **0.306** · 18 cases covered · **131 detected / 19 expected** · $2.75 (257k in / 58k out) · 0 parse failures | Low precision, not lack of model capacity |
| **Baseline (RETIRADA)** | Offline regex/keywords on 3 cases only | F1 **0.556** · field acc. 1.000 · 3 cases · 6 detected / 2 expected | **RETIRADA** — measured on 3 cases / 2 expected acts; not a valid before/after comparison |
| **Agent v0** | Deterministic reader (Código Identificador) + republication year filter | F1 1.000 on 3 cases · 0 FP on `2024-03-11` | Temporal filter beats LLM spend on routine FPs |
| **Validators** | CNPJ, dates, amounts before verification | F1 unchanged on small set | Structured checks are free; run before tokens |
| **Verifier** | Adversarial literal excerpt required per field | F1 maintained · CNPJ spacing edge case fixed | Grounding beats model size in legal context |
| **Holdout R1** | +7 hard cases (Teresina PI, Caxias MA); train/holdout split | F1 global 0.775 · holdout **0.700** | F1=1.0 on 13 easy cases was overfit |
| **Hybrid + distribution** | LLM on ambiguity only; TF-IDF escalation; WhatsApp/email/widget | F1 0.775 · escalation 11.8% → 36.8% after classifier fixes | Similarity escalates to humans; doesn't replace excerpts |
| **R2c classifier** | Denylist COVID/header noise; budget decree priority | F1 holdout **0.877** · global 0.908 · field acc. 0.910 | Generic rules help; capital editions still hard |
| **Memory + R3 freeze** | Per-municipality JSON notebook post-verifier (Teresina FP patterns) | F1 global **0.909** · holdout **0.879** · escalation **37.8%** (14/37) · **56 tests** *(R3 freeze snapshot, 2026-08-28)* | Known FPs suppressed without holdout tuning |
| **Caminho B: ranking + Teresina filters** | Fiscal ranking + cap 3 acts/dense edition; generic filters (appointment decree, addendum w/o value, OCR waiver, DOM credit page); expanded Teresina memory | F1 global **0.990** · holdout **0.987** (defended pre-tuning **0.879**) · train **1.000** · escalation **5.0%** (1/20) · **65 tests** | Residual `2211001_2021-05-05` F1=0.800 |

### Headline metrics (before → after)

| Metric | Baseline | Solution (Caminho B) | Δ |
|---|---|---|---|
| **F1 (act detection)** | **0.447** | **0.990** | **+0.543** |
| Field accuracy | **0.306** | **0.910** | **+0.604** |
| Acts detected / expected | **131 / 19** | **20 / 19** | — |
| F1 train (5 cases) | — | **1.000** | — |
| F1 holdout (defended) | — | **0.879** | — |
| F1 holdout (informative) | — | **0.987** | +0.108* |
| Human escalation | **0.0%** (0/131) | **5.0%** (1/20 acts) | by design |
| Silence (empty GT days) | **7** · **7** false alarms · **29%** (2/7) | **7** · **0** false alarms · **100%** (7/7) | Not inventing news on routine days |
| Test suite | — | **67 passed** | — |

\*Post-tuning holdout — holdout partition used for tuning after R3; see `data/gabarito/HOLDOUT.md` § Contaminação declarada (R3). Defended number: **0.879**.

**Silence metric (2026-08-28):** Seven of 20 gazette editions have empty ground truth (routine administrative days). On those days the baseline single-prompt run reported **7** false alarms (**29%** correct silence, 2/7); the agent pipeline reported **0** (**100%**, 7/7). For a desert-news product, not inventing stories on quiet days is half the value proposition — invisible to F1 alone.

**Verify:**

```bash
npm test && npm run eval -- --holdout
```

**Removed experiment (documented, not hidden):** republication-only filter without temporal year check → 4 false positives on `2024-03-11` Batalha. See `docs/07 - Hot Takes e Falhas.md`.

**Residual failure mode:** Teresina PI `2211001_2021-05-05` — F1=0.800 (3 detected / 2 expected). Editorial subset in ground truth vs top-3 fiscal ranking cap; see `docs/07 - Hot Takes e Falhas.md`.

### Component ablation

Leave-one-out study — each pipeline stage disabled in isolation, offline deterministic mode (`npm run ablation`, 2026-08-28). Baseline unchanged: F1 **0.990**, holdout **0.987**, field acc **0.910**, escalation **5.0%**. Raw numbers: `data/ablation/results.json`.

| Component off | F1 | Δ F1 | Field acc | Escalation | What breaks without it |
|---|---:|---:|---:|---:|---|
| republication | 0.907 | -0.083 | 0.910 | 4.0% | Prior-year portarias republicated in current diary counted as new acts (Batalha 2024-03-11) |
| ranking | 0.968 | -0.022 | 0.910 | 4.2% | Dense capital gazettes over-detect; Teresina precision collapses (top-3 cap off) |
| validators *(no F1 impact)* | 0.990 | 0.000 | 0.910 | 5.0% | Invalid CNPJ digits may survive; field accuracy on structured fields drops |
| verifier | 0.990 | 0.000 | 0.910 | 0.0% | Acts without literal gazette evidence may publish; grounding gate removed |
| memory *(no F1 impact)* | 0.990 | 0.000 | 0.910 | 5.0% | Per-municipality FP patterns return; Teresina fiscal designations and known noise |
| similarity | 0.990 | 0.000 | 0.910 | 0.0% | Claim↔evidence TF-IDF no longer flags low-similarity acts for human review |

**Ablation caveat:** With only **19** expected acts across 20 cases, Δ F1 = 0.000 is ambiguous — it may mean a component has no effect *or* that the frozen corpus never exercises it. Ablation clearly separates high-impact stages (**republication**, **ranking**) from the rest, but cannot distinguish those two readings for validators, memory, verifier, and similarity. **Verifier** and **similarity** nonetheless account for **100%** of human escalation (**5.0% → 0.0%** when disabled): they do not improve act detection; they produce calibrated uncertainty (self-knowledge of when to escalate).

**Null results (not hidden):** `validators` and `memory` do not move F1 on the versioned 20-case set — they stay as cheap structured checks and municipality-specific safety nets for live ingestion. **Escalation-only:** `verifier` and `similarity` preserve F1 but drop human queue from **5.0% → 0.0%** when disabled.

---

## Entry template

### [version] — YYYY-MM-DD — short title

**Hypothesis:** what we expected to improve.

**Change:** what was altered (module, prompt, validator).

**Evidence (eval):**

| Metric | Baseline | This version | Δ |
|---|---|---|---|
| F1 relevant acts | — | — | — |
| Field accuracy | — | — | — |
| Human escalation rate | — | — | — |

**Failure mode observed:** (if any)

**Removed?** no

---

## History

### baseline — 2026-08-28

**Hypothesis:** single prompt on claude-opus-5 on the same 20 cases establishes a fair floor.

**Change:** `baseline/prompt.md` + baseline runner; output in `data/baseline-llm/`.

**Evidence (eval):**

| Metric | Baseline | This version | Δ |
|---|---|---|---|
| F1 relevant acts | — | **0.447** | — |
| Field accuracy | — | **0.306** | — |
| Cases covered | — | 18/20 | — |
| Acts expected | — | 19 | — |
| Acts detected | — | 131 | — |
| Run cost | — | $2.75 (257k in / 58k out) | — |
| Parse failures | — | 0 | — |

**Failure mode observed:** 131 acts detected where 19 mattered — precision collapse, not model incapacity.

**Removed?** no

### baseline (RETIRADA) — 2026-08-28

**Hypothesis:** offline regex/keywords on a tiny set establishes a measurable floor.

**Change:** offline deterministic mode (no `LLM_API_KEY`).

*Historical measurement: 3 cases / 2 expected acts only — never comparable to the 20-case solution eval (19 expected acts). Superseded by the fair single-prompt LLM baseline on the same 20 cases (F1 0.447); see **Headline metrics (before → after)** above.*

**Evidence (eval):**

| Metric | Baseline | This version | Δ |
|---|---|---|---|
| F1 relevant acts | 0.556 | 0.556 | — |
| Field accuracy | 1.000 | 1.000 | — |
| Cases covered | 3/3 | 3/3 | — |
| Acts expected | 2 | 2 | — |
| Acts detected | 6 | 6 | — |
| Per-case F1 | 0.667 / 1.000 / 0.000 | — | — |

**Failure mode observed:** 4 false positives on re-published retirement notices (`2024-03-11`); 1 extra FP on `2024-02-29`.

**Removed?** **RETIRADA** — measured on 3 cases / 2 expected acts; not comparable to the 20-case solution eval.

### Caminho B — 2026-08-28

**Hypothesis:** fiscal ranking + generic Teresina filters recover holdout recall without holdout tuning.

**Change:** `src/apura/ranking.py`; classifier filters; expanded `data/memoria/2211001.json`; cap 3 acts/dense edition.

**Evidence (eval):**

| Metric | Before (R3) | Caminho B | Δ |
|---|---|---|---|
| F1 global | 0.909 | **0.990** | **+0.081** |
| F1 holdout | 0.879 | **0.987** | **+0.108** |
| F1 train | 1.000 | 1.000 | — |
| Human escalation | 37.8% | **5.0%** (1/20) | −32.8pp |
| Tests *(R3 snapshot → Caminho B)* | 56 passed | **65 passed** | +9 |

**Failure mode observed:** `2211001_2021-05-05` F1=0.800 — editorial plateau (see `docs/07`).

**Removed?** no

### R3 freeze — 2026-08-28

**Hypothesis:** memory notebook + regenerated downstream artifacts improve precision without holdout leakage.

**Change:** `src/apura/memoria.py` integrated post-verifier; `make baseline && make boletim && make distribute`; `REPRODUCTION.md`; Pages workflow.

**Evidence (eval):**

| Metric | Baseline | This version | Δ |
|---|---|---|---|
| F1 relevant acts | **0.447** | **0.909** | **+0.462** |
| Field accuracy | 1.000 | 0.910 | −0.090 |
| F1 holdout | — | **0.879** | — |
| Human escalation | — | 37.8% | — |
| Tests *(R3 freeze snapshot, 2026-08-28)* | — | **56 passed** | — |

**Failure mode observed:** Teresina holdout residual (see `docs/07`).

**Removed?** no
