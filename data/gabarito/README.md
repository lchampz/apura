# Gabarito manual — Apura

Rotulagem **manual** dos diários em `data/cases/`. Schema completo em
`docs/09 - Gabarito e Rotulagem.md`.

## Formato (`{territory_id}_{date}.json`)

```json
{
  "territory_id": "2700706",
  "date": "2024-03-05",
  "atos": []
}
```

Cada ato relevante em `atos`:

| Campo | Tipo | Obrigatório |
|---|---|---|
| `tipo` | string (taxonomia docs/09) | sim |
| `valor` | number \| null | quando existir |
| `contratado_cnpj` | string | quando existir |
| `fundamento` | string | quando citado |
| `evidencia_trecho` | string (≥ 20 chars, literal do .txt) | sim |
| `gravidade` | `alta` \| `media` \| `baixa` | sim |

**Os templates atuais têm `atos: []` de propósito** — rotulagem manual pendente
(~2–3 h). Após rotular, congelar gabarito antes do baseline oficial.

## Helper de rotulagem

```bash
python scripts/rotular_gabarito.py 2700706_2024-03-05
python scripts/rotular_gabarito.py --all
```

Lista trechos candidatos do `.txt` (delimitados por `Código Identificador`) para
copiar em `evidencia_trecho`.

## Eval

```bash
make eval
```

Com gabaritos presentes mas `atos` vazios → F1 = 0.000 (baseline antes da rotulagem).
Após rotular, rerodar baseline e congelar.
