# Apura — decisões arquiteturais (ADR)

## ADR-001 — Nome do produto: Apura

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

O projeto iniciou como "Radar Cívico" no second brain. Precisávamos de nome
curto, memorável, com domínio disponível e tom jornalístico.

### Decisão

Adotar **Apura** (`apura.ai`) — verbo jornalístico brasileiro ("em apuração"),
duplo sentido investigativo + publicação.

### Consequências

- Masthead, site e README usam APURA.
- Notas antigas referenciam Radar Cívico como nome de trabalho.

---

## ADR-002 — Escolha do projeto hackathon

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

Rubric micro1 exige problema específico, eval mensurável, reprodutibilidade e
originalidade. Candidatos avaliados em `docs/02 - Escolha do Projeto.md`.

### Decisão

**Apura** — agente-jornalista de diários oficiais para desertos de notícia,
usando API Querido Diário (CC-BY) e métrica F1 vs gabarito manual.

### Alternativas descartadas

- Corretor ENEM (clichê)
- Tradutor burocratês (eval subjetiva)
- Portal Transparência standalone (absorvido como categoria de ato)

### Consequências

- Escopo sagrado: 3–5 municípios, sem crawler próprio, sem julgamento legal.
- Baseline = prompt único; portão de qualidade = `make eval`.

---

## ADR-003 — Portão de qualidade

**Data:** 2026-08-28  
**Status:** aceito

### Decisão

`make eval` executa `eval/run.py` — compara pipeline vs `data/gabarito/`.
Placeholder até gabarito manual existir; estrutura determinística desde D1.
