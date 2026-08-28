# Agent Trajectories — Apura Hackathon Deliverable

Structured JSON traces of the multi-agent pipeline: **prompt → tool calls → feedback → result**.
Each file is human-readable and reproducible via `npm run trajetorias` (offline, no API key).

## Schema

```json
{
  "case_id": "<municipality>_<date> or editor_boletim",
  "run_id": "canonical",
  "gerado_em": "<ISO-8601 UTC>",
  "eventos": [
    {
      "agente": "leitor | classificador | validadores | verificador | memoria | editor | pipeline",
      "input": { },
      "tool": "<function name>",
      "output": { },
      "retry": 0,
      "ts": "<ISO-8601 UTC>"
    }
  ]
}
```

## Canonical files (5)

| File | Municipality | Agents demonstrated | What to look for |
|---|---|---|---|
| `2700706_2024-02-29_canonical.json` | Batalha, AL | **leitor**, **classificador**, **verificador** | Small-town gazette (~2.7k chars): segmentation into 2 blocks, rule-based classification (`llm_usado: false`), verifier grounds a procurement waiver with similarity score 0.63. |
| `2211001_2021-05-05_canonical.json` | Teresina, PI | **memoria** (+ full pipeline) | Dense capital edition: memory notebook (`data/memoria/2211001.json`) suppresses a fiscal-designation false positive (`motivo: designacao_fiscal_contrato`) after verification. |
| `2700904_2024-02-28_canonical.json` | Belo Monte, AL | **classificador**, **verificador** | Mixed act types; shows human-escalation path (`em_apuracao: true`) when confidence or similarity is low. |
| `2100105_2023-07-10_canonical.json` | Afonso Cunha, MA | **leitor**, **classificador** | Shorter MA edition; convocation blocks filtered out by classifier rules. |
| `editor_boletim_canonical.json` | Site edition | **editor** | Reads all `data/solution/*.json`, maps acts to news cards (`site/edicao.json`), reports `n_noticias` and pipeline version. |

## Agent roles in traces

| Agent | Module | Tool | Role |
|---|---|---|---|
| **leitor** | `packages/engine/src/reader/` | `segmentar` | Splits raw gazette text into editorial blocks. |
| **classificador** | `packages/engine/src/classifier/` | `classificar_bloco` | Types each block; rules first, LLM only on ambiguity. |
| **validadores** | `packages/engine/src/validators/` | `validadores` | Deterministic CNPJ/date/amount checks before verification. |
| **verificador** | `packages/engine/src/verifier/` | `verificar` | Adversarial check: literal excerpt + TF-IDF similarity score. |
| **memoria** | `packages/engine/src/memory/` | `filtrar_atos` | Per-municipality notebook filters known false positives post-verifier. |
| **editor** | `packages/engine/src/editor/` | `gerar_edicao` | Produces human-grade bulletin JSON for the static site. |

## Regenerate

```bash
npm run baseline && npm run trajetorias
```

This clears previous `*.json` in this folder and writes the five canonical files above.
