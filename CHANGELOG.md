# Improvement Changelog — Apura

> Formato exigido pelo rubric do hackathon micro1.
> Entradas adicionadas **no momento em que o eval roda** — não reconstruir de memória.

## Template de entrada

### [versão] — YYYY-MM-DD — título curto

**Hipótese:** o que esperávamos melhorar.

**Mudança:** o que foi alterado (módulo, prompt, validador).

**Evidência (eval):**

| Métrica | Baseline | Esta versão | Δ |
|---|---|---|---|
| F1 atos relevantes | — | — | — |
| Acurácia campos | — | — | — |
| Taxa escalonamento humano | — | — | — |
| Custo/diário (R$) | — | — | — |
| Tempo humano/diário | — | — | — |

**Modo de falha observado:** (se houver)

**Removido?** não

---

## Histórico

### baseline — 2026-08-28

**Hipótese:** prompt único no mesmo modelo estabelece piso mensurável.

**Mudança:** `baseline/prompt.md` + `apura.baseline_runner` (LLM ou offline determinístico).

**Evidência (eval):**

| Métrica | Baseline | Esta versão | Δ |
|---|---|---|---|
| F1 atos relevantes | 0.556 | 0.556 | — |
| Acurácia campos | 1.000 | 1.000 | — |
| Casos cobertos | 3/3 | 3/3 | — |
| Atos esperados | 2 | 2 | — |
| Atos detectados | 6 | 6 | — |
| F1 por caso | 0.667 / 1.000 / 0.000 | — | — |

**Modo de falha observado:** 4 falsos positivos em portarias de aposentadoria republicadas (`2024-03-11`); 1 FP extra em `2024-02-29`.

**Removido?** não

**Nota:** execução em modo `offline` (sem `LLM_API_KEY`) — regex/keywords como baseline justo temporário.
