# CARD-001 — Agente v0 (pipeline determinístico)

**Status:** Done  
**Coluna:** Done  
**Prioridade:** P0

## Objetivo

Implementar pipeline v0 offline: leitor → classificador → validadores → verificador → JSON, superando baseline F1=0.556.

## Critérios de aceite

- [x] `leitor.py` segmenta por Código Identificador (+ fallback MA)
- [x] `classificador.py` filtra aposentadorias republicadas
- [x] `make eval` F1 > 0.556
- [x] Changelog e diário de bordo atualizados com números

## Evidência

F1=1.000 · 7 casos · acurácia campos=1.000 · 21 testes
