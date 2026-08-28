# Holdout split — Apura eval (R1)

> **Regra:** ajuste de heurísticas (`classificador`, `leitor`, `verificador`) só olhando
> casos **train**. Holdout e expansão R1 são intocáveis para tuning.

## Split original (13 casos D1)

| Partição | Casos | Municípios | Notas |
|---|---|---|---|
| **Train (5)** | `2700706_2024-02-29`, `2700706_2024-03-05`, `2700706_2024-03-11`, `2100105_2023-07-11`, `2100303_2022-07-08` | Batalha AL, Afonso Cunha MA, Aldeias Altas MA | Piloto D1 + fixes de republicação e layout MA |
| **Holdout (8)** | `2100105_2023-07-10`, `2100303_2018-12-19`, `2700904_2024-02-28`, `2700904_2024-03-05`, `2700904_2024-03-11`, `2701209_2024-02-29`, `2701209_2024-03-04`, `2701209_2024-03-13` | Afonso Cunha, Aldeias Altas, Belo Monte, Cacimbinhas | Expansão AL/MA pós-baseline — nunca usados para ajuste |

## Expansão R1 — casos difíceis (7, todos holdout)

| Caso | Município | Por quê é difícil |
|---|---|---|
| `2211001_2021-10-11` | Teresina PI | Diário denso (~75k chars); múltiplos extratos 2021 + republicações 2017 |
| `2211001_2021-05-05` | Teresina PI | Volume alto (~108k); contratos milionários diluídos em OCR |
| `2211001_2021-12-22` | Teresina PI | Volume máximo (~148k); republicações históricas no mesmo arquivo |
| `2103000_2022-01-31` | Caxias MA | Layout Agência Plus; **armadilha valor** R$ 140.000 em decreto orçamentário |
| `2103000_2022-02-01` | Caxias MA | Nota informativa COVID — rotina, sem contrato |
| `2103000_2022-01-27` | Caxias MA | Errata de edital PROUNI — sem despesa |
| `2103000_2022-03-16` | Caxias MA | Licitação fracassada — convocatória, sem contrato |

## Totais

| Partição | Casos |
|---|---|
| Train | 5 |
| Holdout (original) | 8 |
| Holdout (R1) | 7 |
| **Total** | **20** |

## Uso

```bash
make eval              # F1 global + escalonamento
make eval HOLDOUT=1    # F1 train vs holdout separados
```

Arquivo consumido por `eval/run.py` → `HOLDOUT_SPLITS`.
