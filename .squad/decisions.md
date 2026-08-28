# Apura — decisões arquiteturais (ADR)

## ADR-001 — Nome do produto: Apura

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

O projeto iniciou como "Radar Cívico" no second brain. Precisávamos de nome
curto, memorável, com domínio disponível e tom jornalístico.

### Decisão

Adotar **Apura** (`apura.ai`) — verbo jornalístico brasileiro ("em apuração"),
duplo sentido investigativo + publicação.

### Consequências

- Masthead, site e README usam APURA.
- Notas antigas referenciam Radar Cívico como nome de trabalho.

---

## ADR-002 — Escolha do projeto hackathon

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

Rubric micro1 exige problema específico, eval mensurável, reprodutibilidade e
originalidade. Candidatos avaliados em `docs/02 - Escolha do Projeto.md`.

### Decisão

**Apura** — agente-jornalista de diários oficiais para desertos de notícia,
usando API Querido Diário (CC-BY) e métrica F1 vs gabarito manual.

### Alternativas descartadas

- Corretor ENEM (clichê)
- Tradutor burocratês (eval subjetiva)
- Portal Transparência standalone (absorvido como categoria de ato)

### Consequências

- Escopo sagrado: 3–5 municípios, sem crawler próprio, sem julgamento legal.
- Baseline = prompt único; portão de qualidade = `make eval`.

---

## ADR-003 — Portão de qualidade

**Data:** 2026-08-28  
**Status:** aceito

### Decisão

`make eval` executa `eval/run.py` — compara pipeline vs `data/gabarito/`.
Placeholder até gabarito manual existir; estrutura determinística desde D1.

---

## ADR-004 — Tríplice verificação (não "anti-fakenews")

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

Posicionamento fácil de cair em "detector de fake news" genérico — rubric micro1
pede problema específico e eval mensurável. O diferencial do Apura é **validação
cruzada com evidência literal** sobre diários oficiais, não julgamento de veracidade
de mídia em geral.

### Decisão

Adotar **tríplice verificação** como arquitetura de confiança:

1. **Validadores determinísticos** — CNPJ, aritmética, datas, coerência extrato × corpo (custo zero de token).
2. **Verificador adversarial** — cada campo extraído exige trecho literal do diário; sem evidência → confiança cai.
3. **Similaridade semântica claim↔trecho** (embedding, opcional D2) — ML útil e barato para detectar paráfrase válida vs. alucinação sutil.

Camada 3 não substitui 1–2; entra como iteracao mensurável no changelog (D2).

### Alternativas descartadas

- **"Anti-fakenews" genérico** — escopo difuso, eval subjetiva, fora do problema do usuário.
- **Portal da Transparência como gate D1** — valor alto, mas atrasa baseline; vai para backlog.

### Consequências

- README e pitch usam "validação cruzada com evidência", não "anti-fake".
- `eval/run.py` mede F1 vs gabarito manual; cruzamento externo é card futuro.
- Embedding similarity documentado em `docs/03 - Arquitetura.md` e changelog iteracao 2b.

---

## ADR-005 — Distribution channels + English-first submission

**Data:** 2026-08-28  
**Status:** aceito

### Contexto

Audiências em desertos de notícia consomem no celular (WhatsApp, email, widgets
de ONGs) — não em homepages de jornal. Juízes estrangeiros do hackathon precisam
entender problema, reprodução e valor sem barreira de idioma. Ground rules exigem
aprovação humana antes de ações consequentes (envio, publicação externa).

### Decisão

1. **Distribuição mobile-first** como escopo R2b, documentado em
   `docs/13 - Distribuição e Canais.md`:
   - WhatsApp: card shareable (OG preview) + botão `wa.me` com digest pré-preenchido;
     **sem auto-send** — abre UI de compose; humano aprova antes de habilitar share.
   - Email: template HTML digest por município; preview/export local, sem SMTP automático.
   - Widget: `<iframe>` (ou script embed) para sites de observatórios; read-only.
   - Stretch: story card 1080×1920 PNG — upload manual.

2. **English-first para submissão:** `README.md` e `SUBMISSION.md` em inglês.
   UI de demo e labels para juízes em EN. Texto legal do diário permanece PT com
   camada de resumo EN acima do trecho literal.

3. **WhatsApp green (`#25D366`)** restrito ao botão de share — não é cor de marca
   (marca continua lacre `#8B1E2F`). Ver `docs/11 - Design da Edição Digital.md`.

### Alternativas descartadas

- **WhatsApp Business API / auto-send** — viola ground rule de aprovação humana;
  complexidade e credenciais fora do prazo R2b.
- **PT-only README** — penaliza juízes internacionais; excertos PT preservados na
  camada de evidência.
- **PWA / push notifications** — escopo inflado; distribuição via canais existentes
  (share, email, embed) é suficiente para demo.

### Consequências

- R2b entra no cronograma em [[01a - Plano de Execução]] — paralelo ao site polido.
- Critérios de aceite verificáveis em `docs/13` §6.
- Perfil atualizado: distribuição mobile-first + docs EN para juízes.
- Implementação (`site/`, `make digest`, widget) é card de build — esta ADR fixa escopo.

---

## ADR-006 — Full Node/TypeScript engine migration

**Data:** 2026-08-28  
**Relacionado a:** CARD-002 (Node migration) | `docs/14 - Node Architecture.md`

### Contexto

O Apura nasceu em Python 3.12 (`src/apura/`, uv, Makefile) com demo web
fragmentada: React/Vite em `landing/`, edição estática em `site/`, embed separado.
Para submissão e manutenção pós-hackathon, um runtime único reduz fricção de
reprodução (juízes precisam de Node para landing *e* Python para pipeline), elimina
duplicação de tipos JSON e permite unificar landing + edição + embed em
`apps/web/`. O pipeline Python atingiu F1=1.000 em 7 casos — referência de
paridade, não destino final.

Fronteiras invioláveis (ADR-002, ADR-004, ADR-005) permanecem; só muda a
implementação e o layout do repo.

### Opções consideradas

| Opção | Pro | Contra |
|---|---|---|
| **A — Migração total Node 22 + TS strict (pnpm workspaces)** | Um runtime na demo; tipos compartilhados engine↔web; Vitest+Vite stack coerente; juiz roda `pnpm install && pnpm run eval` | Custo upfront 3 dias; risco de regressão F1; PDF parser diferente de pdfplumber |
| **B — Python engine + frontend Node (status quo estendido)** | Zero risco de regressão no pipeline; porte zero | Dois runtimes na reprodução; tipos duplicados; Makefile + npm; landing/site/embed permanecem fragmentados |
| **C — Strangler gradual (Python CLI + TS por módulo via subprocess)** | Migração incremental | Dois runtimes *permanentes*; fronteira subprocess frágil; pior DX que A ou B |

### Decisão

Adotar **opção A**: migrar o engine para `packages/engine/` (TypeScript 5.x
strict, Node 22 LTS, pnpm workspaces), unificar demo em `apps/web/`, mover
Python para `legacy/python/` como referência read-only até sign-off de paridade,
substituir Makefile por npm scripts. Especificação completa em
`docs/14 - Node Architecture.md`.

### Consequências

**Fica mais fácil**
- Reprodução single-runtime (`pnpm run test && pnpm run eval && pnpm run dev`)
- Tipos Zod compartilhados entre pipeline, eval e React
- CI/GitHub Pages com uma cadeia de build

**Fica mais difícil**
- Paridade F1 exige testes golden-file Python↔Node durante D1–D2
- Extração PDF pode divergir — exige validação em 3+ PDFs antes de fechar leitor
- Contribuidores Python puros precisam de Node 22 no PATH

**Irreversível / caro de reverter**
- Remoção de `Makefile` e `site/` após D3 — voltar exige reconstituir layout
- Histórico git do engine passa a ser TS; Python congela em `legacy/python/`

**Dependências novas (avaliadas)**

| Dependência | Papel | Alternativa descartada |
|---|---|---|
| pnpm | workspaces | npm workspaces — ok, pnpm escolhido por velocidade e strictness |
| Vitest | testes engine | pytest — acoplado ao Python |
| Zod | schemas | class-validator — menos ergonômico com TS infer |
| pdf-parse | texto PDF | pdfjs-dist — reserva se pdf-parse falhar layout |
| picocolors | CLI color | chalk — ESM friction menor com picocolors |

Sem runtime Python no caminho de produção pós-D3. Sem crawler próprio (ADR-002).
Sem novas dependências de embedding até D2 provar necessidade (similaridade
permanece flag opcional).

### Revisitar quando

- F1 holdout cair > 5 pp vs `legacy/python/` após sign-off D3
- Necessidade de publicar `@apura/engine` como pacote npm externo
- Node 22 LTS atingir EOL (2027-04) — planejar bump para próximo LTS

### Fases de entrega

| Dia | Escopo | Gate |
|---|---|---|
| D1 | Monorepo, validators, eval, Python → legacy | `pnpm test && pnpm eval` ≥ Python baseline |
| D2 | Pipeline LLM completo + paridade train | F1 train ≥ 0.556; fixtures offline |
| D3 | apps/web unificado + distribution; remove Makefile | Demo offline; holdout eval documentado |
