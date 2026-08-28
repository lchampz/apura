# Escolha do Projeto

Data: 2026-08-28 · Status: **decidido** — nome final **Apura** (`apura.ai`)

## Restrições de escolha

1. Impacto social brasileiro real, não genérico — originalidade implícita pontua.
2. Métrica objetiva barata de rodar (eval-first exige isso).
3. Dados públicos/abertos → reprodutibilidade total.
4. Entregável perfeito em 3 dias por 1 pessoa + squad de agentes.
5. Fora dos 3 exemplos do apêndice do briefing e fora dos clichês de IA
   (chatbot, RAG de documentos, corretor de redação, resumidor).

## Candidatos avaliados

| # | Ideia | Impacto BR | Originalidade | Eval objetiva | Risco 3 dias | Veredito |
|---|---|---|---|---|---|---|
| 1 | **Apura** — agente-jornalista de diários oficiais p/ desertos de notícia | Alto (20,7 mi de pessoas) | Alta — dado público BR + problema documentado por pesquisa | F1 vs gabarito rotulado | Baixo | **ESCOLHIDO** |
| 2 | Corretor de redação ENEM p/ escola pública (dataset essay-br) | Alto | Baixa — "IA corrige redação" é clichê de demo | Concordância c/ nota humana | Baixo | descartado por originalidade |
| 3 | Tradutor de "burocratês" (cartas INSS/justiça → linguagem simples + próximos passos) | Alto | Média | Fraca (rubrica subjetiva) | Médio | descartado por eval fraca |
| 4 | Fiscalização de licitações no Portal da Transparência | Alto | Média — "IA detecta fraude" é aposta comum | Precision/recall, mas gabarito difícil (o que é irregular de verdade?) | Alto | absorvido pelo #1 (licitação vira categoria de ato) |

## A decisão: Apura

> Nome anterior de trabalho: Radar Cívico. Renomeado no D1 — ver `.squad/decisions.md`.

**Quem tem o problema.** 2.504 municípios brasileiros (45% do total) são desertos
de notícia — nenhum veículo de jornalismo local ativo. 20,66 milhões de pessoas
(10,2% da população) vivem neles. Outros 1.808 municípios são "quase desertos"
(1-2 veículos). Fonte: Atlas da Notícia, 7ª edição, jul/2025
(https://atlas.jor.br/v7/). Usuários concretos: observatórios sociais (a rede
Observatório Social do Brasil tem unidades em ~120 cidades), jornalistas de
veículos regionais que cobrem municípios vizinhos sem imprensa, e vereadores de
oposição sem estrutura.

**O gargalo.** A prefeitura publica atos com efeito legal no diário oficial —
dispensa de licitação, contratação emergencial, nomeação, aumento de subsídio,
decreto de emergência — e ninguém lê. O diário é PDF denso, diagramação caótica
que varia por município, publicado diariamente. Fiscalizar um único município
exige ler dezenas de páginas por dia; ninguém faz isso de graça. Irregularidade
publicada em diário que ninguém lê é irregularidade legalizada pelo silêncio.

**A tese do agente.** Um agente que lê o diário oficial todos os dias e produz um
**boletim jornalístico verificável**: cada achado com trecho literal como
evidência, link para o PDF original, nível de confiança calibrado — e fila de
checagem humana só para o que é incerto ou grave. O agente não acusa: ele
reporta com evidência e escala para humano (ground rules 04/05 atendidos por
design).

**Por que é original.** Não é chatbot, não é RAG genérico, não deriva dos
exemplos do apêndice. Combina um dado aberto exclusivamente brasileiro (Querido
Diário/OKBR, CC-BY) com um problema social documentado por pesquisa brasileira
(Atlas da Notícia). A infraestrutura cívica existe e é conhecida dos jurados
técnicos; o que falta — e é exatamente o que agentes fazem bem — é a camada de
leitura, triagem, verificação e redação diária. O pitch escreve a si mesmo: "em
9 de cada 20 municípios do Brasil, o único jornalista da cidade pode ser um
agente".

**Fonte de dados validada.** API pública do Querido Diário
(https://api.queridodiario.ok.org.br/docs), endpoint `/gazettes` com filtro por
código IBGE, período e palavra-chave; PDFs originais baixáveis; código MIT,
dados CC-BY. Wrapper Python oficial: `querido-diario-api-wrapper`.

## Métricas (definidas antes de codar)

- **Primária:** F1 de detecção de atos relevantes vs gabarito rotulado à mão
  (12-15 diários de municípios variados) + acurácia dos campos extraídos
  (tipo do ato, valor, contratado/CNPJ, fundamento legal).
- **Secundárias:** taxa de escalonamento p/ humano (menor melhor, sem perder
  recall de atos graves), tempo humano por diário, custo (R$/tokens) por diário.
- **Baseline justo:** prompt único bem escrito ("liste os atos relevantes deste
  diário") no mesmo modelo, mesmos casos.
- **Caso armadilha:** dispensa de licitação de valor alto diluída no meio de
  expediente burocrático + um caso com valor divergente entre extrato e corpo
  do ato.

## O que fica de fora (escopo sagrado)

- Sem crawler próprio: o Querido Diário já coleta; consumimos a API.
- Sem julgamento de legalidade: o agente reporta e classifica, humano conclui.
- Sem interface web elaborada: o entregável é o boletim (markdown/HTML/e-mail)
  com qualidade de assinatura humana.
- Municípios: 3-5 fixos e declarados, variedade de diagramação — não "o Brasil".
