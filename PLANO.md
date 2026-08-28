# Plano de Guerra — micro1 Agentic Workflows Hackathon

> Kick start. 3 dias de execução. Objetivo: 1º lugar; piso aceitável: pódio.
> Solução vive neste repositório. Processo roda no harness da squad (`/squad:*`).

## 1. Como se ganha (leitura fria do rubric)

| Critério | Pontos | Implicação estratégica |
|---|---|---|
| Agent Solution & Engineering | 30 | Cada capability (contexto, tools, memória, verificação, orquestração) precisa existir **porque resolve uma falha observada**, não por enfeite. O changelog prova isso. |
| End to End Quality | 20 | O output final tem que parecer trabalho que um humano assinaria. Polimento do artefato final vale mais que feature extra. |
| Problem & User Value | 15 | Usuário nomeado, gargalo concreto, valor em número. |
| Measured Improvement | 15 | Baseline justo + mesmos casos + tabela antes/depois. **O baseline é a primeira coisa a construir, não a última.** |
| Reproducibility | 15 | Ambiente limpo → um comando → mesmo resultado. Dados sintéticos/públicos no repo. |
| Hot Take / Insights | 5 | Um modo de falha real transformado em lição. Anotar falhas desde o dia 1. |

**Conclusão:** 60/100 pontos vêm de (engenharia com propósito + medição + reprodução).
A ideia importa menos que a disciplina de avaliação. Por isso o processo abaixo é
"eval-first": nada entra na solução sem passar pelo harness de avaliação.

**Regra de ouro:** não escolher nenhum dos 3 exemplos do apêndice (análise de repo,
avaliação de candidato, tradução de podcast) — os juízes verão dezenas de cópias.

## 2. O projeto: Radar Cívico

> Análise completa de candidatos e originalidade em `docs/02 - Escolha do Projeto.md`
> (second brain). Resumo executivo abaixo.

**Quem tem o problema:** 2.504 municípios brasileiros (45%) são **desertos de
notícia** — nenhum veículo de jornalismo local ativo — onde vivem 20,66 milhões
de pessoas (Atlas da Notícia, 7ª ed., jul/2025). Usuários concretos:
observatórios sociais, jornalistas regionais e vereadores sem estrutura.

**O gargalo:** a prefeitura publica atos com efeito legal no diário oficial
(dispensa de licitação, contratação emergencial, nomeação, subsídio) e ninguém
lê. Fiscalizar um município exige ler dezenas de páginas de PDF caótico por dia.
Irregularidade publicada onde ninguém lê é irregularidade legalizada pelo silêncio.

**A tese do agente:** um agente que lê o diário oficial todos os dias e produz um
**boletim jornalístico verificável** — cada achado com trecho literal como
evidência, link para o PDF original e confiança calibrada; o que é incerto ou
grave vai para fila de revisão humana (ground rules 04/05 por design).

```
[coletor: API Querido Diário] -> [leitor/classificador de atos]
  -> [validadores determinísticos: CNPJ, aritmética, datas]
  -> [verificador adversarial: evidência literal obrigatória por campo]
  -> [memória por município: diagramação e correções aprendidas]
  -> [editor: boletim] -> [fila de revisão humana do incerto/grave]
```

**Dados (reprodutibilidade garantida):** corpus aberto do Querido Diário /
Open Knowledge Brasil — API pública, código MIT, dados CC-BY. 12–15 diários de
3–5 municípios com diagramação variada, baixados e **versionados no repo** com
gabarito rotulado à mão. Demo nunca depende de rede.

**Métrica primária:** F1 de detecção de atos relevantes vs gabarito + acurácia
dos campos extraídos (tipo, valor, contratado/CNPJ).
**Secundárias:** taxa de escalonamento humano, tempo humano por diário, custo
por diário. **Baseline justo:** prompt único no mesmo modelo, mesmos casos.
**Caso armadilha:** dispensa de licitação diluída em texto de expediente + valor
divergente entre extrato e corpo do ato.

**Por que ganha no rubric:** engenharia (30) com todas as capabilities
justificadas por falha observada; medição (15) objetiva e barata; reprodução
(15) com dado aberto versionado; E2E (20) = boletim que um jornalista assinaria;
valor (15) com números de pesquisa brasileira. Originalidade implícita: dado
público exclusivamente brasileiro + problema social documentado — longe dos
exemplos do apêndice e dos clichês de IA. O pitch: *"em 9 de cada 20 municípios
do Brasil, o único jornalista da cidade pode ser um agente."*

**Escopo sagrado (o que fica de fora):** sem crawler próprio (a API já coleta),
sem julgamento de legalidade (o agente reporta, humano conclui), sem web app
elaborado (o entregável é o boletim), 3–5 municípios fixos e declarados.

Trocar de projeto depois do D1 meio-dia é proibido — mata o cronograma.

## 3. Cronograma — 72h

Freeze de feature: **D3 12h**. Depois disso só polimento, vídeo e docs.

### D1 — fundação eval-first (o dia mais importante)
| Bloco | Entrega | Critério de pronto |
|---|---|---|
| Manhã 1 | Confirmação do projeto + `/squad:onboard` no repo + profile com portão de qualidade | `.squad/` existe, decisão em `decisions.md` |
| Manhã 2 | Municípios escolhidos + 12–15 diários baixados da API do Querido Diário + gabarito rotulado à mão | `data/cases/` e `data/gabarito/` completos e congelados |
| Tarde 1 | **Baseline rodando e medido** (prompt único) | Tabela de resultados do baseline salva — é a linha 1 do changelog |
| Tarde 2 | Harness de eval (`make eval`): roda qualquer versão nos mesmos casos, cospe tabela | Rodar 2x dá o mesmo relatório |
| Noite | Agente v0 (coletor + leitor + classificador) passando pelo eval | Primeira comparação baseline vs v0 registrada |

### D2 — iterações medidas (onde os 30 pts de engenharia são ganhos)
Cada melhoria = 1 card na squad = 1 entrada no changelog com evidência do eval.
Ordem planejada (reordenar conforme o que o eval mostrar):
1. Validadores determinísticos (CNPJ, aritmética, datas) — barato, ganho certo.
2. Verificador adversarial (evidência literal obrigatória por campo).
3. Calibração de confiança + fila de revisão humana.
4. Memória por município (diagramação e correções aprendidas entre diários).
5. **1 experimento que falha de propósito documentado** — o rubric pede iteração
   removida, e é daí que sai o hot take.

Fim do D2: eval final ≥ meta definida no D1, changelog com 4–6 entradas com números.

### D3 — empacotamento (onde os 50 pts de E2E+repro+vídeo são ganhos)
| Bloco | Entrega |
|---|---|
| Manhã 1 | Output final polido (relatório/planilha que um analista assinaria) |
| Manhã 2 | Reproduction guide **testado em ambiente limpo** (clone → setup → `make eval`), versões, custo e runtime documentados |
| 12h | **FREEZE** |
| Tarde 1 | Vídeo ≤5min: problema → baseline → execução real → comparação → changelog → experimento removido |
| Tarde 2 | Trajetórias dos agentes exportadas e legíveis; README final; hot take; revisão contra o rubric linha a linha |
| Noite | Submissão com folga. Nunca submeter no último minuto. |

## 3.1 Second brain (submódulo `docs/`)

O raciocínio vive no Obsidian (`docs/`, submódulo apontando para o vault
`~/Documents/documentacao/obsidian/Hackaton`, repo git próprio):

- `04 - Changelog de Melhoria.md` — preenchido no momento em que cada eval roda
- `05 - FinOps e Modelos.md` — log de saldo no fim de cada dia
- `06 - Diário de Bordo.md` — log cronológico D1/D2/D3
- `07 - Hot Takes e Falhas.md` — modos de falha anotados na hora

Fluxo git: commit no vault → `git add docs` no repo da solução → commit.
**Antes de submeter:** publicar os dois repos no GitHub e atualizar a URL do
submódulo (`git submodule set-url docs <url-github>`) — juiz não acessa caminho
local. Item incluído no checklist final.

## 4. Processo — squad no modo hackathon

- Fluxo por card: `/squad:card` → `/squad:groom` → `/squad:build` → `/squad:qa`.
- RFC só quando há ambiguidade real (a maioria dos cards de D2 já nasce especificada
  por este plano — fluxo curto).
- WIP `developing: 1` no D1 (fundação é serial); `2` no D2 (cards independentes,
  ex.: memória e verificador tocam módulos distintos); gates de leitura em paralelo.
- QA da squad roda o `make eval` como portão de qualidade — sem número novo, card
  não fecha. Isso alimenta o changelog de graça.
- Toda decisão/falha relevante vira linha em `decisions.md` ou `CHANGELOG-MELHORIA.md`
  na hora. Reconstruir changelog de memória no D3 é como se perde o pódio.

## 5. FinOps de tokens e estratégia de modelos

### Princípio
O maior gasto de token num hackathon não é modelo caro — é **retrabalho**: sessões
longas re-explicando contexto e implementações refeitas por spec vaga. Specs
verificáveis + sessões curtas por card economizam mais que qualquer troca de modelo.

### Divisão pensar × executar
| Situação | Tipo de modelo | Exemplos de uso |
|---|---|---|
| Decisões estruturais, análise de falha do eval, RFC, veredito de QA, hot take | **Thinking alto** (Opus / GPT codex high) | poucas chamadas, alto impacto |
| Card já especificado, testes, boilerplate, docs, refactor mecânico | **Executor rápido** (Composer / Sonnet medium) | volume alto, custo baixo |
| Glue code trivial, formatação, commits | **Rápido/barato** (Haiku / fast) | quase grátis |

**Heurística de troca:**
- Tarefa com critério de aceite claro e caminho conhecido → executor.
- Executor falhou 2x na mesma coisa → **pare e suba** para thinking (insistir no
  executor queima mais token que a chamada cara).
- Thinking terminou a decisão → **desça** imediatamente para executor implementar.

### Cadeia de fallback (se os créditos fast acabarem)
1. Normal: thinking p/ decisão, executor p/ código.
2. Créditos apertando (checar saldo no fim de cada dia): thinking **só** para
   análise de resultados do eval e vereditos; todo o resto no executor.
3. Emergência: modelo econômico para tudo, com specs ainda mais rígidas
   (a RFC compensa a queda de capacidade do modelo).

### Táticas de economia (valem desde a 1ª hora)
- **Sessão nova por card.** Contexto acumulado é custo quadrático e qualidade caindo.
- **Subagentes para exploração** — o contexto do agente principal fica enxuto.
- Não colar arquivos grandes no chat; referenciar caminho e deixar o agente ler.
- **Validação determinística é grátis:** schema, aritmética e regex não gastam token.
  Todo check que puder ser código, é código, não LLM.
- No produto: modelo **barato** no extrator + verificador — e medir. "Custo por
  documento" é linha da tabela do rubric; gastar pouco é feature, não limitação.
- Fixtures: durante o dev, cachear respostas do LLM para reexecutar o pipeline
  sem pagar de novo.
- Eval nos 15 casos só em fim de iteração; durante o debug, rodar nos 3 casos
  mais representativos.

## 6. Riscos e contramedidas

| Risco | Contramedida |
|---|---|
| Diário grande estoura contexto | Leitor trabalha por seção/página, nunca o PDF inteiro num prompt |
| API do Querido Diário fora do ar na demo | Casos versionados no repo; demo nunca depende de rede |
| PDF com OCR ruim | Preferir municípios com texto extraível; 1 caso ruim vira o caso difícil documentado |
| Escopo crescer no D2 | Freeze D3 12h; ideia boa fora do escopo vai para `.squad/backlog.md` |
| Changelog reconstruído de memória | Entrada escrita no momento em que o eval roda, sem exceção |
| Reprodução quebrar na máquina do juiz | Teste em ambiente limpo no D3 manhã; pin de versões; dados no repo |
| Ficar sem token no D3 | Checkpoint de saldo no fim de D1 e D2; cadeia de fallback acima |
| Vídeo comido pelo relógio | Roteiro escrito no D2 à noite; gravar 1 take simples > editar 3h |
| Caso armadilha derrubar a demo | Demo do vídeo usa caso ensaiado; armadilha aparece na tabela, não ao vivo |

## 7. Checklist final de submissão (rubric linha a linha)

- [ ] README: usuário, gargalo, valor — em números
- [ ] Improvement Changelog: baseline + 4–6 iterações com evidência + 1 removida
- [ ] Tabela final: métrica primária, tempo humano, custo — baseline vs solução
- [ ] Reproduction guide testado em ambiente limpo, com versões, runtime e custo
- [ ] Vídeo ≤5min seguindo o roteiro do briefing
- [ ] Trajetórias de todos os agentes, legíveis do prompt ao resultado
- [ ] Hot take conectado a um modo de falha real observado
- [ ] Zero credenciais/dados privados no repo; licenças respeitadas (QD: MIT/CC-BY)
- [ ] O que existia antes (harness squad, Querido Diário) vs o que foi feito no
      hackathon, explícito
- [ ] Repos publicados no GitHub e URL do submódulo `docs/` atualizada
