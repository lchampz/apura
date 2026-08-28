# 16 — Ordens para o Orquestrador

> Ordem de trabalho derivada de [[15 - Auditoria Pré-Submissão]].
> Executor: Cursor. Cada ordem é colável como prompt, tem **critério de aceite
> verificável** e **comando de verificação**. Não avance para a ordem seguinte sem
> a verificação passando.
>
> **Congelamento de escopo:** nenhuma feature nova até O8. Todo o esforço restante
> é integridade, medição e reprodução. O vídeo é a última ordem, por decisão — ele
> filma o produto refinado, não o produto em refinamento.

## Ordem de execução

| # | Ordem | Eixo | Bloqueia |
|---|---|---|---|
| O0 | Regras permanentes no orquestrador | Processo | Todas |
| O1 | Vendorizar o vault — matar o submódulo | Reprodução | Entrega |
| O2 | Reconciliar números doc ↔ runtime | Integridade | Entrega |
| O3 | Caminho único de reprodução (Node) | Reprodução | O7 |
| O4 | Re-declarar o holdout honestamente | Medição | O6 |
| O5 | **Rodar o baseline de verdade** | Medição | **Entrega** |
| O6 | Ampliar corpus | Medição | — |
| O7 | Clean-room real com output colado | Reprodução | O8 |
| O8 | Reescrever o hot take | Narrativa | O9 |
| O9 | Vídeo | Entregável | — |

---

## O0 — Regras permanentes no orquestrador

Sem isto, as ordens seguintes são desfeitas pela próxima sessão do agente. Crie
`AGENTS.md` na raiz do repo da solução (o Cursor lê automaticamente; se preferir,
duplique como `.cursorrules`).

**Conteúdo a criar:**

```markdown
# Regras do agente — Apura (hackathon micro1)

## Congelamento
Estamos em fase de refinamento pré-submissão. NÃO adicionar feature nova.
Todo trabalho é: integridade de entregável, honestidade de medição, reprodução.
Se uma tarefa parecer exigir feature nova, pare e pergunte.

## Regra de ouro da medição
NUNCA ajustar heurística (classifier, reader, verifier, ranking, filtros) olhando
resultado de caso que esteja em holdout. Casos de holdout constam em
`data/gabarito/HOLDOUT.md`. Se um ajuste melhorar holdout, isso não é vitória —
é sinal de contaminação e precisa ser declarado, não celebrado.

## Regra de ouro da documentação
Todo número que aparece em README.md, SUBMISSION.md, CHANGELOG.md ou REPRODUCTION.md
vem de saída de comando colada, com a data em que foi gerada. Proibido número de
memória, número estimado ou número herdado de versão anterior do doc.

Se `npm run eval` mudar QUALQUER número, atualizar todos os documentos que citam
esse número NO MESMO COMMIT. Não existe "congelar métrica" e mexer no pipeline
depois.

## Portão antes de fechar qualquer card
```bash
npm test
npm run eval -- --holdout
```
Ambos verdes, e nenhum número divergente de doc. Só então commitar.

## Evidência acessível
Nenhum documento voltado ao juiz (README, SUBMISSION, REPRODUCTION, CHANGELOG)
pode apontar evidência para caminho que o juiz não consiga abrir após um
`git clone` limpo. Se a evidência vive no vault, ela precisa estar versionada
dentro do repo.

## Idioma
Docs de juiz (README, SUBMISSION, REPRODUCTION, CHANGELOG): inglês.
Docs internos e comentários de negócio: português BR.
Excertos de diário oficial: sempre português, nunca traduzir.

## Fronteiras invioláveis (ADRs)
Sem crawler próprio (só API Querido Diário). Sem julgamento de legalidade.
Sem auto-envio a WhatsApp/email. Demo sempre funciona offline.
```

**Aceite:** `AGENTS.md` existe na raiz e a sessão do Cursor o cita quando
questionada sobre o congelamento de escopo.

---

## O1 — Vendorizar o vault (bloqueante)

Resolve [[15 - Auditoria Pré-Submissão]] A1 e A2 de uma vez.

**Prompt para o Cursor:**

```
O submódulo `docs/` aponta para um caminho absoluto na máquina do autor
(/Users/victor/Documents/documentacao/obsidian/Hackaton). Para qualquer pessoa que
clone o repo, `docs/` vem vazio e `git submodule update --init docs` falha. Isso é
grave porque SUBMISSION.md aponta evidência de rubric para dentro de docs/.

Faça:
1. Remova o submódulo: desregistre em .gitmodules e .git/config, remova do índice
   (git rm --cached docs), apague .git/modules/docs.
2. Copie os arquivos .md do vault para docs/ como arquivos normais versionados.
   Use a versão mais recente entre o vault e o clone atual — o clone (b1c1f78) está
   à frente do vault (671c08a); o clone tem 16 .md e o vault 14. Não perca
   "13 - Distribuição e Canais.md" nem "14 - Node Architecture.md".
3. Adicione docs/README.md explicando em inglês que é um snapshot do vault de
   planejamento, versionado no repo para que os juízes consigam abrir.
4. Remova de README.md e REPRODUCTION.md toda instrução de `git submodule`,
   incluindo o --recurse-submodules do comando de clone. Remova a nota que admite
   que o .gitmodules aponta para caminho local (REPRODUCTION.md linha ~23) — ela
   deixa de fazer sentido.
5. Verifique que todo link para docs/ citado em SUBMISSION.md, README.md e
   CHANGELOG.md resolve para um arquivo existente.
```

**Verificação:**

```bash
git clone . /tmp/apura-check && ls "/tmp/apura-check/docs/" | wc -l
grep -rn "submodule" README.md REPRODUCTION.md SUBMISSION.md
```

**Aceite:** clone limpo tem `docs/` populado; zero ocorrências de `submodule` nos
docs de juiz; todo caminho `docs/...` citado existe no clone.

---

## O2 — Reconciliar números doc ↔ runtime (bloqueante)

Resolve A4 e A5.

**Prompt para o Cursor:**

```
SUBMISSION.md afirma "Human escalation 35.0% (7/20 acts)". A saída real de
`npm run eval` é "Human escalation 5.0% (1/20 acts)", e a contagem direta em
data/solution/*.json confirma 1 escalado em 20 atos. O documento está errado.

Além disso, SUBMISSION.md vende "20 versioned cases" mas o eval reporta
"Cases covered 13".

Faça:
1. Rode `npm test` e `npm run eval -- --holdout` e capture a saída literal.
2. Varra README.md, SUBMISSION.md, CHANGELOG.md, REPRODUCTION.md e docs/ atrás de
   TODO número de métrica (F1, acurácia de campos, escalonamento, contagem de
   testes, contagem de casos). Liste cada ocorrência com arquivo e linha antes de
   editar.
3. Substitua cada um pelo valor real da saída capturada. Onde o número mudou de
   forma relevante, não apague o histórico: registre a correção no CHANGELOG.md.
4. Onde o doc diz "20 casos", explicite a distinção: 20 casos versionados,
   13 cobertos pelo eval, 19 atos esperados no gabarito. Não esconda o denominador.
5. Cole no SUBMISSION.md o bloco de saída literal do eval com a data de geração,
   substituindo o bloco antigo.
6. Se a queda de 35% para 5% no escalonamento indicar regressão real na fila de
   revisão humana (e não só doc velho), abra isso explicitamente e investigue
   antes de fechar — a fila humana é o que atende os ground rules de aprovação.
```

**Verificação:** rodar o eval e conferir cada número citado nos docs contra a saída.

**Aceite:** zero divergências. O bloco de saída em SUBMISSION.md é cópia literal do
terminal, datado.

---

## O3 — Caminho único de reprodução

Resolve A7. A paridade Node está confirmada (65 testes verdes, F1 0.990 global /
0.987 holdout), então a hesitação no README não tem mais justificativa técnica.

**Prompt para o Cursor:**

```
README.md oferece dois caminhos de reprodução (npm e make/Python) e chama o Python
de "highest parity today". A paridade Node já foi confirmada: 65 testes passando,
F1 global 0.990, train 1.000, holdout 0.987 — idêntico ao Python.

Faça:
1. README.md e REPRODUCTION.md passam a ter UM caminho: Node. Sequência única e
   copiável: npm install / npm test / npm run eval -- --holdout / pipeline / site.
2. Mova toda instrução `make` para uma seção final curta rotulada
   "Legacy Python reference (frozen, not required)", deixando explícito que não é
   necessária para avaliar nada.
3. Confirme que o Makefile não é citado em nenhum caminho principal.
4. Verifique que o .nvmrc e o campo engines do package.json batem (Node 22 LTS) e
   que o README declara a versão exata.
```

**Aceite:** o juiz consegue ir de clone a métrica sem tomar uma decisão.

---

## O4 — Re-declarar o holdout honestamente

Resolve A3. **Esta é a ordem que decide entre pódio e primeiro lugar.**

**Prompt para o Cursor:**

```
O holdout foi contaminado: o commit 45a9bf6 ("Melhora holdout Teresina com ranking
fiscal e filtros genéricos") ajustou heurísticas para casos de Teresina, que estão
no holdout, e SUBMISSION.md reporta a melhoria resultante (holdout 0.879 → 0.987)
como conquista. A regra em data/gabarito/HOLDOUT.md proíbe exatamente isso.

Não apague o histórico e não reverta o código. Declare.

Faça:
1. Em data/gabarito/HOLDOUT.md, adicione uma seção "Contaminação declarada (R3)"
   nomeando o commit, quais casos foram afetados (2211001_*) e qual regra foi
   violada.
2. Em SUBMISSION.md, na tabela de Measured Improvement, reporte DOIS números lado
   a lado, com rótulo explícito:
      - F1 holdout pré-tuning (limpo, honesto): 0.879
      - F1 holdout pós-tuning (contaminado, informativo): 0.987
   O número que a submissão defende como resultado é 0.879.
3. Adicione uma nota metodológica curta explicando por que um holdout tocado por
   tuning deixa de ser holdout, e por que a submissão prefere reportar o número
   menor.
4. Se houver tempo depois de O6, monte um holdout-2: casos novos, rotulados,
   nunca vistos pelo pipeline, congelados antes de qualquer ajuste. Rode uma vez,
   reporte o número, não toque mais.
```

**Aceite:** nenhum leitor consegue acusar o projeto de inflar métrica — porque o
projeto acusou a si mesmo primeiro, com precisão.

---

## O5 — Rodar o baseline de verdade (promovida a bloqueante)

Resolve A6, **A9** e **A10**. Era "melhorar a comparação"; virou **construir a
comparação**, porque hoje ela não existe.

### O que mudou

O baseline de F1 = 0.556 foi medido em **3 casos / 2 atos esperados**; a solução é
medida em 13 casos / 19 atos. O `CHANGELOG.md` afirma "same 20 versioned gazette
cases" cinco linhas antes de revelar "3 cases". A tabela antes/depois que sustenta
os 15 pts de *Measured Improvement* não é uma comparação válida.

Além disso o artefato do baseline não existia: `data/solution/` guardava a **saída da
solução**, não o baseline — o número 0.556 não é reproduzível por ninguém.

### Custo e viabilidade (medidos)

Corpus completo: 20 arquivos `.txt`, 487.928 caracteres ≈ **139k tokens de input**.
Maior caso: 148k chars (~37k tokens) — cabe folgado na janela de 1M.

| Modelo | Input (139k) | Output (~40k) | Total por rodada |
|---|---|---|---|
| `claude-opus-5` ($5 / $25 por 1M) | ~$0.70 | ~$1.00 | **~$1.70** |
| `claude-sonnet-5` ($2 / $10 por 1M) | ~$0.28 | ~$0.40 | ~$0.68 |

**Rodar o baseline honesto nos 20 casos custa menos de dois dólares.** Não há
argumento de custo para não fazer.

### Bloqueio técnico a resolver antes

O cliente em `packages/engine/src/llm/index.ts` só fala OpenAI
(`/chat/completions`, `Authorization: Bearer`, `choices[0].message.content`,
padrão `gpt-4o-mini`). Uma chave `sk-ant-*` não funciona nele.

**Prompt para o Cursor:**

```
Contexto: o baseline reportado (F1=0.556) foi medido em 3 casos / 2 atos esperados,
enquanto a solução é medida em 13 casos / 19 atos. A tabela antes/depois do
CHANGELOG.md e do SUBMISSION.md não é uma comparação válida, e o CHANGELOG se
contradiz internamente (linha 10 diz "same 20 versioned gazette cases", linha 15
diz "3 cases"). Antes de P4, `data/solution/` (ex-`data/baseline/`) continha a saída da SOLUÇÃO, não do
baseline — o artefato do baseline não existe.

Objetivo: produzir um baseline real, nos mesmos 20 casos, com o mesmo gabarito e o
mesmo harness de eval.

Passo 1 — provider Anthropic no cliente LLM.
packages/engine/src/llm/index.ts é OpenAI-shaped e ignora a variável LLM_PROVIDER
que o .env.example já declara. Adicione ramificação real por LLM_PROVIDER:
- provider "openai": mantém o comportamento atual, intocado
- provider "anthropic": usa o SDK oficial @anthropic-ai/sdk (npm i @anthropic-ai/sdk)
  contra a Messages API. Modelo padrão claude-opus-5, max_tokens 16000,
  thinking {type:"adaptive"}. NÃO use camada de compatibilidade OpenAI nem
  /chat/completions — use client.messages.create e leia o texto dos blocos de
  content com type === "text".
Mantenha o cache de fixtures existente funcionando igual para os dois providers, e
inclua o provider e o modelo na chave de cache (hoje a chave é model+prompt; dois
providers com mesmo nome de modelo colidiriam).
Isso também torna verdadeira a afirmação "cliente provider-agnostic" que já está
em .squad/profile.md e no .env.example.

Passo 2 — runner do baseline.
Crie scripts/baseline-llm.ts (npm run baseline:llm) que:
- lê os 20 data/cases/*.txt
- monta o prompt de baseline/prompt.md com {conteudo_diario} substituído, SEM
  nenhuma outra etapa: sem validadores, sem verificador, sem ranking, sem memória,
  sem filtros. É prompt único, uma chamada por caso.
- faz parse do JSON retornado e grava em data/baseline-llm/{case_id}.json no MESMO
  schema que o eval já consome (EditionSchema)
- grava a resposta bruta como fixture em data/fixtures/baseline-llm/ para que a
  reprodução seja offline depois
- loga tokens de input/output por caso e o custo total ao final

Passo 3 — avaliar pelo mesmo harness.
Estenda scripts/eval.ts com uma flag --baseline-dir para apontar o harness a
data/baseline-llm/ em vez de data/solution/. Rode:
  npm run eval -- --baseline-dir data/baseline-llm
Nenhuma outra diferença: mesmo gabarito, mesmos 20 casos, mesmo cálculo de F1.

Passo 4 — renomear para eliminar a ambiguidade.
"baseline" hoje nomeia duas coisas opostas. Renomeie data/baseline/ para
data/solution/; propague em todo o repo. (Concluído em P4.)
data/solution/ (ou data/pipeline-output/) e propague em código, scripts e docs.
data/baseline-llm/ passa a ser o único "baseline".

Passo 5 — propagar os números.
Atualize CHANGELOG.md e SUBMISSION.md com o F1 real do baseline LLM nos 20 casos.
Corrija a contradição da linha 10 do CHANGELOG. Se o delta encolher, ótimo — é o
delta verdadeiro. Registre no CHANGELOG que o baseline anterior (0.556) foi medido
em 3 casos e por isso não era comparável; não apague a linha, marque-a como
retirada e explique.

Restrições:
- LLM_API_KEY vem do .env local; o .env está gitignored e NUNCA deve ser commitado.
- Não commite a chave em fixture, log, README ou mensagem de commit.
- O MESMO modelo deve ser usado no baseline e no caminho híbrido da solução. Se a
  solução roda com um modelo e o baseline com outro, você está medindo modelo, não
  arquitetura — e a comparação volta a ser inválida.
```

**Configuração do `.env` (feita por você, não pelo agente):**

```
LLM_PROVIDER=anthropic
LLM_API_KEY=<a chave>
LLM_MODEL=claude-opus-5
APURA_USE_FIXTURES=0
```

**Verificação:**

```bash
npm run baseline:llm
npm run eval -- --baseline-dir data/baseline-llm
```

**Aceite:** existe um baseline executado nos **mesmos 20 casos**, com o **mesmo
gabarito** e o **mesmo harness**; a tabela antes/depois compara denominadores
iguais; e a palavra "baseline" nomeia uma coisa só no repo.

**Se o passo 1 falhar por qualquer motivo:** o fallback NÃO é publicar a tabela
atual. É rebaixar a alegação — renomear o baseline para "deterministic keyword
baseline", declarar em quantos casos ele foi medido (3), e remover a tabela
antes/depois de F1 do SUBMISSION.md, substituindo por uma afirmação que os dados
sustentem. Um número menor e verdadeiro é recuperável; uma comparação inválida
descoberta pelo juiz não é.

## O6 — Ampliar corpus

Resolve A5. Maior ROI de medição se sobrar tempo.

**Prompt para o Cursor:**

```
O eval cobre 13 dos 20 casos e tem apenas 19 atos esperados no gabarito. Com 19
atos, um único erro move o F1 em ~5pp — F1=0.990 é ruído com aparência de precisão.

Faça, nesta ordem:
1. Investigue por que 7 dos 20 casos não são cobertos ("Cases covered 13"). Se for
   gabarito ausente ou incompleto, complete o gabarito. Ganho barato.
2. Só depois, colete casos novos via `npm run collect` de municípios já declarados
   em docs/08, com diagramação variada, e rotule à mão.
3. Meta mínima: 20 casos cobertos e 40+ atos esperados.
4. Todo caso novo entra como holdout congelado e é rotulado ANTES de rodar o
   pipeline nele. Nunca rotular olhando a saída do pipeline.
5. Re-rode o eval e propague os números (regra de O2).
```

**Aceite:** denominador grande o suficiente para o F1 significar alguma coisa.

---

## O7 — Clean-room real com output colado

**Prompt para o Cursor:**

```
REPRODUCTION.md afirma reprodução em ambiente limpo, mas isso precisa ser
executado de verdade, não afirmado.

Faça:
1. Clone o repo num diretório temporário fora da árvore de trabalho.
2. Sem reaproveitar node_modules, rode a sequência exata do README: npm install,
   npm test, npm run eval -- --holdout.
3. Cole a saída literal — incluindo versão de Node, tempo de execução e
   contagem de testes — dentro de REPRODUCTION.md, datada.
4. Se qualquer passo falhar ou exigir algo não documentado (versão de Node,
   ferramenta, variável de ambiente), corrija o documento, não o ambiente.
5. Confirme que roda sem nenhuma chave de API e sem rede.
```

**Aceite:** a seção de reprodução mostra evidência de execução, não promessa.

---

## O8 — Reescrever o hot take

Resolve A8. Depende de O4 estar feito.

**Prompt para o Cursor:**

```
O hot take atual em docs/07 e em SUBMISSION.md ("validadores determinísticos batem
modelos maiores") é verdadeiro e genérico — vale os 5 pts nominais e nada além.

Reescreva tendo como peça central a contaminação de holdout declarada em O4:

  "Ajustei heurísticas olhando o holdout e a métrica subiu 11 pontos. O número era
   mentira. Aqui está o holdout limpo, aqui está o número real, e aqui está o que
   isso ensina sobre construir eval antes de construir solução."

Estruture em: o que aconteceu (com o commit nomeado) → por que passou despercebido
→ como foi detectado → qual é o número honesto → que regra de processo saiu disso
(a regra em AGENTS.md criada em O0).

Mantenha o insight determinístico como segundo parágrafo, subordinado. Ele é
suporte, não manchete.
```

**Aceite:** o hot take é algo que nenhum outro submission conseguiria copiar,
porque é específico do que este projeto viveu.

---

## O9 — Vídeo (última ordem)

Só depois de O1–O8 verdes.

**Prompt para o Cursor:**

```
Atualize docs/10 - Roteiro do Vídeo e VIDEO.md para refletir o produto pós-refino.
Mudanças obrigatórias em relação ao roteiro atual:
- todos os números citados vêm da saída de eval pós-O2 e pós-O6
- o segmento de resultado apresenta o holdout honesto (0.879 ou o número do
  holdout-2), não o contaminado
- o hot take narrado é o de O8
- a demo de reprodução mostra o caminho único Node de O3
Estrutura: problema → baseline → execução real → comparação → changelog →
experimento removido. Teto de 5 minutos.
```

**Aceite:** roteiro consistente com o repo. Depois grava.

---

## Como saber que acabou

```bash
npm test                      # verde
npm run eval -- --holdout     # números batem com todos os docs
git clone . /tmp/x && ls /tmp/x/docs   # vault acessível
grep -rn "submodule" README.md SUBMISSION.md REPRODUCTION.md   # vazio
```

Mais: nenhum número em documento de juiz sem saída de comando colada ao lado, e o
holdout defendido é o limpo.
