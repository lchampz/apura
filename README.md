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

## Reprodução rápida

```bash
make setup      # uv sync
make eval       # harness de avaliação (portão de qualidade)
make site       # jornal estático em localhost:8080
make municipios # lista candidatos nível 3 + população IBGE
```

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
