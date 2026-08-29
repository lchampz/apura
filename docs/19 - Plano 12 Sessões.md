# 19 — Plano de 12 Sessões (prazo: 2 dias)

> Replanejamento com prazo real de entrega. Substitui o cronograma de
> [[18 - Visão e Roadmap Evolutivo]] § 4 para o horizonte da submissão.
> Estado atual: P0–P14 concluídos ([[17 - Runbook Cursor]]).

---

## 0. Calibração honesta do prazo

**12 sessões × 4h = 48h. Em 2 dias, isso é 24h por dia.** Não fecha, e planejar
sobre um número impossível é a forma mais comum de perder prazo.

A reformulação que fecha: separar duas unidades que estavam sendo confundidas.

| Unidade | O que é | Quanto existe |
|---|---|---|
| **Sessão-agente** | trabalho executado por Cursor/Claude, paralelizável | ~12, viável |
| **Sessão-humano** | seu tempo de julgamento, validação e decisão | **~20h reais**, não paralelizável |

**O gargalo não é execução. É você.** Agentes multiplicam a primeira unidade e não
tocam na segunda. Portanto o plano abaixo é organizado por *onde o humano é
obrigatório* — e minimiza esses pontos ao máximo.

Pontos em que só você decide (irredutíveis):

1. Validação de rotulagem (S3) — o maior custo humano do plano
2. Julgamento do que é pauta real (S8) — hipótese H4
3. Validação da base legal eleitoral (S5)
4. Gravação do vídeo (S12)

**Ponto de não-retorno: fim da S9.** Nenhuma feature nova depois disso. S10–S12 são
consolidação. Construir até o último minuto é como se perde uma submissão que já
estava boa.

---

## 1. A descoberta que reorganiza o plano

Verificado na API do Querido Diário em 2026-08-28:

| Consulta | Resultado |
|---|---|
| Diários publicados desde 2026-08-01 | **5.570** |
| Municípios distintos (amostra de 100) | **71** |
| UFs na amostra | **11** — SP, BA, RJ, PR, MG, PE, SE, RS, MS, ES, RR |
| Teresina (2211001) | congelado em 2021-12-22 |

Três consequências diretas:

1. **O corpus pode crescer de 20 para 100+ edições** sem obstáculo técnico. O
   gargalo é rotulagem, não coleta — como previsto em [[18 - Visão e Roadmap Evolutivo]] § 1.
2. **A hipótese H1 (generalização) fica testável de verdade.** Hoje o corpus é
   AL/MA/PI; com 8+ UFs, dá para saber se o critério é geral ou regional.
3. **A camada eleitoral fica viável com dados frescos.** Diários publicados esta
   semana estão dentro do período de vedação — a demonstração deixa de ser
   retroativa.

---

## 1.1 Composição do corpus — decisão

**Os 20 casos atuais ficam intactos como grupo de controle congelado. Os novos são
aditivos.**

A razão é metodológica. Se o conjunto fosse trocado, uma queda de F1 seria
ambígua — não daria para distinguir **regressão** de **falta de generalização**.
Mantendo o conjunto antigo:

| Medição | Expectativa | O que prova |
|---|---|---|
| F1 no conjunto antigo (20 casos, AL/MA/PI) | permanece ~0.990 | não houve regressão |
| F1 no conjunto novo (~80 casos, 10+ UFs) | cai | mede generalização |
| **A diferença entre os dois** | — | **é a hipótese H1, medida diretamente** |

Trocar o conjunto também custaria Teresina — o caso difícil documentado (148k
chars, plateau de F1=0.800). Isso é ativo, não peso morto.

**Composição alvo:** 20 municípios novos, 4 edições cada (~80), em ≥10 UFs, máximo
2 municípios por UF, priorizando estados não representados. Metade das edições em
agosto/2026 (dentro do período de vedação — insumo do bloco B), metade histórica.
Viés para porte médio: capitais produzem diários grandes demais (caros e lentos) e
municípios minúsculos produzem diários vazios. Faixa alvo: 5k–60k caracteres.

**Total projetado:** ~100 edições, ~27 municípios, 12+ UFs.

---

## 2. Aviso que precisa ser lido antes da S1

**O F1 vai cair. Isso é vitória, não regressão.**

Hoje: F1 0.990 sobre **19 atos esperados**, 3 estados. Depois da S4: provavelmente
algo entre **0.80 e 0.90** sobre 150+ atos, 8+ estados.

Se isso acontecer, **não conserte**. Um F1 de 0.85 medido sobre 150 atos em oito
estados vale incomparavelmente mais que 0.990 sobre 19 atos em três — e a tentação
de "recuperar o número" é exatamente o erro que produziu a contaminação de holdout
já declarada em `data/gabarito/HOLDOUT.md`.

O [[06 - Diário de Bordo]] registrou às 17:32 do D1: *"F1=1.000 no conjunto
completo — celebrar com cautela; corpus pequeno e homogêneo; risco alto de
overfit"*. O diagnóstico estava certo. A S4 é onde ele finalmente é enfrentado.

Isso também fecha a narrativa da submissão: **três medições honestas, três quedas,
cada queda um ganho de verdade** — 1.000 → 0.990 (holdout) → 0.879 (contaminação
declarada) → 0.8x (corpus real). Nenhum concorrente vai ter essa curva, porque
exige coragem de publicar o número que desce.

---

## 3. As 12 sessões

### Bloco A — DADOS (S1–S4) · a maior alavanca

O que ele resolve: denominador de 19 atos, hipótese H1, holdout limpo, e o insumo
de tudo que vem depois.

| S | Escopo | Humano? | Gate |
|---|---|---|---|
| **S1** | Infra de coleta em escala + seleção de municípios com diversidade de UF (mín. 8 estados, mix capital/interior, incluindo agosto/2026) + pipeline de **pré-rotulagem assistida** (LLM propõe, humano confirma) | baixo | 100+ edições baixadas e versionadas |
| **S2** | Rodar pré-rotulagem nas edições novas. Prompt de rotulagem **independente** do prompt do pipeline — se for o mesmo, o gabarito mede concordância consigo mesmo | baixo | pré-rótulos gerados, custo reportado |
| **S3** | **Validação humana da rotulagem.** Maior custo humano do plano | **ALTO** | 150+ atos rotulados e congelados |
| **S4** | Congelar holdout-2 (rotulado **antes** de rodar), rodar eval, medir H1, re-rodar ablação sobre corpus grande | baixo | número honesto publicado, qualquer que seja |

**Armadilha da S2/S3 — carimbo.** Se sua taxa de correção sobre os pré-rótulos for
próxima de zero, você não validou nada: virou carimbo e o gabarito herdou o viés do
modelo. **Meça a taxa de correção e publique-a.** É a métrica que prova que a
rotulagem assistida é honesta (hipótese H2 de [[18 - Visão e Roadmap Evolutivo]]).

**Custo de API estimado do bloco:** ~US$ 30 (pré-rotulagem + baseline nos casos novos).

**A ablação atual está limitada por 19 atos** — quatro componentes deram Δ 0.000 e
não dá para distinguir "sem efeito" de "não exercitado". Re-rodar na S4 com corpus
grande é o que transforma a tabela de indício em prova.

### Bloco B — CAMADA ELEITORAL (S7–S8) · o insight, na versão defensável

| S | Escopo | Humano? | Gate |
|---|---|---|---|
| **S7** | Desenho da camada + **validação da base legal** + gabarito próprio de vedações (10–20 atos rotulados dentro/fora de período vedado) | **ALTO** (base legal) | gabarito congelado, fonte legal citada |
| **S8** | Validador determinístico de vedação temporal + métrica de **precisão** + integração ao boletim e à fila humana | baixo | precisão medida e publicada |

**Regras inegociáveis:**

- A palavra **corrupção não aparece** em nenhum output. A afirmação é
  *"ato publicado em `<data>`, dentro do período vedado iniciado em `<data>`,
  excerto literal `<...>`, PDF `<link>`"* — verificação determinística, não
  julgamento. Preserva a fronteira do ADR-002.
- **Precisão importa mais que recall.** Um falso positivo acusando uma nomeação
  legítima de violar lei eleitoral é muito pior que deixar uma passar.
- Sem validação jurídica confiável, o rótulo é **"possível vedação — verificar"**,
  nunca "vedação".
- Todo achado da camada entra na **fila de revisão humana** por padrão,
  independentemente de confiança.

### Bloco C — ~~CROSS-MUNICIPAL~~ → **PRIORIZAÇÃO** (S5–S6)

**Cross-municipal está morto, e os dados mataram.** Medido no corpus rotulado:
191 CNPJs distintos, **zero aparecendo em mais de um município**.

A causa é de desenho, não de implementação: para testar generalização (H1) foram
escolhidos 27 municípios espalhados por 13 UFs. Fornecedor de Gravataí/RS não
aparece em Mascote/BA. **Cross-municipal exige municípios vizinhos; generalização
exige municípios distantes.** São requisitos opostos e um corpus não serve aos dois.

Fica registrado como restrição de desenho para qualquer corpus futuro, não como
feature pendente.

---

**O que ocupa a vaga: score de priorização.**

O problema real da entrega atual: **544 atos relevantes em 99 edições**. Nenhum
observatório social lê 544 itens. Recall alto sem ordenação não é produto — é
arquivo. E, ao contrário do bloco eleitoral, isto **conserta um defeito** em vez de
adicionar superfície.

| S | Escopo | Humano? | Gate |
|---|---|---|---|
| **S5** | Score combinando sinais já existentes; boletim passa a sair ordenado | baixo | top-10 gerado |
| **S6** | Precisão@20 julgada por humano; integração ao site e à fila | **médio** | número publicado |

**Sinais (todos verificáveis, nenhum julga):**

1. valor no percentil alto do próprio município — 349 dos 544 atos têm valor numérico
2. modalidade menos competitiva — dispensa e inexigibilidade acima de pregão
3. fornecedor recorrente **no mesmo** município — 261 atos têm CNPJ
4. proximidade da vedação eleitoral — vira sinal, não lista paralela
5. **opacidade** — ato sem CNPJ ou sem valor é sinal, não ausência de sinal

**Fronteira inviolável:** o score **ordena, não julga**. Nunca "esta compra é
irregular" nem "não faz sentido" — isso é mérito administrativo, não tem gabarito,
e viola o ADR-002. O sistema mostra o número ao lado da mediana e o humano conclui.

**O que fica de fora e por quê:** comparação de preço unitário entre municípios.
Os objetos são texto livre — "ar-condicionado" pode ser 9.000 ou 60.000 BTU, com ou
sem instalação. Comparar sem normalizar unidade gera falso positivo que acusa
pessoas reais publicamente.

**Medição sem ground truth:** precisão@20. As 20 primeiras do ranking, um
jornalista diz quantas publicaria. É a hipótese H4, reaproveitada.

### Bloco D — CALIBRAÇÃO (S9) · último bloco de feature

| S | Escopo | Humano? | Gate |
|---|---|---|---|
| **S9** | Calibração medida (ECE + reliability diagram) sobre o corpus grande; gate de escalonamento passa a ser função de custo de erro, não regra fixa | baixo | ECE publicado; se > 0,15, **remover o número de confiança da UI** |

**Fim da S9 = congelamento de features.** Sem exceção.

### Bloco E — CONSOLIDAÇÃO (S10–S12)

| S | Escopo | Humano? | Gate |
|---|---|---|---|
| **S10** | Reconciliar **todos** os números (regra do `AGENTS.md`), regenerar boletim/distribuição/trajetórias, clean-room real, ablação final | baixo | invariantes I1–I5 verdes |
| **S11** | Narrativa: reescrever SUBMISSION/CHANGELOG/hot take com a curva completa das quedas; site e boletim com dados novos; push + Pages | médio | submissão coerente ponta a ponta |
| **S12** | **Vídeo** | **ALTO** | entregável fechado |

---

## 4. Ordem de sacrifício

Se o prazo apertar, corte **de baixo para cima**, nunca de cima para baixo:

1. **Bloco B (eleitoral)** — dói, mas a submissão sobrevive sem ele
2. **Bloco D (calibração)** — vira linha de roadmap
3. **Bloco C (priorização)** — só cortar se o boletim já estiver legível
4. **Bloco A (dados)** — **nunca corte.** É o que resolve a fraqueza real da
   submissão hoje, que é um denominador de 19 atos
5. **Bloco E** — nunca corte; sem ele nada do resto é entregável

Um corte que muita gente erra: cortar S3 (validação humana) para caber mais
feature. Isso transforma o corpus grande em corpus grande **e não confiável**, o
que é pior que o corpus pequeno de hoje.

---

## 5. Riscos

| Risco | Probabilidade | Mitigação |
|---|---|---|
| F1 cai e o instinto é "consertar" olhando os casos novos | **alta** | S4 congela o holdout-2 antes de rodar; `AGENTS.md` proíbe; queda é publicada como resultado |
| Validação humana da S3 estoura o tempo | alta | pré-rotulagem reduz a ~2–3 min/caso; se estourar, reduzir para 60 edições e manter a diversidade de UF |
| Camada eleitoral com base legal errada | média | rótulo "possível vedação — verificar" e fila humana obrigatória |
| Cross-municipal não acha nada | média | é resultado válido e publicável; não inventar sinal |
| Regressão silenciosa no meio do caminho | média | invariantes I1–I5 ao fim de cada sessão |
| Pipeline quebra em layout de UF nova | **alta** | esperado; documentar como falha observada → matéria-prima de hot take |

---

## 6. O que isto entrega ao produto

Ao fim das 12 sessões, o projeto deixa de ser demo e passa a ter:

- **Corpus 5× maior**, com diversidade real de estado e diagramação
- **Generalização medida**, não assumida (H1 respondida com número)
- **Rotulagem assistida provada ou refutada** (H2) — o que destrava toda escala futura
- **Uma capability nova** entregue sobre a arquitetura existente, com métrica própria
- **Curva de honestidade completa** — o ativo narrativo mais forte da submissão
