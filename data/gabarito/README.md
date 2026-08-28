# Gabarito manual — Apura

Rotulagem **manual** dos diários em `data/cases/`. Schema em
`docs/09 - Gabarito e Rotulagem.md`.

## Decisões de rotulagem (2026-08-28)

| Caso | Atos relevantes | Decisão |
|---|---|---|
| `2700706_2024-02-29` | 1 | Aditivo contratual (Dispensa 001/2022) — **armadilha dispensa diluída** em extrato |
| `2700706_2024-03-05` | 1 | Aditivo contratual (Inexigibilidade 003/2023, RSS/incineração) |
| `2700706_2024-03-11` | 0 | Quatro portarias de aposentadoria (2015–2017) — **republicações**, sem efeito novo |
| `2700904_2024-02-28` | 3 | Extratos/aditivos OPTYMUS + combustível (Marcela Martins) — contratos AMA |
| `2700904_2024-03-05` | 0 | Resultado de julgamento — **convocatória**, sem contrato firmado |
| `2700904_2024-03-11` | 2 | 3º aditivo contabilidade + inexigibilidade livros didáticos; aviso de contratação direta **excluído** |
| `2701209_2024-02-29` | 1 | Dispensa 002/2024 — assistência técnica odontológica R$ 53 mil |
| `2701209_2024-03-04` | 1 | Inexigibilidade treinamento professores — aviso com AUTORIZO + contrato |
| `2701209_2024-03-13` | 1 | Autorização dispensa 005/2024 — L F Comércio |
| `2100105_2023-07-10` | 0 | Resolução CMDCA — **não relevante** (ver abaixo) |
| `2100105_2023-07-11` | 1 | Nomeação superintendente transporte |
| `2100303_2018-12-19` | 0 | Diário sem ato fiscal relevante |
| `2100303_2022-07-08` | 1 | Aposentadoria nova no ano do diário |

### Expansão R1 — Teresina PI + Caxias MA (holdout)

| Caso | Atos | Decisão |
|---|---|---|
| `2211001_2021-10-11` | 3 | Extratos contrato SEMA 004/005/006 |
| `2211001_2021-05-05` | 2 | Extrato contrato SDU/LESTE + aditivo colaboração |
| `2211001_2021-12-22` | 1 | Extrato contrato 008/2021 SAAD/LESTE |
| `2103000_2022-01-31` | 1 | Decreto crédito R$ 140.000 — **armadilha valor** |
| `2103000_2022-02-01` | 0 | Nota informativa COVID |
| `2103000_2022-01-27` | 0 | Errata edital PROUNI |
| `2103000_2022-03-16` | 0 | Licitação fracassada |

Split: `data/gabarito/HOLDOUT.md`.

### Resolução CMDCA Afonso Cunha (`2100105_2023-07-10`)

**Decisão: `relevante = false` (não incluir no gabarito).**

A Resolução nº 007/2023–CMDCA/AC apenas torna pública a **assunção do suplente**
à presidência do Conselho Municipal dos Direitos da Criança e do Adolescente,
substituindo o titular que pediu desligamento. Trata-se de movimentação em
**conselho consultivo** (Lei Municipal 285/2015), sem despesa pública, contrato
ou transferência de valor.

Pela taxonomia em `docs/09`:
- não é `dispensa_licitacao`, `nomeacao` de cargo comissionado municipal nem
  `subsidio`;
- enquadra-se em **rotina administrativa** de conselho — um jornalista local
  dificilmente publicaria como manchete ou segunda página;
- o pipeline v0 corretamente não detecta (classificado como `expediente`).

Se no futuro o produto incluir governança social como pauta, reclassificar como
`outros_relevantes` com `gravidade: baixa` — fora do escopo D1/D2 (foco fiscal).

### Armadilhas no corpus

1. **Dispensa diluída** (`2024-02-29` Batalha): contratação relevante aparece como “Extrato de Aditivo”, sem valor explícito.
2. **Falso positivo** (`2024-03-11` Batalha): portarias de aposentadoria antigas republicadas — parecem atos de pessoal novos, mas repetem publicação anterior (critério `relevante = false` em docs/09).
3. **Convocatória vs contrato** (`2700904_2024-03-11`): “Aviso de Contratação Direta” republicando edital ≠ contratação firmada; distingue-se de “Aviso de Inexigibilidade” com AUTORIZO + Contrato nº (`2701209_2024-03-04`).
4. **Valor divergente**: `2103000_2022-01-31` decreto com R$ 140.000 vs CNPJ institucional no cabeçalho — pipeline confunde prefeitura com contratado.

### Campos

Cada ato relevante: `tipo`, `valor` (null se ausente), `contratado_cnpj`, `fundamento`, `evidencia_trecho` (literal do `.txt`), `gravidade`.

## Helper

```bash
python scripts/rotular_gabarito.py --all
```

## Eval

```bash
npm run baseline   # gera data/solution/*.json
npm run eval       # compara baseline vs gabarito
npm run eval -- --holdout   # F1 train vs holdout
```

Gabarito **congelado** após baseline — mudança exige rerodar todas as versões.
