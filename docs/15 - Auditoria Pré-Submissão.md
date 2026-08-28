# 15 — Auditoria Pré-Submissão

> Auditoria externa feita em 2026-08-28 ~15:40, rodando os comandos reais do repo
> (não apenas lendo docs). Ordem de trabalho derivada: [[16 - Ordens para o Orquestrador]].
> **Regra desta auditoria:** todo achado tem evidência colada de saída de comando ou
> de arquivo. Nada aqui é opinião de estilo.

## Veredito curto

A tese do produto está certa e não deve ser pivotada. O risco do projeto **não é a
ideia — é a credibilidade da medição e a integridade dos entregáveis**. Todos os
achados abaixo são auto-infligidos e corrigíveis sem escrever feature nova.

| Eixo | Estado | Risco |
|---|---|---|
| Problema / valor / originalidade | Forte | Baixo |
| Engenharia do agente | Forte | Baixo |
| Reprodutibilidade | **Quebrada para terceiros** | **Alto** |
| Medição / melhoria medida | **Contaminada, inconsistente e sem comparação válida** | **Crítico** |
| Hot take | Genérico | Médio (oportunidade) |
| Vídeo | Não gravado (por decisão: último) | Cronograma |

## Contexto temporal

45 commits entre 12:59 e 15:36 (2h37). O volume entregue está muito à frente da
média esperada para o tempo decorrido. Isso é a vantagem competitiva real — e é
exatamente por isso que o esforço restante deve ir para **defender** o que existe,
não para ampliar superfície.

---

## A1 — Submódulo `docs/` é inacessível para o juiz (bloqueante)

**Evidência:**

```bash
git config --file .gitmodules --get submodule.docs.url
# /Users/victor/Documents/documentacao/obsidian/Hackaton
```

A URL do submódulo é um **caminho absoluto na máquina do autor**. Qualquer pessoa
que clone o repo recebe `docs/` vazio, e o comando que o README manda rodar falha:

- `README.md:51` → `git submodule update --init docs`
- `REPRODUCTION.md:48` → `git clone --recurse-submodules ...`

**Por que é o achado mais grave:** `SUBMISSION.md` aponta evidência de rubric para
dentro do vault em pelo menos quatro lugares — arquitetura (`docs/03`), hot take
(`docs/07`), distribuição (`docs/13`), ADR log. São justamente os critérios de
maior peso (30 + 20 + 5 pts). O juiz clica, não abre, e o que era evidência vira
afirmação sem lastro.

`REPRODUCTION.md:23` já reconhece o problema ("may point at a local path on the
author's machine") e tenta mitigar chamando o vault de opcional. Isso resolve o
*erro de comando*, mas não resolve a *evidência perdida* — e admitir a falha no
guia de reprodução sem consertá-la é pior do que consertar.

**Decisão recomendada:** vendorizar. Copiar os `.md` do vault para `docs/` como
arquivos normais versionados no repo principal, remover o submódulo. O vault
continua sendo onde você pensa; `docs/` passa a ser um snapshot publicado. Um
hackathon não precisa da elegância de dois repositórios — precisa que o juiz
consiga abrir o arquivo.

Alternativa aceitável: publicar o vault como repo público no GitHub e trocar a
URL. Mais elegante, mais passos, mesmo resultado para o juiz.

---

## A2 — O vault que você lê no Obsidian está desatualizado

**Evidência:**

```
vault  (Obsidian)        671c08a  docs: pivot D2/D3 → refinamento R1–R3
docs/  (clone no repo)   b1c1f78  docs: add Node architecture spec (ADR-006 companion)
```

São dois working trees do mesmo repo git, divergentes. O `docs/` do repo tem 16
arquivos `.md`; o vault tem 14 — faltam no vault, entre outros, `13 - Distribuição
e Canais` e `14 - Node Architecture`.

**Consequência prática:** você está tomando decisão no Obsidian lendo uma versão
anterior do seu próprio raciocínio. Se A1 for resolvido por vendorização, esta
divergência desaparece por construção (passa a existir um único fluxo:
vault → cópia para `docs/`).

---

## A3 — Holdout contaminado por tuning

**Evidência — commit do próprio projeto:**

```
45a9bf6 15:10  Melhora holdout Teresina com ranking fiscal e filtros genéricos.
```

**Evidência — `SUBMISSION.md`:**

> Caminho B (ranking + Teresina filters): holdout **0.879 → 0.987** (+0.108)

**Evidência — `data/gabarito/HOLDOUT.md`, regra escrita pelo próprio projeto:**

> Ajuste de heurísticas (`classificador`, `leitor`, `verificador`) só olhando casos
> **train**. Holdout e expansão R1 são intocáveis para tuning.

Teresina (`2211001_*`) está no holdout. Foram ajustadas heurísticas para melhorar
Teresina, e a melhoria foi medida no holdout. A regra foi escrita e depois violada,
e a violação está documentada como se fosse conquista.

**Impacto:** ataca diretamente *Measured Improvement* (15 pts) e respinga em *Agent
Solution & Engineering* (30 pts), porque o que a rubric está medindo ali é
disciplina de avaliação. Um juiz com background em ML identifica isso rápido, e a
partir daí desconta todos os outros números por suspeita de contágio.

**O número honesto que você tem hoje é 0.879**, não 0.987.

---

## A4 — Documentação afirma número que o runtime não produz

**Evidência — `SUBMISSION.md`:**

> Human escalation — **35.0% (7/20 acts)**

**Evidência — saída real de `npm run eval` (2026-08-28 15:40):**

```
F1                  0.990
Field accuracy      0.910
Human escalation    5.0% (1/20 acts)
```

**Verificação independente** (contagem direta em `data/baseline/*.json`,
critério `em_apuracao === true || verificado === false`):

```
atos baseline: 20   escalados: 1
```

O runtime está certo; o documento congelou 35% e nunca foi reconciliado após a
regeneração do baseline. Como a fila de revisão humana é o argumento que atende os
*ground rules* de aprovação humana, esse número aparece na narrativa inteira.

**Este é o achado mais barato de corrigir e o mais caro de deixar.** O juiz roda o
comando, vê 5%, lê 35% no documento, e a pergunta que ele passa a fazer sobre o
resto do projeto é "o que mais aqui não bate?".

---

## A5 — Cobertura real do corpus é menor do que a anunciada

**Evidência — mesma saída de eval:**

```
Cases downloaded    20
Gabaritos           20
Cases covered       13
Expected acts       19
```

`SUBMISSION.md` vende "20 versioned cases, same ground truth". O eval cobre **13**.
E o denominador estatístico real são **19 atos esperados** — com 19 atos, um único
erro move o F1 em torno de 5 pontos percentuais. F1 = 0.990 nessa escala é ruído
com aparência de precisão.

O [[06 - Diário de Bordo]] já havia registrado o diagnóstico correto às 17:32
("corpus ainda pequeno e homogêneo; risco alto de overfit; juiz não pontua número
inflado") — e a execução seguinte foi perseguir o número em vez de ampliar a base.

---

## A6 — O baseline é um espantalho

`baseline/prompt.md` é um prompt de LLM bem escrito. Mas o baseline que efetivamente
roda e produz F1 = 0.556 é **regex/keywords offline** — o prompt nunca é executado
contra um modelo.

Comparar pipeline agêntico completo contra regex burro e reportar 0.556 → 0.990 não
é comparação justa. O baseline que o juiz tem na cabeça ao ler "single prompt
baseline" é *esse prompt, submetido a um LLM decente*.

**Contra-intuitivo mas verdadeiro:** rodar o baseline honesto provavelmente sobe
para algo em torno de 0.75 e **encolhe seu delta** — e isso pontua *mais*, porque o
critério se chama *Measured Improvement*, não *Big Number*. Delta menor e
defensável vale mais que delta grande e questionável.

---

## A9 — A tabela antes/depois compara denominadores diferentes (mais grave que A6)

Descoberto ao investigar A6. Não é continuação — é um achado independente e pior.

**Evidência — `CHANGELOG.md` linha 10:**

> Fair baseline → agent pipeline on the **same 20 versioned gazette cases** and
> ground truth

**Evidência — `CHANGELOG.md` linha 15, cinco linhas abaixo, mesma tabela:**

> | **Baseline** | Single prompt + offline regex/keywords | F1 **0.556** · field acc.
> 1.000 · **3 cases** → expanded to 20 · **6 detected / 2 expected** |

**Evidência — `CHANGELOG.md` linhas 84–90, bloco de evidência do baseline:**

```
| Cases covered  | 3/3 |
| Acts expected  | 2   |
| Acts detected  | 6   |
```

O baseline **nunca foi executado nos 20 casos**. Ele foi medido em **3 casos, com 2
atos esperados**. O "depois" é medido em 13 casos cobertos e 19 atos esperados.

Portanto a linha que sustenta os 15 pts de *Measured Improvement* —

| Métrica | Baseline | Solução |
|---|---|---|
| F1 (act detection) | 0.556 | 0.990 |

— **não é uma comparação.** É um F1 calculado sobre 2 atos ao lado de um F1
calculado sobre 19 atos, apresentado como antes/depois no mesmo conjunto. E o
próprio CHANGELOG afirma explicitamente "same 20 versioned gazette cases" cinco
linhas antes de se contradizer.

Um F1 de 0.556 sobre 2 atos esperados (6 detectados, 4 falsos positivos) não tem
significado estatístico algum. É um número de três casas decimais derivado de dois
eventos.

**Isto invalida a tabela central da submissão.** Não é ajuste de redação: exige
rodar o baseline nos mesmos 20 casos. Ver [[16 - Ordens para o Orquestrador]] O5,
reescrita.

**Agravante de rastreabilidade:** `SUBMISSION.md` afirma que o baseline está
armazenado em `data/baseline/`. Não está — `data/baseline/` contém a **saída da
solução atual** (é de lá que o eval lê para calcular F1 = 0.990, via
`loadBaseline()` em `packages/engine/src/eval/run.ts`). A palavra "baseline"
nomeia duas coisas opostas no projeto, e o artefato do baseline de 0.556 não existe
como arquivo versionado — o número não é reproduzível por ninguém, inclusive por
você.

---

## A10 — O cliente LLM não fala com a API da Anthropic

Bloqueio técnico concreto para executar O5.

**Evidência — `packages/engine/src/llm/index.ts`:**

```ts
const base = process.env.LLM_BASE_URL ?? "https://api.openai.com/v1";
const response = await fetch(`${base}/chat/completions`, {
  headers: { Authorization: `Bearer ${apiKey}`, ... },
  body: JSON.stringify({ model, messages: [...], temperature: 0 }),
});
const content = data.choices[0]?.message.content ?? "";
```

O cliente é OpenAI-shaped: rota `/chat/completions`, header `Authorization: Bearer`,
resposta em `choices[0].message.content`, modelo padrão `gpt-4o-mini`. A API da
Anthropic usa `POST /v1/messages`, headers `x-api-key` + `anthropic-version`, e
resposta em `content[0].text`. **Uma chave `sk-ant-*` não funciona neste cliente.**

**Agravante documental:** `.env.example` declara `LLM_PROVIDER=openai` e
`.squad/profile.md` descreve `llm.py` como "cliente provider-agnostic". O código
**ignora `LLM_PROVIDER` inteiramente** — não há ramificação por provider. É o mesmo
padrão de A4: o documento afirma uma propriedade que o código não tem.

**Caminho correto:** usar o SDK oficial `@anthropic-ai/sdk` (o engine é TypeScript)
contra `/v1/messages`, atrás de uma ramificação por `LLM_PROVIDER` — o que torna a
afirmação "provider-agnostic" verdadeira em vez de aspiracional. Não usar camadas
de compatibilidade OpenAI: elas mantêm a mentira documental de pé e adicionam uma
dependência frágil no caminho de avaliação.

---

## A7 — Dois caminhos de reprodução competindo

O `README.md` oferece o caminho `npm` (Node, primário) **e** o caminho `make`
(Python legacy), este último rotulado "highest parity today". O juiz não sabe qual
rodar.

**A migração Node deu certo** — verificado nesta auditoria:

```
Test Files  11 passed (11)
Tests       65 passed (65)
Duration    1.08s

F1                  0.990
F1 train            1.000 (5 cases)
F1 holdout          0.987 (15 cases)
```

Paridade atingida. Portanto a hesitação no README não tem mais justificativa
técnica — só custa pontos de *Reproducibility* (15 pts). Escolher um caminho e
declarar o outro como referência congelada é ganho puro.

---

## A8 — O hot take está sendo desperdiçado

O hot take atual — "validadores determinísticos + evidência literal obrigatória
batem modelos maiores em PDF jurídico" — é verdadeiro, correto e **genérico**. Vale
os 5 pts nominais e nada além.

O hot take que o projeto realmente viveu, e que praticamente nenhum outro
submission terá coragem de escrever, está em A3:

> Ajustei heurísticas olhando o holdout e minha métrica subiu 11 pontos. O número
> era mentira. Aqui está o holdout limpo, aqui está o número real, e aqui está a
> diferença entre os dois.

Isso converte o maior passivo do projeto no seu maior diferencial, porque demonstra
exatamente a única coisa que a rubric inteira está tentando medir: **disciplina de
avaliação**. É a diferença prática entre pódio e primeiro lugar.

---

## Leitura de chance

- **Ideia, valor, originalidade:** decil superior. A escolha de descartar os três
  exemplos do apêndice foi a decisão mais lucrativa do projeto.
- **Engenharia:** muito acima da média para o tempo decorrido.
- **Medição e reprodução:** ponto de ruptura, inteiramente auto-infligido.

Com A1–A6 corrigidos e o vídeo gravado sobre o produto refinado: **candidato real a
1º lugar**. Deixando como está: **pódio provável, 1º improvável** assim que um juiz
abrir o eval ou tentar clonar o submódulo.

## Próximo passo

[[16 - Ordens para o Orquestrador]] — ordem de execução priorizada, com critério de
aceite verificável por ordem.
