# Apura (`apura.ai`)

Agente-jornalista que lê diários oficiais municipais e produz boletim
jornalístico verificável — cada achado com trecho literal, link para o PDF
original e confiança calibrada.

## Quem tem o problema

**2.504 municípios brasileiros** (45% do total) são desertos de notícia — nenhum
veículo de jornalismo local ativo. **20,66 milhões de pessoas** vivem neles
(Atlas da Notícia, 7ª ed., jul/2025). Usuários: observatórios sociais,
jornalistas regionais e vereadores sem estrutura.

## O gargalo

A prefeitura publica atos com efeito legal (dispensa de licitação, contratação
emergencial, nomeação) no diário oficial em PDF caótico — e ninguém lê.
Fiscalizar um município exige dezenas de páginas por dia.

## O valor

Boletim diário verificável que transforma silêncio administrativo em notícia
citável, com fila humana só para o incerto ou grave.

## Documentação completa

Raciocínio, plano, arquitetura e changelog vivem no vault Obsidian linkado como
submódulo `docs/`:

```bash
git submodule update --init docs
```

Ver `docs/00 - Índice.md` no vault.

## Reprodução

Reproduzir o pipeline completo offline, sem API key:

```bash
make setup      # uv sync — Python 3.12 (via uv)
make test       # 35 testes determinísticos
make eval       # F1 vs gabarito (20 casos; esperado ~0.775 global)
make eval HOLDOUT=1  # F1 train (5) vs holdout (15) — split em data/gabarito/HOLDOUT.md
make baseline   # roda pipeline em data/cases/ → data/baseline/
make boletim    # gera site/edicao.json do baseline
make trajetorias # exporta 3 trajetórias exemplo em data/trajetorias/
make site       # jornal estático em http://localhost:8080
```

**Requisitos:** `uv` instalado. **Tempo total:** ~2 minutos em máquina local.

**Modo offline (padrão):** `make baseline` usa `--offline` → pipeline híbrido
determinístico (regras + TF-IDF similaridade). **API key não necessária.**

**LLM híbrido:** blocos ambíguos podem consultar LLM via `apura.llm`. Sem
`LLM_API_KEY`, o stub cai nas regras. Com `APURA_USE_FIXTURES=1`, respostas
cacheadas em `data/fixtures/` permitem reproduzir chamadas LLM offline.

**Dados:** 20 diários versionados em `data/cases/` (5 municípios D1 + Teresina PI
+ Caxias MA no holdout R1).

## Estrutura

```
src/apura/     pipeline do agente
eval/          compara baseline vs solução
data/cases/    diários versionados (CC-BY Querido Diário)
site/          edição digital de demo
docs/          second brain (submódulo Obsidian)
```

## Licenças

- Código deste repo: a definir na submissão.
- Dados Querido Diário: CC-BY · código OKBR MIT.
