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
| Tools | Querido Diário API collector + deterministic validators (CNJ, dates, amounts) | Catches structured errors before spending tokens |
| Verification | Adversarial checker — every extracted field requires literal gazette excerpt | Prevents hallucinated claims in a legal context |
| Memory | Per-municipality notebook (layout patterns, corrected false positives) | PDF layouts repeat; memory reduces re-work |
| Orchestration | Separate roles: reader → classifier → validator → verifier → editor → human queue | Each step maps to an observable failure mode |
| Hybrid LLM | Rules on volume; cheap model only on ambiguous blocks | FinOps + measurably better than prompt-only baseline |
| Trajectories | Exported JSON: prompt → actions → feedback → result | Full agent trace for reproducibility |

Architecture detail: `docs/03 - Arquitetura.md` (Obsidian vault submodule).

---

## End to End Quality (20 pts)

| Deliverable | Evidence |
|---|---|
| Human-grade bulletin | `make boletim` → `site/edicao.json`; editorial tone, not raw LLM dump |
| Evidence-linked claims | Each card: literal PT excerpt + PDF URL + confidence badge |
| Calibrated confidence | High / medium / low badges; low + severe → human queue |
| Polished site | Static edition at `site/` — masthead, typography per design spec |
| Municipality filter | Client-side `<select>` filters feed without reload |

**Distribution (R2b):** WhatsApp share (OG preview + `wa.me` pre-fill, no auto-send), email digest HTML, embeddable widget for observatory sites. See README § Distribution and `docs/13 - Distribuição e Canais.md`.

```bash
make boletim      # generate site/edicao.json from pipeline baseline
make distribute   # export WhatsApp cards, email digest, widget feed
make site         # preview edition + embed demo at http://localhost:8080
```

| Output | Path |
|---|---|
| Email digest (HTML) | `dist/email/digest.html` |
| Widget feed (approved only) | `site/widget/feed.json` |
| WhatsApp card text | `dist/whatsapp/{story_id}.txt` |
| Draft queue (under review) | `dist/draft/` |
| Embed sample page | `site/embed.html` |

Share buttons stay disabled until items leave the **Under review** queue (`em_apuracao` / `human_approved: false`).

---

## Measured Improvement (15 pts)

| Metric | Baseline | Solution | Notes |
|---|---|---|---|
| Primary: F1 (act detection) | ~0.556 | ~0.775 global | Same 20 versioned cases in `data/gabarito/` |
| Field accuracy | Lower on ambiguous types | Improved with hybrid pipeline | Reported by `make eval` |
| Holdout | — | 5 cases frozen, no tuning | 15 dev cases; split in `data/gabarito/HOLDOUT.md` |
| Secondary: human escalation | — | Measured in eval report | % routed to "Under review" |
| Removed iteration | Documented failure | Changelog entry | See `docs/04 - Changelog de Melhoria.md` |

**Baseline:** single prompt on same model, same cases — stored in `data/baseline/`.

---

## Reproducibility (15 pts)

Clean environment → documented commands → same result **without API key** (offline deterministic mode):

```bash
git clone --recurse-submodules <repo-url>
cd hackaton
make setup
make test
make eval
make site
```

| Item | Location |
|---|---|
| Versioned public data | `data/cases/` (CC-BY Querido Diário) |
| Ground truth | `data/gabarito/` |
| Pinned deps | `pyproject.toml` + uv lock |
| No secrets in repo | `.env` gitignored; fixtures with `APURA_USE_FIXTURES=1` |
| Runtime / cost | README § Reproduction (~2 min local; token cost documented) |

---

## Hot Take / Insights (5 pts)

**Failure observed:** OCR-noisy gazette pages cause confident wrong extractions when the model paraphrases instead of quoting.

**Lesson:** Deterministic validators + mandatory literal evidence beat bigger models for legal PDFs. Semantic similarity (TF-IDF / embedding) is a cheap third layer, not a replacement for excerpt grounding.

Detail: `docs/07 - Hot Takes e Falhas.md`.

---

## Required deliverables checklist

| Item | Status / location |
|---|---|
| Full code + Improvement Changelog | Repo root; `docs/04 - Changelog de Melhoria.md` |
| Reproduction guide | README § Reproduction |
| Video ≤ 5 min | Link in README (problem → baseline → live run → comparison → changelog → removed experiment) |
| Agent trajectories | `data/trajetorias/` + README reference |
| GitHub Pages demo | URL in README |
| Obsidian vault (submodule) | `docs/` — planning, eval log, design, distribution spec |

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
| Distribution spec | `docs/13 - Distribuição e Canais.md` |
| Rubric checklist | `docs/12 - Checklist Rubric.md` |
| Design spec | `docs/11 - Design da Edição Digital.md` |
| ADR log | `.squad/decisions.md` |
