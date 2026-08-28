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

---

## End to End Quality (20 pts)

| Deliverable | Evidence |
|---|---|
| Landing page | React app (`landing/` → `site/landing/`) — hero stats (2,504 deserts / 20.7M people), lazy-loaded live ticker with skeleton state, social proof strip, CTA to edition; served at `/landing/` on Pages |
| Mobile-first polish | Visual pass at **320px**: CSS entrance animations, card hierarchy, filter transitions, sticky WhatsApp share bar on edition; landing JS **~63 KB gzip** (`site/landing/assets/index-*.js`) |
| Human-grade bulletin | `make boletim` → `site/edicao.json`; editorial tone, not raw LLM dump |
| Evidence-linked claims | Each card: literal PT excerpt + PDF URL + confidence badge |
| Calibrated confidence | High / medium / low badges; low + severe → human queue |
| Polished site | Static edition at `site/` — masthead, typography per design spec; embed sample at `site/embed.html` |
| Municipality filter | Client-side `<select>` filters feed without reload; `?city=<ibge>` deep link (e.g. `index.html?city=2700904`) |
| Story cards (social) | Versioned PNGs in `site/story-cards/` (1080×1920; regenerate with `uv run python scripts/generate_story_cards.py`) |

**Distribution (R2b):** WhatsApp share (OG preview + `wa.me` pre-fill, no auto-send), email digest HTML, embeddable widget for observatory sites. See README § Distribution and `docs/13 - Distribuição e Canais.md`.

```bash
make boletim      # generate site/edicao.json from pipeline baseline
make distribute   # export WhatsApp cards, email digest, widget feed
make landing      # build React home → site/landing/
make site         # preview landing + edition + embed at http://localhost:8080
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

| Metric | Baseline | Solution (Caminho B) | Notes |
|---|---|---|---|
| **F1 (act detection)** | **0.556** | **0.990** global | `data/baseline/` vs current pipeline |
| **Field accuracy** | 1.000 (3-case baseline) | **0.910** | Hybrid pipeline + verifier |
| **F1 train** | — | **1.000** (5 cases) | Tuning partition only |
| **F1 holdout** | — | **0.987** (15 cases) | Frozen, never used for tuning |
| **Human escalation** | — | **35.0%** (7/20 acts) | Low similarity / severity → review queue |
| **Test suite** | — | **72 passed** | Deterministic validators + ranking + memoria |

Holdout split: `data/gabarito/HOLDOUT.md` (5 train + 15 holdout = 20 total).

**Baseline:** single prompt + offline regex/keywords — stored in `data/baseline/` and `baseline/prompt.md`.

**Removed iteration:** republication filter experiment documented in `docs/07 - Hot Takes e Falhas.md` (4 FPs on re-published retirements → temporal filter added).

### Verified eval output (2026-08-28, Caminho B)

```bash
make test && make eval HOLDOUT=1
```

```
........................................................................ [100%]
72 passed in 1.22s

                  Apura — Eval Harness
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━┓
┃ Métrica                        ┃ Valor               ┃
┡━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╇━━━━━━━━━━━━━━━━━━━━━┩
│ Status                         │ ok                  │
│ Casos baixados                 │ 20                  │
│ Gabaritos                      │ 20                  │
│ Casos cobertos                 │ 13                  │
│ Atos esperados (gabarito)      │ 19                  │
│ Atos detectados (baseline)     │ 20                  │
│ F1                             │ 0.990               │
│ Acurácia campos                │ 0.910               │
│ Escalonamento humano           │ 35.0% (7/20 atos)   │
│ —                              │ —                   │
│ F1 train                       │ 1.000 (5 casos)     │
│ F1 holdout                     │ 0.987 (15 casos)    │
│   holdout ↓ 2211001_2021-05-05 │ F1=0.800 (3/2 atos) │
└────────────────────────────────┴─────────────────────┘
```

**Caminho B** (ranking + Teresina filters): holdout **0.879 → 0.987** (+0.108); global F1 **0.909 → 0.990**. Residual plateau: `2211001_2021-05-05` F1=0.800 — editorial subset vs top-3 cap; documented in `docs/07 - Hot Takes e Falhas.md`.

---

## Reproducibility (15 pts)

Full step-by-step guide: **`REPRODUCTION.md`**

```bash
git clone --recurse-submodules https://github.com/lchampz/apura
cd hackaton
make setup
make test
make eval HOLDOUT=1
make baseline && make boletim && make distribute
make landing
make site
```

| Item | Location |
|---|---|
| Versioned public data | `data/cases/` (CC-BY Querido Diário) |
| Ground truth | `data/gabarito/` |
| Pinned deps | `pyproject.toml` (Python ≥3.12, uv) |
| No secrets in repo | `.env` gitignored; offline mode needs no API key |
| Runtime / cost | ~1–2 min local; $0 offline (see `REPRODUCTION.md`) |

---

## Hot Take / Insights (5 pts)

**Failure observed:** Dense capital gazettes (Teresina PI) still hit an editorial plateau when ground truth labels a subset of legitimate extratos — ranking + filters fixed recall collapse (holdout 0.879→0.987) but `2211001_2021-05-05` remains F1=0.800.

**Lesson:** Deterministic validators + mandatory literal evidence beat bigger models for legal PDFs. Fiscal ranking + generic Teresina filters recover holdout without holdout tuning; semantic similarity escalates to humans, not replaces grounding. Residual gap is editorial curation, not regex failure.

Detail: `docs/07 - Hot Takes e Falhas.md`.

---

## Required deliverables checklist

Hackathon rubric requires **four** items (`docs/01 - Briefing e Rubric.md`). Bonus infra rows included for submission completeness.

| # | Deliverable (rubric) | Status | Path / evidence |
|---|---|---|---|
| 1 | **Full code + Improvement Changelog** | ✅ Ready | Repo root `src/apura/`, `eval/`, `tests/` · **`CHANGELOG.md`** (EN, F1 0.556→0.990) · live draft `docs/04 - Changelog de Melhoria.md` |
| 2 | **Reproduction guide** | ✅ Ready | **`REPRODUCTION.md`** · README § Reproduction · `make setup && make test && make eval HOLDOUT=1` |
| 3 | **Video ≤ 5 min** | 🟡 Script ready; upload pending | Shot list **`VIDEO.md`** · narration + timestamps `docs/10 - Roteiro do Vídeo.md` · _add hosted URL to README after upload_ |
| 4 | **Agent trajectories** (all agents) | ✅ Ready | **`data/trajetorias/README.md`** · 5 canonical JSON (`*_canonical.json`) · regenerate `make trajetorias` |
| — | GitHub Pages demo (bonus) | 🟡 Workflow ready | `.github/workflows/pages.yml` · bootstrap `./scripts/prepare-github.sh` · _URL after push + Pages enable_ |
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
