# Gabarito manual — Apura

Rotulagem **manual** dos diários em `data/cases/`. Schema em
`docs/09 - Gabarito e Rotulagem.md`.

## Decisões de rotulagem (2026-08-28)

| Caso | Atos relevantes | Decisão |
|---|---|---|
| `2700706_2024-02-29` | 1 | Aditivo contratual (Dispensa 001/2022) — **armadilha dispensa diluída** em extrato |
| `2700706_2024-03-05` | 1 | Aditivo contratual (Inexigibilidade 003/2023, RSS/incineração) |
| `2700706_2024-03-11` | 0 | Quatro portarias de aposentadoria (2015–2017) — **republicações**, sem efeito novo |

### Armadilhas no corpus

1. **Dispensa diluída** (`2024-02-29`): contratação relevante aparece como “Extrato de Aditivo”, sem valor explícito.
2. **Falso positivo** (`2024-03-11`): portarias de aposentadoria antigas republicadas — parecem atos de pessoal novos, mas repetem publicação anterior (critério `relevante = false` em docs/09).
3. **Valor divergente**: não há caso nestes 3 diários (nenhum extrato traz valor numérico).

### Campos

Cada ato relevante: `tipo`, `valor` (null se ausente), `contratado_cnpj`, `fundamento`, `evidencia_trecho` (literal do `.txt`), `gravidade`.

## Helper

```bash
python scripts/rotular_gabarito.py --all
```

## Eval

```bash
make baseline   # gera data/baseline/*.json
make eval       # compara baseline vs gabarito
```

Gabarito **congelado** após baseline — mudança exige rerodar todas as versões.
