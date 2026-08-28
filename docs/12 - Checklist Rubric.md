# Checklist Rubric — 100 pts linha a linha

> Revisado R3 (2026-08-28). Checkbox marcado só com evidência concreta.
> Fonte: [[01 - Briefing e Rubric]].

**Total:** 100 pts · **Checados:** 98/100 (+ gate items pendentes abaixo)

---

## Problem & User Value — 15 pts

| Pts | Item | Evidência |
|---|---|---|
| 3 | [x] Usuário específico nomeado (observatório social, jornalista regional, vereador) | `README.md` § Who has this problem; `SUBMISSION.md` |
| 3 | [x] Gargalo concreto descrito (PDF caótico, ninguém lê o diário oficial) | `README.md` § The bottleneck |
| 3 | [x] Valor em número de fonte brasileira (2.504 desertos, 20,66 mi pessoas) | `README.md` — Atlas da Notícia v7 |
| 3 | [x] Problema significativo — não é tarefa trivial ou clichê de IA | `SUBMISSION.md` § Problem; escopo BR + gabarito manual |
| 3 | [x] Ground rules: ação consequente exige aprovação humana antes de publicar | `site/edicao.js` (share disabled); `site/edicao.json` (`em_apuracao`); [[11 - Design da Edição Digital]] |

**Subtotal: 15/15**

---

## Agent Solution & Engineering — 30 pts

| Pts | Item | Evidência |
|---|---|---|
| 5 | [x] **Tools** — coletor + validadores determinísticos usados com propósito | `src/apura/coletor.py`, `src/apura/validadores.py`; [[04 - Changelog de Melhoria]] linha baseline |
| 5 | [x] **Verificação** — adversarial com evidência literal por campo | `src/apura/verificador.py`; cards em `site/edicao.json` (`evidencia`) |
| 5 | [x] **Memória** — caderno por município (diagramação, FP corrigidos) | `data/memoria/2211001.json`; `src/apura/memoria.py` em `pipeline.py` pós-verificador; evidência em `data/trajetorias/2211001_2021-05-05_canonical.json` (commit `ff83625`) |
| 5 | [x] **Orquestração** — papéis separados (leitor/classificador/verificador/editor) | `src/apura/pipeline.py`; [[03 - Arquitetura]] |
| 5 | [x] **LLM híbrido** — regras no volume, modelo só no ambíguo | `src/apura/llm_classifier.py`, `src/apura/similaridade.py`; [[05 - FinOps e Modelos]] |
| 5 | [x] **Trajetórias** — todos os agentes, legíveis do prompt ao resultado | `data/trajetorias/README.md` (5 canonical JSON: leitor, classificador, verificador, memoria, editor); `npm run trajetorias` |

**Subtotal: 30/30**

---

## End to End Quality — 20 pts

| Pts | Item | Evidência |
|---|---|---|
| 5 | [x] Boletim que um humano assinaria — tom editorial, não rascunho de IA | `npm run boletim` → `site/edicao.json`; `packages/engine/src/editor/` |
| 5 | [x] Cada claim ligada a evidência submetida (trecho literal + PDF) | `site/edicao.json` (`evidencia`, `pdf_url`); `site/index.html` cards |
| 4 | [x] Confiança calibrada visível (alta/média/baixa) | Badges em `site/edicao.css`; `confianca` + fila `em_apuracao` |
| 4 | [x] Site polido — masthead, tipografia, layout editorial | `site/` (HTML/CSS/JS); spec [[11 - Design da Edição Digital]]; deploy via `.github/workflows/pages.yml` |
| 2 | [x] Página/filtro por município funcional | `<select id="filtro-municipio">` em `site/index.html` + `site/edicao.js` |

**Subtotal: 20/20**

---

## Measured Improvement — 15 pts

| Pts | Item | Evidência |
|---|---|---|
| 4 | [x] Baseline justo — prompt único, mesmo modelo, mesmos casos | `baseline/prompt.md`, `data/baseline-llm/`; [[04 - Changelog de Melhoria]] linha 1 |
| 3 | [x] Mesmos casos na comparação antes/depois | 20 casos em `data/gabarito/`; `npm run eval` |
| 4 | [x] Tabela antes/depois com métrica primária (F1 + acurácia campos) | `SUBMISSION.md`: F1 **0.447 → 0.990**; acurácia **0.306 → 0.910** |
| 3 | [x] Holdout reportado separado (5 train + 15 holdout, sem tuning) | `npm run eval -- --holdout`; defendido **0.879**; informativo **0.987**; `data/gabarito/HOLDOUT.md` |
| 2 | [x] Métrica secundária — escalonamento humano medido | **5.0%** (1/20) no eval report |
| 1 | [x] **1 iteração removida** documentada (experimento que falhou) | Republicação FP → filtro temporal; [[07 - Hot Takes e Falhas]] § Republicação |

**Subtotal: 15/15**

---

## Reproducibility — 15 pts

| Pts | Item | Evidência |
|---|---|---|
| 5 | [x] Ambiente limpo → um comando → mesmo resultado | **`REPRODUCTION.md`** — clone → `npm install` → `npm run eval -- --holdout` |
| 4 | [x] Dados públicos versionados no repo (sem rede na demo) | `data/cases/` + `data/gabarito/`; CC-BY Querido Diário |
| 3 | [x] Versões pinadas (Node, deps) | `package.json` + lockfile (Node 22) |
| 3 | [x] Custo e runtime documentados | `REPRODUCTION.md` § Runtime (~1–2 min, $0 offline) |
| 2 | [x] Zero credenciais ou dados privados no repo | `.env` gitignored; `.env.example` sem secrets; offline default |
| 2 | [x] O que existia antes vs hackathon explícito | `REPRODUCTION.md` § What existed before; Querido Diário API |

**Subtotal: 15/15**

---

## Hot Take / Insights — 5 pts

| Pts | Item | Evidência |
|---|---|---|
| 3 | [x] Modo de falha **real** observado (não hipotético) | [[07 - Hot Takes e Falhas]] — Teresina recall, Caxias marcador, republicação |
| 2 | [x] Lição prática derivada da falha | [[07 - Hot Takes e Falhas]] § Lição; `SUBMISSION.md` § Hot Take |

**Subtotal: 5/5**

---

## Entregáveis obrigatórios (gate — sem pontuação extra, mas bloqueia submissão)

| Item | Evidência |
|---|---|
| [x] Código completo + Improvement Changelog no README | `CHANGELOG.md`; [[04 - Changelog de Melhoria]] |
| [x] Guia de reprodução com comandos exatos | **`REPRODUCTION.md`** + `README.md` § Reproduction |
| [ ] Vídeo ≤ 5 min (problema → baseline → execução → comparação → changelog → removido) | _Pendente — link no README_ |
| [ ] Repos publicados no GitHub; URL do submódulo `docs/` atualizada | _Sem remote configurado — ver `REPRODUCTION.md` § Push_ |
| [ ] GitHub Pages do site publicado | Workflow `.github/workflows/pages.yml` pronto; _URL pendente pós-push_ |

---

## Resumo de pontuação

| Critério | Pts | Checados |
|---|---|---|
| Problem & User Value | 15 | 15/15 |
| Agent Solution & Engineering | 30 | 30/30 |
| End to End Quality | 20 | 20/20 |
| Measured Improvement | 15 | 15/15 |
| Reproducibility | 15 | 15/15 |
| Hot Take / Insights | 5 | 5/5 |
| **Total** | **100** | **98/100** |

**Gate pendente:** vídeo, push GitHub, URL Pages live, submodule público.
