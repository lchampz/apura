# Hackaton micro1 — Second Brain

> Hub de conhecimento do hackathon. Este vault é um repo git próprio,
> linkado como submódulo `docs/` no repo da solução (`~/Documents/dev/hackaton`).
> Regra: **toda decisão, falha e número entra aqui na hora em que acontece.**
> Reconstruir de memória no D3 é como se perde o pódio.

## Mapa

- [[01 - Briefing e Rubric]] — o que os juízes pontuam e a estratégia derivada
- [[01a - Plano de Execução]] — cronograma R1–R3 (refinamento), rubric, riscos
- [[12 - Checklist Rubric]] — 100 pts linha a linha com evidência esperada
- [[02 - Escolha do Projeto]] — candidatos, análise de originalidade, decisão
- [[03 - Arquitetura]] — pipeline de agentes, dados, design da avaliação
- [[08 - Municípios Selecionados]] — candidatos e contraste Teresina/Caxias
- [[09 - Gabarito e Rotulagem]] — critérios de rotulagem manual
- [[10 - Roteiro do Vídeo]] — esqueleto ≤5 min
- [[11 - Design da Edição Digital]] — spec do jornal estático (mobile-first)
- [[13 - Distribuição e Canais]] — WhatsApp, email, widget, idioma EN para juízes
- [[14 - Node Architecture]] — migração Node 22 + TS, layout monorepo, fases D1–D3 (EN)
- [[04 - Changelog de Melhoria]] — rascunho vivo do changelog exigido na submissão
- [[05 - FinOps e Modelos]] — estratégia de modelos, fallbacks, log de saldo
- [[06 - Diário de Bordo]] — log cronológico D0/R1/R2/R3
- [[07 - Hot Takes e Falhas]] — modos de falha observados (matéria-prima dos 5 pts)

## Refinamento pré-submissão

- [[15 - Auditoria Pré-Submissão]] — achados A1–A10 com evidência de comando; **ler primeiro**
- [[16 - Ordens para o Orquestrador]] — ordem de execução O0–O9, com critério de aceite
- [[17 - Runbook Cursor]] — **protocolo executável**: papéis, ciclo recursivo, STATUS, passos P0–P11

## Convenções

- Documento final para juiz vive no repo da solução; aqui vive o raciocínio.
- Toda afirmação com número referencia a fonte (link ou saída de comando).
- Idioma padrão do vault: português do Brasil. Exceção: [[13 - Distribuição e Canais]],
  README e SUBMISSION.md no repo da solução — **inglês** para juízes estrangeiros.

## O projeto em uma frase

**Apura** (`apura.ai`) — agente-jornalista que lê diários oficiais municipais
todos os dias e produz boletim jornalístico verificável (evidência + confiança
calibrada) para os 2.504 municípios brasileiros que não têm imprensa local.
