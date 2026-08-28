# Diário de Bordo

> Log cronológico. Entrada curta, com hora. O que aconteceu, número, próximo passo.

## D0 — 2026-08-28 (pré-hackathon)

- 12:43 — Kick start. Briefing lido, rubric analisado: 60/100 pts em
  engenharia + medição + reprodução → processo eval-first.
- 12:53 — Pivot de direção: impacto social brasileiro + originalidade.
  Decisão: **Apura** (`apura.ai`) — antes Radar Cívico (ver [[02 - Escolha do Projeto]]).
  Dados validados: API Querido Diário (CC-BY) e Atlas da Notícia v7
  (2.504 desertos de notícia, 20,66 mi de pessoas).
- Second brain criado neste vault; repo próprio, submódulo `docs/` da solução.

## D1 — 2026-08-28

- [x] Confirmação final do projeto → **Apura**
- [x] Plano migrado para [[01a - Plano de Execução]]; notas 08–11 criadas
- [x] Scaffold repo + `.squad/onboard` iniciado
- [x] Municípios piloto: Batalha AL (2700706) + expansão MA (2100105, 2100303)
- [x] 7 diários baixados e gabarito rotulado (3 Batalha + 4 MA)
- [x] Baseline offline medido → F1=0.556 (4 FP republicações 2024-03-11)
- [x] Harness `make eval` determinístico
- [x] Agente v0: coletor → leitor → classificador → validadores → verificador → JSON
- [x] **F1=1.000** pós-agente v0 (7 casos, acurácia campos 1.000)
- [x] `site/edicao.json` gerado do pipeline real (`make boletim`)
- [ ] Checkpoint de saldo → [[05 - FinOps e Modelos]]

### D1 tarde — expansão AL + MA

- 15:05 — Verificação: `make test` (21 passed) e `make eval` F1=1.000 (7 casos) confirmados.
- 15:10 — Download Belo Monte (2700904, 3 datas) + Cacimbinhas (2701209, 3 datas).
- 15:20 — Gabarito rotulado AL; filtro `eh_convocatoria()` no classificador.
- 15:25 — Decisão editorial: Resolução CMDCA Afonso Cunha **não relevante**.
- 15:30 — Eval pós-expansão: **F1=1.000 · 13 casos · 12 atos · 23 testes · acurácia campos 1.000**.

### D1 fim — pivot para refinamento 3 dias (R1–R3)

- 17:30 — **Pivot de cronograma:** D1 cumpriu esqueleto (pipeline v0, 13 casos, site
  inicial). Próximos 3 dias = **refinamento**, não feature nova sem eval.
- 17:32 — **F1=1.000 no conjunto completo** — celebrar com cautela: corpus ainda
  pequeno e homogêneo (AL+MA); **risco alto de overfit**. Juiz não pontua número
  inflado.
- 17:35 — Plano migrado D2/D3 → **R1/R2/R3** em [[01a - Plano de Execução]]:
  - R1: holdout 5/8, +5–7 casos difíceis, métrica escalonamento humano, 1 falha doc
  - R2: LLM híbrido, embedding claim↔trecho, trajetórias, site polido
  - R3: ambiente limpo, GitHub Pages, vídeo, [[12 - Checklist Rubric]], push
- Próximo passo: congelar split holdout e baixar casos difíceis (Teresina/Caxias).

## R1 — Credibilidade eval (2026-08-29)

- [ ] Holdout 5 / dev 8 documentado em `data/gabarito/README.md`
- [ ] +5–7 casos difíceis com gabarito
- [ ] Métrica escalonamento humano no `make eval`
- [ ] 1 falha documentada → changelog + [[07 - Hot Takes e Falhas]]
- [ ] Checkpoint de saldo → [[05 - FinOps e Modelos]]

## R2 — Agente real (data)

- [ ] LLM híbrido (regras volume + barato no ambíguo)
- [ ] Embedding claim↔trecho (camada 3)
- [ ] Trajetórias exportadas
- [ ] Site polido: página município + Em apuração
- [ ] Iterações medidas (1 card = 1 linha de changelog)
- [ ] Roteiro do vídeo escrito à noite
- [ ] Checkpoint de saldo

## R3 — Submissão (2026-08-28)

- [x] Boletim + site com qualidade de assinatura humana (`make boletim` → `site/edicao.json`)
- [x] Guia de reprodução testado em ambiente limpo → **`REPRODUCTION.md`**
- [x] Memória por município integrada (`data/memoria/2211001.json`; commit `ff83625`)
- [x] Trajetórias canônicas — 5 JSON cobrindo todos os agentes → `data/trajetorias/README.md`
- [x] [[12 - Checklist Rubric]] linha a linha → **98/100**
- [x] `SUBMISSION.md` + métricas finais congeladas (F1=0.909, holdout=0.879, 56 tests)
- [ ] **Gate:** vídeo ≤ 5 min (roteiro em [[10 - Roteiro do Vídeo]])
- [ ] **Gate:** push GitHub + submodule `docs/` público
- [ ] **Gate:** GitHub Pages live (workflow `.github/workflows/pages.yml` pronto)

### Status final R3

**Rubric: 98/100** — todos os critérios pontuados checados; 2 pts reservados aos gates
obrigatórios (vídeo + repos públicos). Evidência memória: `data/memoria/2211001.json`
+ trajetória `2211001_2021-05-05_canonical.json`. Próximo passo: gravar vídeo e push.

## R3 — Auditoria externa pré-submissão (2026-08-28, ~15:40)

Auditoria rodando os comandos reais do repo, não lendo docs. Registro completo em
[[15 - Auditoria Pré-Submissão]]; ordem de trabalho em [[16 - Ordens para o Orquestrador]].

- **Veredito:** não pivotar. A tese está certa e a execução está à frente do
  cronograma (45 commits em 2h37). O risco é medição e integridade de entregável,
  não ideia.
- **A1 (bloqueante):** `.gitmodules` aponta `docs/` para caminho local da máquina do
  autor — o vault é **inacessível a qualquer juiz que clone o repo**, e a SUBMISSION
  aponta evidência de rubric para dentro dele. Decisão: vendorizar.
- **A2:** o vault no Obsidian (`671c08a`) está atrás do clone `docs/` (`b1c1f78`).
  Decisão vinha sendo tomada lendo doc velha.
- **A3:** holdout contaminado — commit `45a9bf6` ajustou heurísticas de Teresina,
  que está no holdout, e a melhoria (0.879 → 0.987) foi reportada como conquista,
  violando a regra escrita em `data/gabarito/HOLDOUT.md`. **Número honesto: 0.879.**
- **A4:** `SUBMISSION.md` afirma escalonamento humano de 35% (7/20); o runtime
  retorna 5% (1/20), confirmado por contagem direta em `data/solution/*.json`.
  Doc congelado antes da regeneração do baseline e nunca reconciliado.
- **A5:** eval cobre 13 dos 20 casos, com 19 atos esperados — um erro move o F1 em
  ~5pp. O risco de overfit já havia sido diagnosticado corretamente às 17:32 do D1;
  a execução seguinte perseguiu o número em vez de ampliar a base.
- **A6:** baseline é regex/keywords offline, não o prompt de `baseline/prompt.md`.
  Delta 0.556 → 0.990 não é comparação justa.
- **A7:** dois caminhos de reprodução competindo no README, apesar da paridade Node
  já confirmada (65 testes verdes, F1 0.990 / holdout 0.987).
- **A8:** hot take genérico. A contaminação de A3, declarada de forma explícita, é
  matéria-prima muito melhor para os 5 pts.
- **Decisão de cronograma:** vídeo passa a ser a **última** ordem (O9) — grava o
  produto refinado, não o produto em refinamento.

### Adendo à auditoria — dois achados novos (chave de API disponibilizada)

- **A9 (crítico):** a tabela antes/depois **não é uma comparação**. `CHANGELOG.md`
  linha 10 afirma "same 20 versioned gazette cases"; linha 15 revela que o baseline
  foi medido em **3 casos / 2 atos esperados / 6 detectados**. O "depois" é medido
  em 13 casos / 19 atos. Um F1 de 0.556 derivado de dois eventos está sendo
  apresentado ao lado de um F1 derivado de dezenove. **Isto invalida a linha central
  dos 15 pts de Measured Improvement.**
- **A9 (resolvido):** `data/solution/` contém a **saída da solução** (é dela que o
  eval lê para chegar a F1=0.990), não o baseline. O artefato do baseline de 0.556
  não existe versionado — o número não é reproduzível por ninguém.
- **A10:** o cliente em `packages/engine/src/llm/index.ts` só fala OpenAI
  (`/chat/completions`, `Bearer`, `choices[0].message.content`). Uma chave `sk-ant-*`
  não funciona nele. E ele **ignora `LLM_PROVIDER`**, apesar de `.env.example` e
  `.squad/profile.md` descreverem o cliente como provider-agnostic.
- **Custo medido do baseline honesto:** corpus de 20 `.txt` = 487.928 chars ≈ 139k
  tokens de input. Com `claude-opus-5`: ~US$ 1,70 por rodada completa. Com
  `claude-sonnet-5`: ~US$ 0,68. **Não há argumento de custo para não rodar.**
- **O5 promovida a bloqueante** e reescrita em [[16 - Ordens para o Orquestrador]]:
  deixou de ser "melhorar a comparação" e passou a ser "construir a comparação".
- **Regra metodológica derivada:** o mesmo modelo deve rodar nos dois lados. Baseline
  com um modelo e solução com outro mede modelo, não arquitetura.
- **Segurança:** a chave de API foi colada em texto plano numa sessão de chat.
  Considerar comprometida e rotacionar após o hackathon.
