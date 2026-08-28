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
npm run eval              # F1 global + escalonamento
npm run eval -- --holdout # F1 train vs holdout separados
```

Arquivo consumido por `eval/run.py` → `HOLDOUT_SPLITS`.

---

## Contaminação declarada (R3)

> Esta seção existe porque a regra no topo deste arquivo foi violada durante o
> próprio hackathon. Ela está aqui em vez de ter sido apagada.

**A regra:** "ajuste de heurísticas (`classificador`, `leitor`, `verificador`) só
olhando casos **train**. Holdout e expansão R1 são intocáveis para tuning."

**O que aconteceu:** o commit `45a9bf6` ("Melhora holdout Teresina com ranking
fiscal e filtros genéricos") ajustou ranking e filtros para os casos de Teresina
(`2211001_*`) — que estão no **holdout**, não no train. A melhoria resultante foi
medida no holdout e reportada como conquista.

| Métrica | Antes do ajuste | Depois do ajuste |
|---|---|---|
| F1 holdout | **0.879** | 0.987 |
| F1 global | 0.909 | 0.990 |

**Por que isso invalida o número maior:** um holdout existe para estimar
desempenho em dados nunca vistos durante o desenvolvimento. No instante em que uma
heurística é ajustada olhando o resultado do holdout, aquele conjunto passa a
funcionar como conjunto de tuning — e o número que ele produz deixa de ser uma
estimativa de generalização e vira uma medida de quão bem o ajuste se encaixou
naqueles casos específicos. O `+0.108` não mede o agente ficando melhor; mede o
agente ficando mais parecido com o holdout.

**Número que esta submissão defende: F1 holdout = 0.879.**

O 0.987 continua reportado ao lado, rotulado como contaminado, porque apagá-lo
esconderia o que aconteceu. Mas ele não é a evidência de generalização do projeto.

**Regra de processo derivada:** `AGENTS.md` § "Regra de ouro da medição" — se um
ajuste melhorar o holdout, isso não é vitória, é sinal de contaminação, e precisa
ser declarado antes de ser comemorado.
