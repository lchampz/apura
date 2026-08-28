# Apura — Hackathon Submission Summary

**Project:** Apura (`apura.ai`)  
**Track:** micro1 Agentic Workflows Hackathon  
**Language:** This document is in English for international judges. Source gazette text remains Portuguese (Brazil).

---

## One-line pitch

An agent-journalist that reads municipal official gazettes daily and produces a **verified, citable bulletin** — every claim backed by a literal excerpt, PDF link, and calibrated confidence — for **2,504 Brazilian municipalities** with no local press.

---

## Problem & User Value (15 pts)

| Rubric item | How Apura addresses it |
|---|---|
| Specific user | Social observatories, regional journalists, city councillors without newsroom support |
| Concrete bottleneck | Legal acts (procurement waivers, emergency contracts, appointments) hide in chaotic daily PDFs nobody reads |
| Value in numbers | **2,504** news deserts (45% of Brazilian municipalities); **20.66M** people (Atlas da Notícia, 7th ed., Jul 2025) |
| Significant problem | Brazilian public data + documented democratic deficit — not a generic LLM wrapper |
| Human approval gate | Items with low confidence or high severity stay in **"Under review"** queue until a human approves sharing |

**Mobile-first insight:** audiences in news deserts consume on phones (WhatsApp, email, NGO widgets) — not newspaper homepages. Distribution channels are first-class, not an afterthought.

---

## Agent Solution & Engineering (30 pts)

| Capability | Implementation | Why it exists |
|---|---|---|
| Tools | Querido Diário API collector + deterministic validators (CNPJ, dates, amounts) | Catches structured errors before spending tokens |
| Verification | Adversarial checker — every extracted field requires literal gazette excerpt | Prevents hallucinated claims in a legal context |
| Memory | Per-municipality JSON notebook (`data/memoria/{ibge}.json`) wired after verifier | Filters known FPs (e.g. fiscal designations in Teresina); layout hints per city |
| Orchestration | Separate roles: reader → classifier → validator → verifier → editor → human queue | Each step maps to an observable failure mode |
| Hybrid LLM | Rules on volume; cheap model only on ambiguous blocks | FinOps + measurably better than prompt-only baseline |
| Trajectories | Exported JSON: prompt → actions → feedback → result | Full agent trace for reproducibility |

Architecture detail: `docs/03 - Arquitetura.md` (Obsidian vault submodule).

### Component ablation (2026-08-28)

Offline leave-one-out — `APURA_ABLATE=<component>` or `npm run ablation`. Baseline: F1 **0.990** / holdout **0.987** / field acc **0.910** / escalation **5.0%**. Evidence: `data/ablation/results.json`.

| Component off | F1 | Δ F1 | Field acc | Escalation | What breaks without it |
|---|---:|---:|---:|---:|---|
| republication | 0.907 | -0.083 | 0.910 | 4.0% | Prior-year portarias republicated in current diary counted as new acts (Batalha 2024-03-11) |
| ranking | 0.968 | -0.022 | 0.910 | 4.2% | Dense capital gazettes over-detect; Teresina precision collapses (top-3 cap off) |
| validators *(no F1 impact)* | 0.990 | 0.000 | 0.910 | 5.0% | Invalid CNPJ digits may survive; field accuracy on structured fields drops |
| verifier | 0.990 | 0.000 | 0.910 | 0.0% | Acts without literal gazette evidence may publish; grounding gate removed |
| memory *(no F1 impact)* | 0.990 | 0.000 | 0.910 | 5.0% | Per-municipality FP patterns return; Teresina fiscal designations and known noise |
| similarity | 0.990 | 0.000 | 0.910 | 0.0% | Claim↔evidence TF-IDF no longer flags low-similarity acts for human review |

**Ablation caveat:** With only **19** expected acts across 20 cases, Δ F1 = 0.000 is ambiguous — it may mean a component has no effect *or* that the frozen corpus never exercises it. Ablation clearly separates high-impact stages (**republication**, **ranking**) from the rest, but cannot distinguish those two readings for validators, memory, verifier, and similarity. **Verifier** and **similarity** nonetheless account for **100%** of human escalation (**5.0% → 0.0%** when disabled): they do not improve act detection; they produce calibrated uncertainty (self-knowledge of when to escalate).

Each capability row above maps to a measured effect: **republication** and **ranking** are load-bearing for F1; **verifier** / **similarity** load-bearing for human escalation; **validators** / **memory** are retained for structured integrity and live-municipality safety despite null F1 on the frozen eval set.

---

## End to End Quality (20 pts)

| Deliverable | Evidence |
|---|---|
| Landing page | React app (`landing/` → `site/landing/`) — hero stats (2,504 deserts / 20.7M people), lazy-loaded live ticker with skeleton state, social proof strip, CTA to edition; served at `/landing/` on Pages |
| Mobile-first polish | Visual pass at **320px**: CSS entrance animations, card hierarchy, filter transitions, sticky WhatsApp share bar on edition; landing JS **~63 KB gzip** (`site/landing/assets/index-*.js`) |
| Human-grade bulletin | `npm run boletim` → `site/edicao.json`; editorial tone, not raw LLM dump |
| Evidence-linked claims | Each card: literal PT excerpt + PDF URL + confidence badge |
| Calibrated confidence | High / medium / low badges; low + severe → human queue |
| Polished site | Static edition at `site/` — masthead, typography per design spec; embed sample at `site/embed.html` |
| Municipality filter | Client-side `<select>` filters feed without reload; `?city=<ibge>` deep link (e.g. `index.html?city=2700904`) |
| Story cards (social) | Versioned PNGs in `site/story-cards/` (1080×1920; regenerate with `python tools/generate_story_cards.py`) |

**Distribution (R2b):** WhatsApp share (OG preview + `wa.me` pre-fill, no auto-send), email digest HTML, embeddable widget for observatory sites. See README § Distribution and `docs/13 - Distribuição e Canais.md`.

```bash
npm run boletim      # generate site/edicao.json from data/solution/
npm run distribute   # export WhatsApp cards, email digest, widget feed
cd landing && npm ci && npm run build && cd ..
cd site && python3 -m http.server 8080   # preview landing + edition + embed
```

| Channel | Output path |
|---|---|
| **Email digest** (HTML) | `dist/email/digest.html` |
| **Widget feed** (approved only) | `site/widget/feed.json` |
| **WhatsApp card text** | `dist/whatsapp/{story_id}.txt` |
| **Draft queue** (under review) | `dist/draft/` |
| **Embed sample page** | `site/embed.html` |

Share buttons stay disabled until items leave the **Under review** queue (`em_apuracao` / `human_approved: false`).

---

## Measured Improvement (15 pts)

### Before / after (20 versioned cases, same ground truth)

**Denominators:** 20 gazette editions versioned in `data/cases/`; solution eval covers **13** cases with **19** expected acts (20 detected). Baseline eval covers **18** cases with the same **19** expected acts (**131** detected — low precision, not lack of model capacity).

Both sides: **claude-opus-5**, same 20 cases, same `data/gabarito/`, same eval harness (`npm run eval`).

| Metric | Baseline (single prompt) | Solution (Caminho B) | Notes |
|---|---|---|---|
| **F1 (act detection)** | **0.447** | **0.990** | Δ **+0.543** · `data/baseline-llm/` vs `data/solution/` |
| **Field accuracy** | **0.306** | **0.910** | Hybrid pipeline + verifier |
| **Acts detected / expected** | **131 / 19** | **20 / 19** | Baseline over-detects; pipeline caps + ranks |
| **F1 train** | — | **1.000** (5 cases) | Tuning partition only |
| **F1 holdout (defended)** | — | **0.879** (15 cases) | Pre-tuning, clean — number we defend |
| **F1 holdout (informative)** | — | **0.987** (15 cases) | Post-tuning — holdout became tuning set; see below |
| **Human escalation** | **0.0%** (0/131 acts) | **5.0%** (1/20 acts) | Low similarity / severity → review queue |
| **Silence (empty GT days)** | **7** editions · **7** false alarms · **29%** correct silence (2/7) | **7** editions · **0** false alarms · **100%** correct silence (7/7) | Routine gazette days with no relevant act — not inventing news |
| **Test suite** | — | **67 passed** | Vitest — validators, ranking, memoria, eval harness |
| **Baseline run cost** | **$2.75** (257k in / 58k out) | — | 0 parse failures |

Holdout split: `data/gabarito/HOLDOUT.md` (5 train + 15 holdout = 20 versioned cases).

**Holdout methodology:** Tuning heuristics while looking at holdout cases turns that partition into a tuning set. The defended holdout F1 is **0.879** (pre-tuning). Post-tuning holdout **0.987** is reported for transparency only. See `data/gabarito/HOLDOUT.md` § **Contaminação declarada (R3)**.

**Baseline:** single prompt on claude-opus-5 — stored in `data/baseline-llm/` and `baseline/prompt.md`. Solution output: `data/solution/`.

**Removed iteration:** republication filter experiment documented in `docs/07 - Hot Takes e Falhas.md` (4 FPs on re-published retirements → temporal filter added).

### Verified eval output (2026-08-28)

```bash
npm test
npm run eval -- --holdout
npm run eval -- --baseline-dir data/baseline-llm
```

```
> apura@0.1.0 test
> vitest run

 RUN  v3.2.7 /Users/victor/Documents/dev/hackaton

 ✓ packages/engine/src/validators/validators.test.ts (6 tests) 4ms
 ✓ packages/engine/src/memory/memory.test.ts (8 tests) 24ms
 ✓ packages/engine/src/llm/llm.test.ts (5 tests) 11ms
 ✓ packages/engine/src/classifier/classifier.test.ts (14 tests) 11ms
 ✓ packages/engine/src/classifier/llm-classifier.test.ts (5 tests) 17ms
 ✓ packages/engine/src/eval/run.test.ts (8 tests) 159ms
 ✓ packages/engine/src/collector/collector.test.ts (1 test) 4ms
 ✓ packages/engine/src/verifier/verifier.test.ts (3 tests) 2ms
 ✓ packages/engine/src/similarity/similarity.test.ts (6 tests) 3ms
 ✓ packages/engine/src/ranking/ranking.test.ts (3 tests) 2ms
 ✓ packages/engine/src/reader/reader.test.ts (8 tests) 707ms
   ✓ segment > golden PDF 2700706_2024-02-29 extracts and segments  696ms

 Test Files  11 passed (11)
      Tests  67 passed (67)
   Start at  17:05:08
   Duration  1.07s (transform 316ms, setup 0ms, collect 784ms, tests 944ms, environment 4ms, prepare 797ms)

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
Empty-gab cases       7
FP acts (empty days)  0
Correct silence rate  1.000 (7/7)
────────────────────────────────────────────────
F1 train            1.000 (5 cases)
F1 holdout          0.987 (15 cases)
  holdout ↓ 2211001_2021-05-05F1=0.800 (3/2 acts)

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
Empty-gab cases       7
FP acts (empty days)  7
Correct silence rate  0.286 (2/7)
```

**Caminho B** (ranking + Teresina filters): defended holdout **0.879**; post-tuning holdout **0.987** (contaminated, informative). Global F1 **0.909 → 0.990**. Residual plateau: `2211001_2021-05-05` F1=0.800 — editorial subset vs top-3 cap; documented in `docs/07 - Hot Takes e Falhas.md`.

---

## Reproducibility (15 pts)

Full step-by-step guide: **`REPRODUCTION.md`**

```bash
git clone https://github.com/lchampz/apura.git hackaton
cd hackaton
npm install && npm run build
npm test
npm run eval -- --holdout
npm run baseline && npm run boletim && npm run distribute
cd landing && npm ci && npm run build && cd ..
cd site && python3 -m http.server 8080
```

| Item | Location |
|---|---|
| Versioned public data | `data/cases/` (CC-BY Querido Diário) |
| Ground truth | `data/gabarito/` |
| Pinned deps | `package.json` + `package-lock.json` (Node 22) |
| No secrets in repo | `.env` gitignored; offline mode needs no API key |
| Runtime / cost | ~1–2 min local; $0 offline (see `REPRODUCTION.md`) |

---

## Hot Take / Insights (5 pts)

**1. What happened.** The project wrote in `data/gabarito/HOLDOUT.md` that heuristics may only be tuned on **train** cases. Commit `45a9bf6` ("Melhora holdout Teresina com ranking fiscal e filtros genéricos") adjusted ranking and filters for Teresina (`2211001_*`) — which is **holdout**. Holdout F1 rose from **0.879** to **0.987** and was reported as a win.

**2. Why it went unnoticed at the time.** Changes were labeled "generic" (fiscal score, dense-gazette cap, decree filters). Teresina was the visible bottleneck; metrics improved exactly on the cases the patch targeted. Train stayed at 1.000, reinforcing a real-gain narrative. The holdout rule lived in the same repo, but the dev loop iterated while watching Teresina results without flagging prohibited tuning.

**3. How it was caught.** Pre-submission audit (`docs/15 - Auditoria Pré-Submissão.md`, 2026-08-28): cross-referenced `45a9bf6` against the holdout list in `HOLDOUT.md`. Teresina is in the R1 expansion (7 cases, all holdout). The +0.108 showed up only on the holdout the patch aimed at — not on train.

**4. The honest number.** **Holdout F1 = 0.879** — measured before tuning on Teresina. **0.987** remains reported alongside, labeled **contaminated**: it measures fit to those holdout cases, not generalization. Pre-patch global F1: **0.909**.

**5. Process rule derived.** `AGENTS.md` § measurement golden rule: if a change improves holdout, that is **not a win** — it is a contamination signal, and must be declared, not celebrated. The "Contaminação declarada" section in `HOLDOUT.md` exists so the error is not erased with the inflated score.

**6. Supporting evidence — strong baseline is not enough.** Fair baseline: single prompt on **claude-opus-5** (same strong model as the solution), same 20 cases and gabarito. Result: **131 acts detected** where **19 mattered** — F1 **0.447**, field accuracy **0.306**. A better model does not solve this problem. The bottleneck is missing **criteria** — what separates 19 from 131 is filtering, verification, and escalation architecture, not model size.

Detail: `docs/07 - Hot Takes e Falhas.md`.

---

## Required deliverables checklist

Hackathon rubric requires **four** items (`docs/01 - Briefing e Rubric.md`). Bonus infra rows included for submission completeness.

| # | Deliverable (rubric) | Status | Path / evidence |
|---|---|---|---|
| 1 | **Full code + Improvement Changelog** | ✅ Ready | Repo root `packages/engine/`, `scripts/` · **`CHANGELOG.md`** (EN, F1 0.447→0.990) · live draft `docs/04 - Changelog de Melhoria.md` |
| 2 | **Reproduction guide** | ✅ Ready | **`REPRODUCTION.md`** · README § Reproduction · `npm install && npm test && npm run eval -- --holdout` |
| 3 | **Video ≤ 5 min** | 🟡 Script ready; upload pending | Shot list **`VIDEO.md`** · narration + timestamps `docs/10 - Roteiro do Vídeo.md` · _add hosted URL to README after upload_ |
| 4 | **Agent trajectories** (all agents) | ✅ Ready | **`data/trajetorias/README.md`** · 5 canonical JSON (`*_canonical.json`) · regenerate `npm run trajetorias` |
| — | GitHub Pages demo (bonus) | ✅ Live | https://lchampz.github.io/apura/ · workflow `.github/workflows/pages.yml` |
| — | Obsidian vault (bonus) | ✅ Ready | Submodule **`docs/`** · index `docs/00 - Índice.md` |

**Deliverables 1–4 complete in-repo:** yes (video file/link is the only external gate).

---

## Scope boundaries (explicit)

- No custom crawler — Querido Diário API only
- No legal judgment — report with evidence; human decides
- 5–7 fixed municipalities — not "all of Brazil"
- No auto-send to WhatsApp/email — human approves before share actions enable
- Demo works offline with versioned cases

---

## Links

| Resource | Path |
|---|---|
| Main README (English) | `README.md` |
| Reproduction guide | `REPRODUCTION.md` |
| Distribution spec | `docs/13 - Distribuição e Canais.md` |
| Rubric checklist | `docs/12 - Checklist Rubric.md` |
| Design spec | `docs/11 - Design da Edição Digital.md` |
| ADR log | `.squad/decisions.md` |
