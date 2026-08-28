# Plano de Execução — micro1 Agentic Workflows Hackathon

> Kick start concluído (D1). **3 dias de refinamento (R1–R3).** Objetivo: 1º lugar; piso aceitável: pódio.
> Solução vive no repo `hackaton`. Processo roda no harness da squad (`/squad:*`).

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

Checklist linha a linha: [[12 - Checklist Rubric]].

## 2. O projeto: Apura (`apura.ai`)

> Análise completa de candidatos e originalidade em [[02 - Escolha do Projeto]].
> Resumo executivo abaixo.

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
Open Knowledge Brasil — API pública, código MIT, dados CC-BY. 18–20 diários de
5–7 municípios com diagramação variada, baixados e **versionados no repo** com
gabarito rotulado à mão. Demo nunca depende de rede.

**Métrica primária:** F1 de detecção de atos relevantes vs gabarito + acurácia
dos campos extraídos (tipo, valor, contratado/CNPJ).
**Secundárias:** taxa de escalonamento humano, tempo humano por diário, custo
por diário. **Baseline justo:** prompt único no mesmo modelo, mesmos casos.
**Holdout:** 5 casos congelados (não usados para tuning); 8 casos de desenvolvimento.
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
elaborado (o entregável é o boletim + site estático de demo), 5–7 municípios
fixos e declarados.

**Status D1 (esqueleto):** pipeline determinístico v0, 13 casos, F1=1.000 no
conjunto completo — **risco de overfit**; refinamento R1–R3 foca credibilidade
do eval e agente real com LLM híbrido.

## 3. Cronograma — refinamento R1–R3 (72h)

Freeze de feature: **R3 12h**. Depois disso só polimento, vídeo e docs.

### R1 — Credibilidade do eval (o dia mais importante agora)
| Bloco | Entrega | Critério de pronto |
|---|---|---|
| Manhã | **Holdout 5 / dev 8** — congelar split; tuning só no dev | `data/gabarito/README.md` documenta split; eval reporta dev e holdout separados |
| Tarde 1 | **+5–7 casos difíceis** (Teresina, Caxias ou equivalente denso/OCR ruim) | Gabarito rotulado; casos versionados em `data/cases/` |
| Tarde 2 | Métrica de **escalonamento humano** no harness (`make eval`) | Tabela com % escalonado, recall de graves, taxa FP em fila |
| Noite | **1 falha documentada** — experimento que não funcionou | Linha no [[04 - Changelog de Melhoria]] + entrada em [[07 - Hot Takes e Falhas]] |

**Critério de saída R1:** F1 no holdout honesto (não 1.000 inflado); changelog com fracasso real; escalonamento medido.

### R2 — Agente real (onde os 30 pts de engenharia são ganhos)
Cada melhoria = 1 card na squad = 1 entrada no changelog com evidência do eval.
Ordem planejada (reordenar conforme o eval mostrar):

1. **LLM híbrido** — regras no volume, modelo barato só no ambíguo (ver [[05 - FinOps e Modelos]]).
2. **Embedding claim↔trecho** — camada 3 da tríplice verificação; complementa evidência literal.
3. **Trajetórias exportadas** — prompt → ações → feedback → resultado, legíveis.
4. **Site polido** — página por município, seção **Em apuração**, `edicao.json` do pipeline real.
5. Memória por município + calibração de confiança (se o eval mostrar ganho).

Fim do R2: eval dev+holdout com números honestos; changelog com 4–6 entradas; roteiro do vídeo escrito.

### R2b — Distribuição mobile-first (paralelo ao site polido)

Público em desertos de notícia consome no celular — WhatsApp, email, widget em site
de ONG — não homepage de jornal. Entrega R2b **não substitui** o site; adiciona
canais de saída com gate humano (ground rules 04/05).

| Bloco | Entrega | Critério de pronto |
|---|---|---|
| Spec | [[13 - Distribuição e Canais]] publicada (EN primary) | Canais, templates, gate humano, idioma documentados |
| WhatsApp | Card shareable (OG preview) + botão `wa.me` com digest pré-preenchido | Abre compose; **sem auto-send**; verde só no botão de share |
| Email | Template HTML digest por município | Renderiza a partir de `edicao.json`; preview local, sem SMTP automático |
| Widget | `<iframe>` embeddável para observatórios | `widget.html?municipio=&lang=en`; UI EN, trecho PT |
| Idioma submissão | README + SUBMISSION.md em inglês | Juízes estrangeiros; excertos do diário permanecem PT com camada EN |
| ADR | ADR-005 em `.squad/decisions.md` | Canais + English-first submission registrados |

**Stretch (R3):** export story card 1080×1920 PNG para Instagram/Status — upload manual.

**Critério de saída R2b:** checklist em [[13 - Distribuição e Canais]] §6 com evidência
(screenshot OG preview, `wa.me` manual test, digest HTML, widget em página sample).

### R3 — Submissão (onde os 50 pts de E2E+repro+vídeo são ganhos)
| Bloco | Entrega |
|---|---|
| Manhã 1 | Output final polido (boletim + site que um jornalista assinaria) |
| Manhã 2 | Reproduction guide **testado em ambiente limo** (clone → setup → `make eval`), versões, custo e runtime documentados |
| 12h | **FREEZE** |
| Tarde 1 | **GitHub Pages** (`site/`) publicado; vídeo ≤5min: problema → baseline → execução real → comparação → changelog → experimento removido |
| Tarde 2 | Revisão contra [[12 - Checklist Rubric]] linha a linha; README + SUBMISSION.md (EN); hot take |
| Noite | **Push** dos repos (solução + vault); submissão com folga. Nunca submeter no último minuto. |

## 3.1 Second brain (submódulo `docs/`)

O raciocínio vive no Obsidian (`docs/`, submódulo apontando para o vault
`~/Documents/documentacao/obsidian/Hackaton`, repo git próprio):

- [[04 - Changelog de Melhoria]] — preenchido no momento em que cada eval roda
- [[05 - FinOps e Modelos]] — log de saldo no fim de cada dia
- [[06 - Diário de Bordo]] — log cronológico D0/R1/R2/R3
- [[07 - Hot Takes e Falhas]] — modos de falha anotados na hora
- [[12 - Checklist Rubric]] — 100 pts linha a linha com evidência esperada

Fluxo git: commit no vault → `git add docs` no repo da solução → commit.
**Antes de submeter:** publicar os dois repos no GitHub e atualizar a URL do
submódulo (`git submodule set-url docs <url-github>`) — juiz não acessa caminho
local. Item incluído no checklist final.

## 4. Processo — squad no modo hackathon

- Fluxo por card: `/squad:card` → `/squad:groom` → `/squad:build` → `/squad:qa`.
- RFC só quando há ambiguidade real (a maioria dos cards de R2 já nasce especificada
  por este plano — fluxo curto).
- WIP `developing: 1` no R1 (eval split é serial); `2` no R2 (cards independentes,
  ex.: embedding e site tocam módulos distintos); gates de leitura em paralelo.
- QA da squad roda o `make eval` como portão de qualidade — sem número novo, card
  não fecha. Isso alimenta o changelog de graça.
- Toda decisão/falha relevante vira linha em `decisions.md` ou changelog na hora.
  Reconstruir changelog de memória no R3 é como se perde o pódio.

## 5. FinOps de tokens e estratégia de modelos

Ver [[05 - FinOps e Modelos]] para log de saldo. Princípios:

- Sessão nova por card; validação determinística é grátis.
- **LLM barato só no ambíguo; regras no volume** — ver estratégia híbrida na nota.
- Thinking alto para decisões; executor rápido para código especificado.
- Fixtures cacheiam respostas LLM durante o dev.

## 6. Riscos e contramedidas

| Risco | Contramedida |
|---|---|
| **Overfit no eval** (F1=1.000 em 13 casos fáceis) | Holdout 5/8; +5–7 casos difíceis; reportar dev e holdout separados |
| Diário grande estoura contexto | Leitor trabalha por seção/página, nunca o PDF inteiro num prompt |
| API do Querido Diário fora do ar na demo | Casos versionados no repo; demo nunca depende de rede |
| PDF com OCR ruim | Casos difíceis documentados; 1 caso ruim vira hot take |
| Escopo crescer no R2 | Freeze R3 12h; ideia boa fora do escopo vai para `.squad/backlog.md` |
| Changelog reconstruído de memória | Entrada escrita no momento em que o eval roda, sem exceção |
| Reprodução quebrar na máquina do juiz | Teste em ambiente limpo no R3 manhã; pin de versões; dados no repo |
| Ficar sem token no R3 | Checkpoint de saldo no fim de R1 e R2; cadeia de fallback acima |
| Vídeo comido pelo relógio | Roteiro escrito no R2 à noite; gravar 1 take simples > editar 3h |
| Caso armadilha derrubar a demo | Demo do vídeo usa caso ensaiado; armadilha aparece na tabela, não ao vivo |

## 7. Checklist final de submissão

Ver [[12 - Checklist Rubric]] — 100 pts com checkbox e evidência esperada para cada item.
