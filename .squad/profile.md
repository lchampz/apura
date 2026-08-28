# Profile — Apura (hackaton micro1)

> Gerado no onboard D1. Fatos do projeto; processo em `.squad/decisions.md`.

## Identidade

| Campo | Valor |
|---|---|
| Produto | Apura (`apura.ai`) |
| Tipo | Agente-jornalista de diários oficiais |
| Repo solução | `/Users/victor/Documents/dev/hackaton` |
| Second brain | submódulo `docs/` → vault Obsidian Hackaton |
| Harness squad | `/Users/victor/Documents/dev/squad` |

## Stack

| Camada | Tecnologia |
|---|---|
| Linguagem | Python 3.12 |
| Pacotes | uv + pyproject.toml |
| HTTP | requests |
| PDF | pdfplumber |
| Schema | pydantic |
| CLI/output | rich |
| Site demo | HTML/CSS/JS estático (`site/`) |
| Dados | Querido Diário API (CC-BY), IBGE população |

## Portão de qualidade

```bash
make eval    # eval/run.py — F1 vs gabarito
make test    # pytest tests/ — validadores determinísticos
```

Ambos devem passar antes de fechar card. `make eval` retorna placeholder até
gabarito existir — aceitável no D1 manhã; obrigatório medir no D1 tarde.

## Mapa do código

| Caminho | Papel |
|---|---|
| `src/apura/coletor.py` | API Querido Diário, download casos |
| `src/apura/leitor.py` | segmentação (stub LLM) |
| `src/apura/classificador.py` | tipificação de atos (stub) |
| `src/apura/validadores.py` | CNPJ, datas, valores — **implementado** |
| `src/apura/verificador.py` | evidência literal (stub) |
| `src/apura/memoria.py` | JSON por município (stub) |
| `src/apura/editor.py` | gera `edicao.json` |
| `src/apura/fila.py` | escalonamento humano (stub) |
| `src/apura/llm.py` | cliente provider-agnostic + fixtures |
| `eval/run.py` | harness de avaliação |
| `scripts/selecionar_municipios.py` | candidatos nível 3 + IBGE |
| `site/` | edição digital demo |
| `data/cases/` | PDFs/txt versionados |
| `data/gabarito/` | rotulagem manual JSON |
| `baseline/prompt.md` | prompt único baseline |

## Convencoes

- Português BR em docs internos do vault e comentários de negócio; **README,
  SUBMISSION.md e spec de distribuição (`docs/13`) em inglês** para juízes estrangeiros.
- UI de submissão: labels EN; excertos do diário permanecem PT com camada EN.
- Módulos flat em `src/apura/` (sem over-engineering D1).
- Validadores determinísticos antes de LLM — token é caro, regex é grátis.
- Fixtures LLM em `data/fixtures/llm/` com `APURA_USE_FIXTURES=1`.
- Commits: mensagens claras; nunca secrets (.env gitignored).

## Fronteiras invioláveis

1. Sem crawler próprio — só API Querido Diário.
2. Sem julgamento de legalidade — reportar com evidência, humano conclui.
3. 3–5 municípios fixos declarados — não escalar para "Brasil inteiro".
4. Demo offline — casos em `data/cases/`; rede opcional no dev.
5. Gabarito congelado pós-baseline — mudança exige rerodar tudo.

## Usuarios e valor

- **Usuários:** observatórios sociais, jornalistas regionais, vereadores.
- **Gargalo:** PDF caótico diário que ninguém lê.
- **Números:** 2.504 desertos de notícia; 20,66 mi pessoas (Atlas v7).
- **Distribuição:** mobile-first — WhatsApp share, email digest, widget embed;
  gate humano antes de envio (ADR-005).

## Comandos uteis

```bash
make setup
make eval
make test
make site
make municipios
make download-cases
```

## Documentacao

Plano e specs: `docs/01a - Plano de Execução.md`, `docs/08`–`docs/13`.
Submissão juízes: `README.md`, `SUBMISSION.md` (EN).
