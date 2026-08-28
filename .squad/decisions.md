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

---

## ADR-004 — Tríplice verificação (não "anti-fakenews")

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

Posicionamento fácil de cair em "detector de fake news" genérico — rubric micro1
pede problema específico e eval mensurável. O diferencial do Apura é **validação
cruzada com evidência literal** sobre diários oficiais, não julgamento de veracidade
de mídia em geral.

### Decisão

Adotar **tríplice verificação** como arquitetura de confiança:

1. **Validadores determinísticos** — CNPJ, aritmética, datas, coerência extrato × corpo (custo zero de token).
2. **Verificador adversarial** — cada campo extraído exige trecho literal do diário; sem evidência → confiança cai.
3. **Similaridade semântica claim↔trecho** (embedding, opcional D2) — ML útil e barato para detectar paráfrase válida vs. alucinação sutil.

Camada 3 não substitui 1–2; entra como iteracao mensurável no changelog (D2).

### Alternativas descartadas

- **"Anti-fakenews" genérico** — escopo difuso, eval subjetiva, fora do problema do usuário.
- **Portal da Transparência como gate D1** — valor alto, mas atrasa baseline; vai para backlog.

### Consequências

- README e pitch usam "validação cruzada com evidência", não "anti-fake".
- `eval/run.py` mede F1 vs gabarito manual; cruzamento externo é card futuro.
- Embedding similarity documentado em `docs/03 - Arquitetura.md` e changelog iteracao 2b.
