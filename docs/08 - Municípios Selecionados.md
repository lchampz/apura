# Municípios Selecionados — Apura

Status: **candidatos definidos no D1** · confirmação final após cruzamento com população e amostra de diários.

## Critério de seleção

1. **Deserto ou quase-deserto de notícia** — prioridade para municípios pequenos sem imprensa local (Atlas da Notícia v7).
2. **Cobertura nível 3 no Querido Diário** — histórico estável na API (`level: "3"`).
3. **Diagramação variada** — pelo menos um contraste com município médio/grande para stress-test do leitor.
4. **Texto extraível** — preferir diários com `txt_url` utilizável (evitar OCR puro no D1).

## Candidatos principais (desertos)

| Município | UF | IBGE | Nível QD | Fonte | Notas |
|---|---|---|---|---|---|
| Batalha | AL | 2700706 | 3 | AMA / diariomunicipal | Piloto D1 — diários baixados em `data/cases/` |
| Belo Monte | AL | 2700904 | 3 | AMA | Mesma associação de municípios; diagramação similar |
| Cacimbinhas | AL | 2701209 | 3 | AMA | Pequeno, interior de AL |
| Afonso Cunha | MA | 2100105 | 3 | Portal próprio | Nordeste, layout diferente de AL |
| Aldeias Altas | MA | 2100303 | 3 | Site prefeitura | Nordeste, volume moderado |

## Contraste (controle)

| Município | UF | IBGE | Nível QD | Por quê incluir |
|---|---|---|---|---|
| Teresina | PI | 2211001 | 3 | Capital; diário denso, alto volume — caso difícil |
| Caxias | MA | 2103000 | 3 | Médio porte (~160k hab.); layout municipal distinto |

> **Decisão pendente D1 tarde:** escolher 3–5 finais entre os 5 candidatos + 1 contraste.
> Script: `python scripts/selecionar_municipios.py` cruza `/cities` nível 3 com população IBGE.

## Metadados por município (preencher após download)

| IBGE | Diários baixados | Datas pinadas | Qualidade texto | No gabarito? |
|---|---|---|---|---|
| 2700706 | 2–3 (D1) | 2024-02-29, 2024-03-05, 2024-03-11 | a avaliar | não |
| 2700904 | — | — | — | não |
| 2701209 | — | — | — | não |
| 2100105 | — | — | — | não |
| 2100303 | — | — | — | não |

## Referências

- API Querido Diário: https://api.queridodiario.ok.org.br/docs
- Atlas da Notícia v7: https://atlas.jor.br/v7/
