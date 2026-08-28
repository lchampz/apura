# Regras do agente — Apura (hackathon micro1)

## Congelamento

Estamos em fase de refinamento pré-submissão. **NÃO adicionar feature nova.**
Todo trabalho é: integridade de entregável, honestidade de medição, reprodução.
Se uma tarefa parecer exigir feature nova, pare e pergunte.

Runbook de execução: `docs/17 - Runbook Cursor.md`.
Achados que originaram este congelamento: `docs/15 - Auditoria Pré-Submissão.md`.

## Regra de ouro da medição

**NUNCA** ajustar heurística (classifier, reader, verifier, ranking, filtros)
olhando resultado de caso que esteja em holdout. Casos de holdout constam em
`data/gabarito/HOLDOUT.md`.

Se um ajuste melhorar o holdout, isso **não é vitória** — é sinal de contaminação,
e precisa ser declarado, não celebrado. Já aconteceu uma vez neste projeto
(commit `45a9bf6`, holdout 0.879 → 0.987) e está documentado como falha.

## Regra de ouro da documentação

Todo número que aparece em `README.md`, `SUBMISSION.md`, `CHANGELOG.md` ou
`REPRODUCTION.md` vem de **saída de comando colada**, com a data em que foi gerada.
Proibido número de memória, número estimado, ou número herdado de versão anterior
do documento.

Se `npm run eval` mudar QUALQUER número, atualizar todos os documentos que citam
esse número **no mesmo commit**. Não existe "congelar métrica" e mexer no pipeline
depois — foi assim que o escalonamento humano ficou 35% no doc e 5% no runtime.

## Portão antes de fechar qualquer card

```bash
npm test
npm run eval -- --holdout
```

Ambos verdes, e nenhum número divergente de doc. Só então commitar.

## Evidência acessível

Nenhum documento voltado ao juiz (`README`, `SUBMISSION`, `REPRODUCTION`,
`CHANGELOG`) pode apontar evidência para caminho que o juiz não consiga abrir após
um `git clone` limpo. Se a evidência vive no vault, ela precisa estar versionada
dentro do repo.

## Segredos

`.env` é gitignored e **nunca** deve ser commitado. Nunca ecoar o valor de
`LLM_API_KEY` em log, fixture, mensagem de commit, documento ou saída de terminal.
Nenhuma string começando com `sk-ant-` pode ser versionada.

## Idioma

- Docs de juiz (`README`, `SUBMISSION`, `REPRODUCTION`, `CHANGELOG`): **inglês**
- Docs internos e comentários de negócio: **português BR**
- Excertos de diário oficial: **sempre português**, nunca traduzir

## Fronteiras invioláveis (ADRs)

1. Sem crawler próprio — só API Querido Diário
2. Sem julgamento de legalidade — reportar com evidência, humano conclui
3. Sem auto-envio a WhatsApp/email — humano aprova antes de habilitar share
4. Demo sempre funciona offline — casos versionados em `data/cases/`

## Protocolo de execução

Um passo por vez. Ao terminar, emitir o bloco `STATUS` no formato de
`docs/17 - Runbook Cursor.md` e **parar**. Não encadear passos por iniciativa
própria. Máximo 2 tentativas de auto-correção; na terceira falha, emitir
`STATUS: BLOQUEADO` e parar.

Ao fim de todo passo, reverificar os cinco invariantes globais (I1–I5 do doc 17),
inclusive os que o passo não tocou.
