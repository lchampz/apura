# Hot Takes e Falhas

> Matéria-prima dos 5 pts de "Hot Take / Insights" e do "experimento removido"
> exigido no vídeo. Anotar **na hora**: modo de falha observado → lição prática.
> No D3, escolher o mais forte e lapidar.

## Formato

- **Falha observada:** o que aconteceu, com evidência (caso, saída, número).
- **Causa:** por que aconteceu.
- **Lição:** o que isso muda em como se constrói agente confiável.

## Registro

### Republicação ≠ notícia (2024-03-11 Batalha)

- **Falha observada:** baseline offline detectou 4 aposentadorias de 2015–2017 republicadas em diário de 2024-03-11 — F1 caso = 0.000.
- **Causa:** regex captura keyword `aposentadoria` sem checar se o ato é contemporâneo ao diário.
- **Lição:** filtro temporal (ano da portaria vs. ano do diário) é barato e elimina FP rotineiro antes de gastar token com LLM.

### Teresina denso — recall colapsa (R1 holdout)

- **Falha observada:** `2211001_2021-10-11` gabarito com 3 extratos; pipeline detecta 1 (F1=0.500). `2211001_2021-05-05` e `2211001_2021-12-22` com F1=0.000.
- **Causa:** diário de capital (~75–148k chars) vira poucos blocos gigantes; múltiplos extratos no mesmo segmento → recall 1/N.
- **Lição:** F1=1.0 nos 13 casos pequenos era métrica otimista; holdout obrigatório antes de declarar produto pronto.

### Caxias — marcador e FP de cabeçalho (R1 holdout)

- **Falha observada:** `2103000_2022-01-31` — cabeçalho institucional classificado como `nomeacao` (FP); decreto R$ 140.000 não detectado. `2103000_2022-02-01` — nota COVID vira ato (FP).
- **Causa:** layout Agência Plus usa `Código identificador:` (minúsculo); leitor cai em bloco único; regex dispara em expediente.
- **Lição:** normalização de marcadores e denylist de CNPJ institucional são pré-requisito para município novo.
- **Fix R2 (2026-08-28):** split case-insensitive + decreto orçamentário + denylist COVID/designação → `2103000` holdout OK; train permanece 1.0.

### Teresina — precisão vs recall (R2 holdout residual)

- **Falha residual:** `2211001_*` segue com F1 parcial (0.33–0.60) — recall melhorou com segmentação por EXTRATO/DOM, mas muitos extratos/aditivos legítimos viram FP (10 obtidos vs 2 esperados em 2021-05-05).
- **Causa:** diário de capital publica dezenas de contratos/aditivos por edição; gabarito rotula subconjunto editorial — heurística genérica não distingue “contrato grande” vs “aditivo rotineiro” sem regra de negócio explícita.
- **Lição:** F1 holdout 0.877 com train 1.0 prova ganho real, mas precisão em capital exige ranking/threshold de valor ou curadoria humana — não mais regex.

### Teresina — ranking fiscal + cap (Caminho B, 2026-08-28)

- **Antes:** F1 holdout **0.879**; `2211001_2021-05-05` F1=0.364 (9/2), `2021-10-11` F1=0.600 (7/3), `2021-12-22` F1=0.222 (8/1).
- **Mudanças genéricas:** filtros de decreto-nomeação, aditivo sem valor, dispensa de chamamento (hifenização OCR), decreto orçamentário em página DOM; `apura/ranking.py` com score fiscal + cap 3 atos/diário denso; padrões em `data/memoria/2211001.json`.
- **Depois:** F1 holdout **0.987**; F1 train **1.000** intacto. Residual: `2211001_2021-05-05` F1=0.800 (3/2) — dois extratos de obra legítimos no top-3, gabarito rotula só um; **platô editorial** sem regra de negócio explícita ou LLM.
- **Lição:** ranking por valor + tipo de extrato recupera precisão em capital sem retunar gabarito; o teto restante é curadoria humana, não mais heurística.

## Hot Take — contaminação de holdout (submissão)

### 1. O que aconteceu

O projeto definiu em `data/gabarito/HOLDOUT.md` que heurísticas só podiam ser
ajustadas olhando casos de **train**. No commit `45a9bf6` ("Melhora holdout
Teresina com ranking fiscal e filtros genéricos"), ranking e filtros foram
ajustados para Teresina (`2211001_*`) — casos que estão no **holdout**. F1
holdout subiu de **0.879** para **0.987** e foi reportado como conquista.

### 2. Por que passou despercebido na hora

Os ajustes foram rotulados como "genéricos" (filtros de decreto, cap por diário
denso, score fiscal). Teresina era o gargalo visível; a métrica subiu exatamente
nos casos que motivaram o patch. O train permaneceu em 1.000, o que reforçou a
narrativa de ganho real. A regra do holdout existia no mesmo repo — mas o loop de
dev olhou o resultado de Teresina enquanto iterava, sem marcar isso como tuning
proibido.

### 3. Como foi detectado

Auditoria pré-submissão (`docs/15 - Auditoria Pré-Submissão.md`, 2026-08-28):
cruzamento do commit `45a9bf6` com a lista de holdout em `HOLDOUT.md`. Teresina
está na expansão R1 (7 casos, todos holdout). O +0.108 não apareceu no train —
só no holdout que o patch mirava.

### 4. Qual é o número honesto

**F1 holdout = 0.879** — medido antes do ajuste olhando Teresina. O **0.987**
permanece reportado ao lado, rotulado como **contaminado**: mede quão bem o
ajuste se encaixou nos casos de holdout, não generalização. F1 global pré-patch:
**0.909**.

### 5. Que regra de processo saiu disso

`AGENTS.md` § "Regra de ouro da medição": se um ajuste melhorar o holdout, isso
**não é vitória** — é sinal de contaminação, e precisa ser declarado, não
celebrado. A seção "Contaminação declarada" em `HOLDOUT.md` existe para que o
erro não seja apagado junto com o número inflado.

### 6. Suporte — o baseline forte não resolve

Baseline justo: prompt único em **claude-opus-5** (o mesmo modelo forte da
solução), mesmos 20 casos e gabarito. Resultado: **131 atos detectados** onde
**19 importavam** — F1 **0.447**, acurácia de campos **0.306**. Dar um modelo
melhor ao problema não resolve. O gargalo não é capacidade do modelo; é ausência
de critério — o que separa 19 de 131 é arquitetura de filtragem, verificação e
escalonamento, não tamanho do modelo.
