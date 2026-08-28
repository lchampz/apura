# Apura — Video Guide (≤ 5 min)

English shot list and demo script for international judges. Portuguese gazette excerpts stay on screen; narration is in English. Detailed PT/EN lines: `docs/10 - Roteiro do Vídeo.md` (Obsidian vault submodule).

---

## Goal

Show: **specific problem → fair baseline failure → live measured improvement → polished product → distribution with human gate → honest changelog**.

---

## Shot list

| # | Time | Shot | On screen | Action |
|---|---|---|---|---|
| 1 | 0:00–0:20 | Wide → mobile | Browser — `http://localhost:8080/landing/` hero + stats (2,504 / 20.7M) | Open demo; hold on headline, CSS entrance animations, social proof strip; resize to **320px** or use device toolbar; click **Read today's edition** |
| 1b | 0:20–0:30 | Mobile close-up | Browser — `site/index.html` sticky WhatsApp bar (`#share-sticky`) | Scroll edition on phone width; show sticky bar appears on approved card; contrast with disabled per-card button on **Under review** item |
| 2 | 0:30–0:45 | Medium | Browser — `site/index.html` masthead + one news card | Slow scroll to evidence block (PT excerpt + PDF link) |
| 3 | 0:45–1:15 | Medium | README or slide: news deserts stats | Voice-over only; no typing |
| 4 | 1:15–2:00 | Terminal | `CHANGELOG.md` baseline row **F1 0.447** or `SUBMISSION.md` before/after table | Optional: flash `data/baseline-llm/` — 131 detected vs 19 expected |
| 5 | 2:00–2:45 | Terminal full-screen | Run `npm test && npm run eval -- --holdout` | Let Vitest + eval table render; hold on F1 **0.990** and defended holdout **0.879** |
| 6 | 2:45–3:15 | Browser | `http://localhost:8080/index.html` — masthead + first card | Zoom evidence, confidence badge, "Under review" if present |
| 7 | 3:15–3:30 | Browser close-up | Same card — PDF link hover (URL visible) | Click PDF opens Querido Diário source (or show URL) |
| 8 | 3:30–3:50 | Browser | Municipality `<select id="filtro-municipio">` or `?city=2700904` deep link | Switch municipalities; feed filters without reload |
| 9 | 3:50–4:15 | Browser + optional file | WhatsApp share bar / per-card green button + sticky mobile footer | Show **disabled** state + hint; then **enabled** on approved item; optional: `dist/whatsapp/*.txt` |
| 9b | 3:55–4:05 | Slide or browser | `site/story-cards/*.png` (1080×1920) | Flash 1–2 pre-rendered story cards for social proof (approved items from `generate_story_cards.py`) |
| 10 | 4:15–4:45 | Editor or browser | `CHANGELOG.md` improvement table | Scroll 0.447 → 0.990; mention removed republication experiment |
| 11 | 4:45–5:00 | Terminal or doc | Holdout Teresina lines in eval output | Hot take: capital gazettes still hard; CTA + repo URL |

---

## Demo order (commands)

Run from repo root. Pre-warm off-camera; on-camera keep to the bold steps.

```bash
# Off-camera (once)
npm install && npm run build
npm run baseline && npm run boletim && npm run distribute

# ON CAMERA — measured improvement
npm test && npm run eval -- --holdout

# ON CAMERA — site (separate terminal: build landing + static server, then browser)
cd landing && npm ci && npm run build && cd ..
cd site && python3 -m http.server 8080
# → http://localhost:8080/landing/   (hero stats — open here)
# → http://localhost:8080/index.html?city=2700904   (filtered edition)

# ON CAMERA — distribution artifacts (if time)
ls dist/whatsapp/
# open dist/email/digest.html
```

Expected eval highlights (pinned at submission freeze):

| Metric | Value |
|---|---|
| Tests | **67 passed** |
| F1 (global) | **0.990** |
| F1 holdout (defended) | **0.879** (15 cases) |
| F1 holdout (informative) | **0.987** (15 cases) |
| Field accuracy | **0.910** |
| Human escalation | **5.0%** (1/20 acts) |

---

## What to show on screen

### Problem (0:30–1:15)

- **2,504** news-desert municipalities; **20.66M** people (Atlas da Notícia v7).
- Users: social observatories, regional journalists, city councillors.
- Bottleneck: chaotic daily PDF gazettes — procurement waivers, appointments, subsidies.

### Baseline fail (1:15–2:00)

- Single prompt + LLM (`baseline/prompt.md`, `data/baseline-llm/`).
- **F1 0.447** — 131 acts detected where 19 mattered (single prompt, claude-opus-5).
- Do **not** live-run baseline on camera unless rehearsed; table evidence is enough.

### Solution — `npm run eval` (2:00–2:45)

- Multi-agent pipeline: reader → classifier → validators → verifier → memory → editor.
- Same 20 versioned cases, frozen holdout (`data/gabarito/HOLDOUT.md`).
- Narrate train F1 1.000 vs defended holdout 0.879 as honest generalization (post-tuning 0.987 is contaminated).

### Landing + edition (0:00–0:45, 2:45–3:50)

- `http://localhost:8080/landing/` — React landing: hero headline, **2,504** news deserts / **20.7M** people stats, lazy-loaded live ticker (skeleton → `edicao.json`), social proof strip.
- Mobile-first: rehearse at **320px**; landing JS bundle **~63 KB gzip** (`site/landing/assets/index-*.js`).
- Click-through to `index.html`; deep link `?city=<ibge>` pre-selects municipality filter.
- Sticky WhatsApp bar (`#share-sticky`) on mobile when scrolling approved cards.

### Site + municipality filter (2:45–3:50)

- `site/edicao.json` — human-grade bulletin, not raw LLM output.
- Each card: literal PT excerpt, PDF URL, confidence (high / medium / low).
- `<select id="filtro-municipio">` — client-side filter, mobile-first UX.

### WhatsApp share + story cards (3:50–4:15)

- Share bar, sticky mobile footer, and per-card WhatsApp buttons (`site/edicao.js`).
- Items with `em_apuracao: true` → buttons **disabled**, hint visible.
- Approved items → `wa.me` pre-fill opens (no auto-send).
- **Story cards** for social proof slide: `site/story-cards/*.png` (1080×1920, from `tools/generate_story_cards.py`).
- Outputs: `dist/whatsapp/{story_id}.txt`, `dist/email/digest.html`, `site/widget/feed.json`.

### Changelog (4:15–4:45)

- `CHANGELOG.md` — eval-backed entries, baseline **0.447** → solution **0.990**.
- Removed experiment: republication filter → 4 FPs (`docs/07 - Hot Takes e Falhas.md`).

### Hot take + close (4:45–5:00)

- Teresina PI holdout residual (F1 0.22–0.60) — dense capital editions.
- Lesson: literal evidence + deterministic validators > bigger models for legal PDFs.
- CTA: `REPRODUCTION.md` — clone, `npm install`, `npm test`, `npm run eval -- --holdout`.

---

## Recording checklist

- [ ] 1080p display recording + clean mic
- [ ] Terminal font ≥14pt; browser zoom 110% if needed
- [ ] `npm run eval -- --holdout` passes offline before record
- [ ] `site/edicao.json` committed; landing build + static server serves current data
- [ ] Total runtime ≤ 5:00 (rehearse with timer)
- [ ] Upload video; add URL to `README.md` and `SUBMISSION.md`

---

## Files referenced in video

| Topic | Path |
|---|---|
| Shot list (this file) | `VIDEO.md` |
| PT script + EN narration lines | `docs/10 - Roteiro do Vídeo.md` |
| Rubric summary | `SUBMISSION.md` |
| Improvement changelog | `CHANGELOG.md` |
| Reproduction | `REPRODUCTION.md` |
| Agent trajectories | `data/trajetorias/README.md` |
| Hot takes | `docs/07 - Hot Takes e Falhas.md` |
| Landing page | `http://localhost:8080/landing/` (`landing/` → `npm ci && npm run build` in `landing/`) |
| Live demo site | `site/index.html` |
| Story cards (social proof) | `site/story-cards/*.png` |
