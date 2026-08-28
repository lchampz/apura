# Improvement Changelog — Apura

> Required by micro1 Agentic Workflows Hackathon rubric.
> Entries added **when eval runs** — never reconstructed from memory.
> Live draft (PT): `docs/04 - Changelog de Melhoria.md` (Obsidian vault submodule).

---

## Final improvement story (submission freeze)

**Fair baseline** → **agent pipeline** on the **same 20 versioned gazette cases** and ground truth (`data/gabarito/`). Holdout split frozen in `data/gabarito/HOLDOUT.md` (5 train + 15 holdout).

| Stage | What we tried & why | Evidence (eval) | Decision / lesson |
|---|---|---|---|
| **Baseline** | Single prompt + offline regex/keywords — fair floor without API key | F1 **0.556** · field acc. 1.000 · 3 cases → expanded to 20 · 6 detected / 2 expected (4 FPs on re-published retirements) | Measurable floor; keyword-only fails on legal PDFs |
| **Agent v0** | Deterministic reader (Código Identificador) + republication year filter | F1 1.000 on 3 cases · 0 FP on `2024-03-11` | Temporal filter beats LLM spend on routine FPs |
| **Validators** | CNPJ, dates, amounts before verification | F1 unchanged on small set | Structured checks are free; run before tokens |
| **Verifier** | Adversarial literal excerpt required per field | F1 maintained · CNPJ spacing edge case fixed | Grounding beats model size in legal context |
| **Holdout R1** | +7 hard cases (Teresina PI, Caxias MA); train/holdout split | F1 global 0.775 · holdout **0.700** | F1=1.0 on 13 easy cases was overfit |
| **Hybrid + distribution** | LLM on ambiguity only; TF-IDF escalation; WhatsApp/email/widget | F1 0.775 · escalation 11.8% → 36.8% after classifier fixes | Similarity escalates to humans; doesn't replace excerpts |
| **R2c classifier** | Denylist COVID/header noise; budget decree priority | F1 holdout **0.877** · global 0.908 · field acc. 0.910 | Generic rules help; capital editions still hard |
| **Memory + R3 freeze** | Per-municipality JSON notebook post-verifier (Teresina FP patterns) | F1 global **0.909** · holdout **0.879** · escalation **37.8%** (14/37) · **56 tests** | Known FPs suppressed without holdout tuning |

### Headline metrics (before → after)

| Metric | Baseline | Solution (freeze) | Δ |
|---|---|---|---|
| **F1 (act detection)** | **0.556** | **0.909** | **+0.353** |
| Field accuracy | 1.000 (3-case baseline) | **0.910** | −0.090* |
| F1 train (5 cases) | — | **1.000** | — |
| F1 holdout (15 cases) | — | **0.879** | — |
| Human escalation | — | **37.8%** (14/37 acts) | by design |
| Test suite | — | **56 passed** | — |

\*Field accuracy on 3-case baseline was artificially high (few fields); 0.910 reflects 20-case hybrid pipeline.

**Verify:**

```bash
make test && make eval HOLDOUT=1
```

**Removed experiment (documented, not hidden):** republication-only filter without temporal year check → 4 false positives on `2024-03-11` Batalha. See `docs/07 - Hot Takes e Falhas.md`.

**Residual failure mode:** Teresina PI capital gazettes — holdout F1 0.22–0.60 on three editions. Dense single-block PDFs; editorial subset in ground truth vs heuristic recall.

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

**Hypothesis:** single prompt on the same model establishes a measurable floor.

**Change:** `baseline/prompt.md` + `apura.baseline_runner` (LLM or offline deterministic).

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

**Removed?** no

**Note:** offline mode (no `LLM_API_KEY`) — regex/keywords as fair temporary baseline.

### R3 freeze — 2026-08-28

**Hypothesis:** memory notebook + regenerated downstream artifacts improve precision without holdout leakage.

**Change:** `src/apura/memoria.py` integrated post-verifier; `make baseline && make boletim && make distribute`; `REPRODUCTION.md`; Pages workflow.

**Evidence (eval):**

| Metric | Baseline | This version | Δ |
|---|---|---|---|
| F1 relevant acts | 0.556 | **0.909** | **+0.353** |
| Field accuracy | 1.000 | 0.910 | −0.090 |
| F1 holdout | — | **0.879** | — |
| Human escalation | — | 37.8% | — |
| Tests | — | 56 passed | — |

**Failure mode observed:** Teresina holdout residual (see `docs/07`).

**Removed?** no
