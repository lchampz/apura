# FinOps e Modelos

> Princípio: o maior gasto de token num hackathon é **retrabalho** — sessões
> longas re-explicando contexto e implementação refeita por spec vaga.
> Spec verificável + sessão curta por card economiza mais que troca de modelo.

## Divisão pensar × executar

| Situação | Tipo de modelo | Exemplos |
|---|---|---|
| Decisão estrutural, análise de falha do eval, RFC, veredito de QA, hot take | Thinking alto (Opus / codex high) | poucas chamadas, alto impacto |
| Card especificado, testes, boilerplate, docs, refactor mecânico | Executor rápido (Composer / Sonnet medium) | volume alto |
| Glue trivial, formatação, commit | Rápido/barato (Haiku / fast) | quase grátis |

**Heurísticas de troca:**
- Critério de aceite claro + caminho conhecido → executor.
- Executor falhou 2× na mesma coisa → **pare e suba** para thinking.
- Thinking fechou a decisão → **desça** imediatamente para executor.

## Cadeia de fallback

1. Normal: thinking p/ decisão, executor p/ código.
2. Saldo apertando: thinking **só** para análise de eval e vereditos.
3. Emergência: modelo econômico para tudo, com RFC ainda mais rígida
   (a spec compensa a queda de capacidade do modelo).

## Estratégia híbrida do pipeline (R2)

> **Regra:** LLM barato só no ambíguo; regras no volume.

| Estágio | Quem processa | Quando usa LLM |
|---|---|---|
| Segmentação / classificação inicial | Regras + regex (`leitor`, `classificador`) | Só se bloco sem `Código Identificador` ou tipo incerto |
| Validação CNPJ, datas, aritmética | Determinístico | Nunca |
| Verificação adversarial | Regras primeiro; LLM barato se evidência parcial | Ambíguo: trecho existe mas não casa literalmente |
| Embedding claim↔trecho (R2) | Modelo local/API barata | Só candidatos que passaram camadas 1–2 com confiança média |
| Editor / redação boletim | LLM barato ou template | Só atos já validados; nunca no PDF inteiro |

**Heurística de escalonamento:** confiança < limiar OU gravidade alta → fila humana
("Em apuração") sem gastar modelo caro. Métrica vira linha do eval (R1).

**Anti-overfit de token:** não rodar LLM no eval completo em cada commit; dev 8
casos para tuning, holdout 5 só no fim de iteração.

## FinOps do produto (vira métrica do rubric!)

- Extração com modelo barato + verificador → "custo por diário" baixo é feature.
- Validação determinística (CNPJ, aritmética, datas) custa zero token.
- Fixtures: cachear respostas LLM durante dev; reexecutar pipeline sem pagar.
- Debug nos 3 casos representativos; eval dev (8) em cada card; holdout (5) + eval
  completo só em fim de iteração.

## Táticas de sessão

- Sessão nova por card; contexto acumulado é custo crescente e qualidade caindo.
- Subagentes para exploração — contexto do agente principal fica enxuto.
- Referenciar caminho de arquivo, não colar conteúdo grande no chat.

## Log de saldo (preencher no fim de cada dia)

| Checkpoint | Saldo/uso observado | Nível de fallback | Ação |
|---|---|---|---|
| D1 fim | _pendente_ | 1 | _pendente_ |
| R1 fim | _pendente_ | 1 | reservar para LLM híbrido R2 |
| R2 fim | _pendente_ | _pendente_ | _pendente_ |
| R3 12h (freeze) | _pendente_ | _pendente_ | reservar tokens p/ vídeo e docs |
