# Roteiro do Vídeo — Apura (≤5 min)

Status: **pronto para gravação** · companion shot list: `VIDEO.md` (repo raiz, EN).

## Estrutura com timestamps exatos

| Timestamp | Bloco | Tela | Comandos (câmera) |
|---|---|---|---|
| **0:00–0:30** | Gancho | Masthead `site/index.html` ou card de dispensa com evidência | *(nenhum — só browser)* |
| **0:30–1:15** | Problema + usuário | Slide ou README § Who has this problem | *(nenhum)* |
| **1:15–2:00** | Baseline falha | Terminal: saída F1 baixo | `npm run eval -- --baseline-dir data/baseline-llm` ou tabela CHANGELOG |
| **2:00–2:45** | Solução medida | Terminal: eval completo com holdout | `npm test && npm run eval -- --holdout` |
| **2:45–3:30** | Boletim + evidência | Site: card com trecho PT + PDF + badge confiança | `make boletim && make site` → browser `http://localhost:8080` |
| **3:30–3:50** | Filtro município | `<select id="filtro-municipio">` trocando Batalha → Teresina | *(só UI)* |
| **3:50–4:15** | WhatsApp share | Botão verde + hint "Under review" em item `em_apuracao` | `make distribute` *(opcional — mostrar `dist/whatsapp/*.txt`)* |
| **4:15–4:45** | Changelog | `CHANGELOG.md` tabela 0.447 → 0.990 | *(scroll no arquivo ou SUBMISSION.md)* |
| **4:45–5:00** | Hot take + CTA | `docs/07` Teresina holdout ou tabela holdout no terminal | *(nenhum)* |

**Duração total:** 5:00 máximo. Ensaiar com cronômetro; cortar bloco Problema se passar de 4:50.

---

## Comandos na ordem da gravação

Pré-aquecer tudo antes de gravar; na câmera rodar só o que está na coluna "Comandos".

```bash
# Setup (off-camera, uma vez)
cd /Users/victor/Documents/dev/hackaton
make setup
make baseline && make boletim && make distribute

# Bloco 1:15–2:00 — baseline (mostrar comparação)
# Opção A: abrir CHANGELOG.md na seção baseline (F1=0.447)
# Opção B: terminal com saída arquivada em SUBMISSION.md

# Bloco 2:00–2:45 — solução medida (AO VIVO)
make test && npm run eval -- --holdout

# Bloco 2:45–3:30 — site
make site
# Outro terminal ou aba: open http://localhost:8080

# Bloco 3:50–4:15 — distribuição (se tempo)
ls dist/whatsapp/
open dist/email/digest.html
```

Saída esperada do eval (pinada — não deve mudar no freeze):

```
65 passed
F1                             0.990
F1 holdout (defendido)         0.879 (15 casos)
F1 holdout (informativo)       0.987 (15 casos)
Escalonamento humano           5.0% (1/20 atos)
```

---

## Narração EN (juízes estrangeiros)

Ler em inglês; manter excertos do diário em PT na tela com legenda EN opcional.

### 0:00–0:30 — Hook

> "Yesterday the city hall published a procurement waiver. Nobody saw it — not because they hid it, but because they published it where nobody reads: the official gazette PDF."

### 0:30–1:15 — Problem

> "Apura targets social observatories, regional journalists, and city councillors in Brazil's news deserts — **2,504 municipalities** with no local press, **20.66 million people** (Atlas da Notícia, 2025). The bottleneck is chaotic daily PDFs: legally binding acts buried in hundreds of pages nobody audits."

### 1:15–2:00 — Baseline failure

> "Fair baseline: one prompt on claude-opus-5, same twenty gazette editions, same gabarito and harness. **F1: 0.447.** One hundred thirty-one acts detected where only nineteen mattered — low precision, not lack of model capacity."

### 2:00–2:45 — Measured solution

> "Agent pipeline: reader, classifier, deterministic validators, adversarial verifier, per-municipality memory, human queue. Same ground truth, twenty cases, frozen holdout."

*(run `make test && npm run eval -- --holdout`)*

> "**F1: 0.990** global. Defended holdout **0.879** on fifteen cases we never tuned on (post-tuning 0.987 is contaminated). Field accuracy **0.91**. Five percent of acts escalate to human review — by design."

### 2:45–3:30 — Bulletin + evidence

> "Output a human would sign: editorial bulletin, not an LLM dump. Every claim links to a **literal excerpt** in Portuguese, the source PDF, and a calibrated confidence badge."

*(scroll card on `site/index.html` — highlight `evidencia`, `pdf_url`, confidence)*

### 3:30–3:50 — Municipality filter

> "Mobile-first: filter by municipality without reload — how audiences in news deserts actually browse on a phone."

*(change `<select>` Batalha → Belo Monte)*

### 3:50–4:15 — WhatsApp share (human gate)

> "Distribution is first-class: WhatsApp share with Open Graph preview, email digest, embeddable widget. Share stays **disabled** until a human clears the review queue — no auto-send."

*(click disabled share on `em_apuracao` item, then enabled on approved item)*

### 4:15–4:45 — Changelog

> "Improvement changelog with eval evidence at every step — not reconstructed from memory. Baseline **0.447** to solution **0.990**. We also removed a republication filter experiment after it caused four false positives — documented, not hidden."

*(show `CHANGELOG.md` table)*

### 4:45–5:00 — Hot take + CTA

> "Hot take: capital-city gazettes still hurt — Teresina holdout F1 between 0.22 and 0.60. Lesson: deterministic validators plus mandatory literal evidence beat bigger models for legal PDFs. Semantic similarity escalates to humans; it doesn't replace grounding. Reproduce everything offline: `npm install && npm test && npm run eval -- --holdout`. Apura — verified gazette journalism for places the press forgot."

---

## Demo ensaiada (não arriscar ao vivo)

| Elemento | Pin |
|---|---|
| Município hero | Batalha AL — `2700706_2024-02-29` |
| Caso armadilha | Teresina `2211001_*` — só na **tabela** holdout, não na demo ao vivo |
| Site | `site/index.html` pré-carregado com `edicao.json` |
| Terminal | Fonte ≥14pt, tema escuro, janela maximizada |

## Checklist pré-gravação

- [x] Roteiro com timestamps e narração EN
- [x] `make eval HOLDOUT=1` roda offline (sem API key)
- [ ] Áudio sem ruído; tela 1080p
- [ ] Duração ≤ 5:00 (cronometrar ensaio)
- [ ] Upload vídeo + link em `README.md` e `SUBMISSION.md`

## Assets visuais

- Masthead APURA (`site/index.html`)
- Tabela `CHANGELOG.md` (0.447 → 0.990)
- Trecho de diário com highlight de evidência no card
- Terminal com saída do eval colorida (rich)
