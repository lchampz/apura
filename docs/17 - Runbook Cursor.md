# 17 — Runbook Cursor ↔ Claude

> Protocolo de execução recursivo. Especificação e racional em
> [[16 - Ordens para o Orquestrador]]; achados em [[15 - Auditoria Pré-Submissão]].
> **Este documento é o executável.** O 16 explica por quê; o 17 diz como rodar.

## Divisão de papéis

| Papel | Quem | Faz | Não faz |
|---|---|---|---|
| **Planejador / auditor** | Claude (Opus) | Decide o que é verdade, julga honestidade de métrica, aprova mudança de escopo, lê os STATUS e emite o próximo passo | Execução mecânica em volume |
| **Executor** | Cursor | Edita arquivo, roda comando, propaga número, corrige erro de compilação, emite STATUS | Decidir se um número pode ser publicado |

O ciclo é: **eu emito um passo → você cola no Cursor → o Cursor executa e emite um
bloco STATUS → você cola o STATUS de volta para mim → eu emito o próximo passo.**

## O ciclo recursivo (por passo)

```
EXECUTAR ──► VERIFICAR ──► verde?
                 ▲            │ não
                 │            ▼
                 └──── AUTO-CORRIGIR (máx. 2 tentativas)
                              │ ainda vermelho
                              ▼
                          ESCALAR (emite STATUS: BLOQUEADO, para)
```

Duas tentativas de auto-correção. Na terceira falha o Cursor **para e escala** —
não tenta caminho alternativo por conta própria. Passo que exige julgamento de
honestidade de métrica escala na primeira dúvida, sem tentar.

## Invariantes globais

Reverificados ao fim de **todo** passo, não só no passo que os introduziu. É isto
que torna o processo recursivo: cada passo revalida todos os anteriores.

| # | Invariante | Comando |
|---|---|---|
| I1 | Testes verdes | `npm test` |
| I2 | Eval roda e reporta | `npm run eval -- --holdout` |
| I3 | Nenhum número em doc de juiz diverge do runtime | conferência manual contra a saída de I2 |
| I4 | Nenhum caminho citado em doc de juiz está inacessível após clone limpo | `git clone . /tmp/apura-check` |
| I5 | Nenhum segredo versionado | `git grep -I -n "sk-ant-" -- . ':!*.md'` deve voltar vazio |

Se um invariante quebrar num passo que não deveria tocá-lo, isso é regressão:
**parar e escalar**, não consertar de improviso.

## Bloco STATUS (o Cursor emite ao fim de cada passo)

```
=== STATUS Pn ===
PASSO: Pn — <título>
RESULTADO: OK | PARCIAL | BLOQUEADO
TENTATIVAS DE AUTO-CORREÇÃO: 0 | 1 | 2

FEITO:
- <mudança 1, com caminho de arquivo>
- <mudança 2>

VERIFICAÇÃO (saída literal, não parafraseada):
```
<colar saída do comando de verificação>
```

INVARIANTES: I1 <ok/falha> · I2 <ok/falha> · I3 <ok/falha> · I4 <ok/falha> · I5 <ok/falha>

NÚMEROS QUE MUDARAM:
- <métrica>: <antes> → <depois>   (ou "nenhum")

DECISÃO PENDENTE PARA O CLAUDE:
- <pergunta específica, ou "nenhuma">

PRÓXIMO PASSO SUGERIDO: Pn+1
=== FIM STATUS ===
```

## Quando o Cursor DEVE escalar sem tentar

1. Um número mudou e ele não sabe se o novo número pode ser publicado.
2. A correção exigiria mudar schema, gabarito, ou o conjunto de casos.
3. A correção exigiria adicionar dependência não prevista no passo.
4. Dois documentos discordam e não há como saber qual está certo pelo código.
5. Um invariante quebrou num passo que não deveria tocá-lo.
6. O passo exigiria julgar se uma alegação da submissão é honesta.

---

# Prompt de bootstrap

**Cole uma vez, no início da sessão do Cursor.** Reentrante: se a sessão cair,
cole de novo — ele relê o estado do disco em vez de assumir contexto.

```
Você é o executor de um runbook de refinamento pré-submissão de hackathon. O
planejamento é feito por outro modelo (Claude Opus) que audita seu trabalho pelos
blocos STATUS que você emite.

Leia agora, nesta ordem, e não comece nada antes de terminar a leitura:
1. docs/15 - Auditoria Pré-Submissão.md  (ou no vault:
   /Users/victor/Documents/documentacao/obsidian/Hackaton/)
2. docs/16 - Ordens para o Orquestrador.md
3. docs/17 - Runbook Cursor.md  ← o protocolo que você vai seguir
4. .squad/profile.md

Regras invioláveis desta sessão:
- CONGELAMENTO DE ESCOPO: nenhuma feature nova. Só integridade de entregável,
  honestidade de medição e reprodução. Se um passo parecer exigir feature nova,
  pare e escale.
- Você executa UM passo por vez. Ao terminar, emite o bloco STATUS no formato do
  documento 17 e PARA. Não encadeia passos por iniciativa própria.
- Máximo 2 tentativas de auto-correção por passo. Na terceira falha, emite
  STATUS: BLOQUEADO e para.
- Ao fim de todo passo, reverifica os cinco invariantes globais (I1–I5 do doc 17),
  inclusive os que o passo não tocou.
- NUNCA commite .env, chave de API, ou qualquer string começando com sk-ant-.
  Nunca ecoe o valor da chave em log, fixture, mensagem de commit ou saída.
- Todo número que você escrever em README.md, SUBMISSION.md, CHANGELOG.md ou
  REPRODUCTION.md vem de saída de comando que você acabou de rodar. Proibido número
  de memória, estimado, ou herdado de versão anterior do documento.
- Se você melhorar uma métrica de holdout, isso NÃO é vitória — é sinal de
  contaminação. Pare e escale.

Responda apenas "runbook carregado, aguardando P0" e espere o primeiro passo.
```

# Prompt de retomada

**Cole se a sessão do Cursor cair no meio.** Não assume contexto: reconstrói do
disco.

```
Retomando o runbook. Não assuma nada da sessão anterior.

1. Releia docs/17 - Runbook Cursor.md.
2. Rode `git log --oneline -15` e `git status --short`.
3. Rode os cinco invariantes globais (I1–I5) e me diga o estado de cada um.
4. Compare com a tabela de progresso do doc 17 e me diga qual foi o último passo
   concluído e qual é o próximo.
5. NÃO execute nada além disso. Emita um STATUS de diagnóstico e pare.
```

---

# Os passos

Ordem escolhida para evitar retrabalho: o baseline roda **antes** da reconciliação
de números, senão você reconcilia duas vezes.

## P0 — Regras permanentes

Cria `AGENTS.md` na raiz (o Cursor carrega automaticamente em toda sessão futura).

**Prompt:** execute a ordem O0 de `docs/16 - Ordens para o Orquestrador.md`,
criando `AGENTS.md` com exatamente o conteúdo especificado lá. Não altere mais nada.

**Verificação:** `test -f AGENTS.md && head -5 AGENTS.md`
**Aceite:** arquivo existe, e uma sessão nova do Cursor cita o congelamento de
escopo quando perguntada.

---

## P1 — Vendorizar o vault

Resolve A1 e A2. Independente de tudo, e o furo mais visível para o juiz.

**Prompt:** execute a ordem O1 de `docs/16`, integralmente, incluindo os cinco
sub-itens. Não pule a etapa 5 (validar que todo caminho `docs/...` citado em
SUBMISSION.md, README.md e CHANGELOG.md resolve para arquivo existente).

**Verificação:**
```bash
rm -rf /tmp/apura-check && git clone . /tmp/apura-check
ls /tmp/apura-check/docs/*.md | wc -l
grep -rn "submodule" README.md REPRODUCTION.md SUBMISSION.md
```
**Aceite:** clone limpo tem ≥16 `.md` em `docs/`; zero ocorrências de `submodule`.
**Escalar se:** algum arquivo do vault e do clone divergirem e não for óbvio qual é
o mais recente.

---

## P2 — Provider Anthropic no cliente LLM

Resolve A10. Desbloqueia P3. **`.env` já está configurado e gitignored.**

**Prompt:** execute o Passo 1 da ordem O5 de `docs/16` — apenas o Passo 1, pare
depois dele. Pontos que não podem ser negociados:
- SDK oficial `@anthropic-ai/sdk`, contra a Messages API (`client.messages.create`)
- **não** usar `/chat/completions` nem camada de compatibilidade OpenAI
- ler o texto dos blocos de `content` onde `type === "text"`
- ramificação real por `LLM_PROVIDER`; o caminho `openai` fica **intocado**
- a chave de cache de fixtures passa a incluir provider **e** modelo
- modelo padrão `claude-opus-5`, `max_tokens: 16000`, `thinking: {type: "adaptive"}`

**Verificação:** teste de fumaça com **um** caso pequeno, não os 20:
```bash
npm test
npx tsx -e "import('./packages/engine/src/llm/index.js').then(async m => console.log((await m.complete('Responda apenas: ok')).slice(0,80)))"
```
**Aceite:** retorna resposta real do modelo (não `[stub]`), testes verdes.
**Escalar se:** a chamada falhar com 401/403 (problema de chave, não de código) ou
se os testes existentes de `llm.test.ts` quebrarem — eles cobrem o caminho OpenAI
e não deveriam mudar.

---

## P3 — Rodar o baseline de verdade

Resolve A6 e A9. **É o passo que decide os 15 pts de Measured Improvement.**

**Prompt:** execute os Passos 2 e 3 da ordem O5 de `docs/16` (runner
`scripts/baseline-llm.ts` + flag `--baseline-dir` no eval). Antes de rodar os 20
casos, rode **1 caso** e me mostre o JSON produzido para eu validar o schema.
Depois de aprovado, rode os 20 e reporte tokens e custo total.

**Verificação:**
```bash
npm run baseline:llm
npm run eval -- --baseline-dir data/baseline-llm
```
**Aceite:** existe F1 do baseline calculado nos **mesmos 20 casos**, com o **mesmo
gabarito** e o **mesmo harness**.
**Custo esperado:** ~US$ 1,70 com `claude-opus-5`. Se passar de US$ 5, parar e
escalar — algo está sendo reenviado.
**Escalar se:** o parse de JSON falhar em mais de 3 casos (é sinal de que o prompt
precisa de `output_config`, decisão minha), ou se o F1 do baseline vier acima de
0.95 (aí o baseline está fazendo mais do que prompt único, e a comparação está
errada do outro lado).

---

## P4 — Desambiguar `baseline` vs `solution`

Hoje `data/solution/` guarda a **saída da solução**. `data/baseline-llm/` é o
baseline de comparação. (Renomeação concluída em P4.)
opostas no repo.

**Prompt:** execute o Passo 4 da ordem O5 de `docs/16`: renomeie `data/baseline/`
para `data/solution/`; `--baseline-dir` aponta para `data/baseline-llm/`.
para `data/solution/` e propague em todo código, script, teste e documento.
`data/baseline-llm/` passa a ser o único "baseline". Use `git mv` para preservar
histórico.

**Verificação:** `npm test && npm run eval -- --holdout && git grep -n "data/baseline\b"` (deve retornar vazio exceto `data/baseline-llm`)
**Aceite:** invariantes verdes e nenhuma referência órfã.

---

## P5 — Declarar a contaminação do holdout

Resolve A3. **Escala para mim antes de escrever qualquer texto de defesa.**

**Prompt:** execute a ordem O4 de `docs/16`, itens 1 a 3 (o item 4, holdout-2, fica
para depois de P8). Escreva a seção de contaminação e a nota metodológica, e me
mostre o texto **antes** de commitar — o julgamento de como declarar isso é meu,
não seu.

**Aceite:** `HOLDOUT.md` nomeia o commit e a regra violada; `SUBMISSION.md` reporta
0.879 e 0.987 lado a lado, com o 0.879 rotulado como o número defendido.

---

## P6 — Reconciliar todos os números de uma vez

Resolve A4 e A5. Vem **depois** de P3 e P5 para não reconciliar duas vezes.

**Prompt:** execute a ordem O2 de `docs/16` integralmente. Comece pelo item 2 —
liste **todas** as ocorrências de número de métrica com arquivo e linha **antes**
de editar qualquer coisa, e me mostre a lista. Só depois edite.

Números conhecidos que estão errados hoje: escalonamento humano 35% (real: 5%);
"20 cases" onde o eval cobre 13; a tabela antes/depois inteira, que muda com P3.

**Verificação:** rodar `npm run eval -- --holdout` e conferir cada número citado
nos docs contra a saída.
**Aceite:** invariante I3 verde. Bloco de saída do eval em `SUBMISSION.md` é cópia
literal do terminal, datada.
**Escalar se:** a queda de 35% para 5% no escalonamento for regressão real na fila
de revisão humana e não só doc velho — isso afeta os ground rules e é decisão minha.

---

## P7 — Caminho único de reprodução

**Prompt:** execute a ordem O3 de `docs/16`.
**Verificação:** `grep -n "make " README.md REPRODUCTION.md` → must return no matches (P14).
**Aceite:** um único caminho no fluxo principal; `make` só na seção final marcada
como referência congelada.

---

## P8 — Ampliar corpus *(sacrificável)*

**Este é o passo que você corta se o relógio apertar.** Ver nota de cronograma
abaixo.

**Prompt:** execute a ordem O6 de `docs/16`. Comece pelo item 1 (descobrir por que
7 dos 20 casos não são cobertos) e me reporte antes de coletar caso novo — pode ser
gabarito incompleto, que é ganho barato.

**Escalar se:** rotular caso novo exigir julgamento sobre o que conta como "ato
relevante". Esse critério é meu.

---

## P9 — Clean-room real

**Prompt:** execute a ordem O7 de `docs/16`. Diretório temporário fora da árvore,
sem reaproveitar `node_modules`, sem chave de API, sem rede.
**Aceite:** `REPRODUCTION.md` contém saída de execução real, datada, com versão de
Node e tempo.

---

## P10 — Hot take

**Prompt:** execute a ordem O8 de `docs/16`. Me mostre o texto antes de commitar.
**Depende de:** P5 concluído.

---

## P11 — Vídeo

**Prompt:** execute a ordem O9 de `docs/16`. Só depois de P0–P10 verdes.

---

# Tabela de progresso

O Cursor atualiza esta tabela ao fim de cada passo, no próprio arquivo.

| Passo | Título | Status | Invariantes | Nota |
|---|---|---|---|---|
| P0 | Regras permanentes | ✅ | I1–I5 ok | `AGENTS.md` |
| P1 | Vendorizar o vault | ✅ | I1–I5 ok | submódulo removido, 20 .md no clone |
| P2 | Provider Anthropic | ✅ | I1–I5 ok | `@anthropic-ai/sdk`, verificado na API |
| P3 | Baseline de verdade | ✅ | I1–I5 ok | **baseline F1 0.447 vs solução 0.990** |
| P4 | Desambiguar baseline/solution | ✅ | I1–I5 ok | `data/solution/`, sem regressão |
| P5 | Declarar contaminação | ✅ | I1–I5 ok | defende 0.879 |
| P6 | Reconciliar números | ✅ | I1–I5 ok | 35%→5%, 0.556→0.447, 56→65 |
| P7 | Caminho único | ✅ | I1–I5 ok | Node único, Node 22 |
| P8 | Ampliar corpus | ⬜ | — | **sacrificável** — não executado |
| P9 | Clean-room | ✅ | I1–I5 ok | pegou `npm run build` faltando |
| P10 | Hot take | ✅ | I1–I5 ok | contaminação como manchete |
| P11 | Vídeo | ⬜ | — | último — gravação do usuário |

# Nota de cronograma

O vídeo é o único entregável obrigatório ainda aberto, e agora está atrás de dez
passos. Defina um horário-limite no relógio a partir do qual você grava com o que
tiver. A ordem de sacrifício, do mais descartável para o menos:

**P8 (corpus) → P9 (clean-room) → P7 (caminho único).**

**P1, P3, P5 e P6 não são sacrificáveis** — são os que impedem a submissão de
afirmar coisas que não se sustentam.
