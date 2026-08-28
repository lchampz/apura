# Briefing e Rubric

Fonte: PDF oficial "micro1 Agentic Workflows Hackathon" (no repo da solução).

## O desafio em uma frase

Escolher um problema específico e significativo, resolver com agentes, e **provar
com evidência** que a solução melhora o jeito atual de fazer a tarefa.

## As 4 perguntas que o juiz faz

1. Quem tem esse problema?
2. Qual gargalo torna isso digno de resolver?
3. O agente resolve bem?
4. Outra pessoa consegue reproduzir o resultado?

## Rubric (100 pts) e estratégia derivada

| Critério | Pts | Como pontuar alto |
|---|---|---|
| Agent Solution & Engineering | 30 | Cada capability (contexto, tools, memória, verificação, orquestração) existe porque resolveu uma falha observada — o changelog prova |
| End to End Quality | 20 | Output final que um humano assinaria (boletim jornalístico polido, não rascunho de IA) |
| Problem & User Value | 15 | Usuário nomeado + gargalo em número (45% dos municípios sem imprensa) |
| Measured Improvement | 15 | Baseline justo, mesmos casos, tabela antes/depois |
| Reproducibility | 15 | Ambiente limpo → um comando → mesmo resultado; dados abertos versionados |
| Hot Take / Insights | 5 | Modo de falha real → lição prática ([[07 - Hot Takes e Falhas]]) |

**Leitura fria:** 60/100 = engenharia com propósito + medição + reprodução.
Processo eval-first: baseline e harness de avaliação **antes** da solução.

## Ground rules que moldam o design

- Ação consequente em sandbox/simulação + aprovação humana antes de executar
  (nosso design de fila de revisão humana atende por construção).
- Dados públicos ou sintéticos — Querido Diário é CC-BY, resolvido.
- Toda claim ligada a evidência submetida.
- Explicitar o que existia antes vs o que foi feito no hackathon
  (harness squad existia antes; declarar).

## Entregáveis obrigatórios

1. Código completo + Improvement Changelog
2. Guia de reprodução (ambiente limpo, comandos exatos, versões, custo, runtime)
3. Vídeo ≤ 5 min (problema → baseline → execução real → comparação → changelog → experimento removido)
4. Trajetórias de todos os agentes (instrução → ações → feedback → resultado)

## Armadilha evitada

Os 3 exemplos do apêndice (análise de repo, avaliação de candidato, tradução de
podcast) vão aparecer dezenas de vezes. Qualquer projeto derivado deles perde
originalidade implícita — descartados por princípio.
