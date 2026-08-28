# 18 — Visão e Roadmap Evolutivo

> Idealização pós-submissão. Nem tudo aqui vai ser construído — o documento existe
> para ter **opções avaliadas** e **hipóteses falsificáveis**, não para virar
> backlog. Cada fase tem um gate que pode matá-la.
> Estado atual e achados: [[15 - Auditoria Pré-Submissão]] · execução: [[17 - Runbook Cursor]].

---

## 1. O que o projeto realmente é

O Apura é descrito hoje como "agente que lê diário oficial". Essa descrição
subestima o ativo e aponta o roadmap para o lugar errado.

**Ler PDF não é defensável.** Querido Diário já resolveu coleta; qualquer LLM
decente extrai texto. Se o produto fosse leitura, ele seria copiável num fim de
semana — e a medição de hoje prova isso pelo avesso: o baseline com `claude-opus-5`
lê tudo perfeitamente bem e ainda assim detecta **131 atos onde 19 importam**.

O que é defensável são três coisas que ninguém tem:

| Ativo | Por que é escasso | Estado hoje |
|---|---|---|
| **Corpus rotulado** de atos de diário oficial BR | Não existe público; custa hora humana especializada | 20 edições, 19 atos |
| **Confiança calibrada** | Exige medir acerto contra verdade ao longo do tempo | heurística alto/médio/baixo |
| **Critério editorial codificado** | É o que separa 19 de 131 | implícito no pipeline |

**Reframe:** o produto não é leitura, é **critério** — e o ativo é o corpus que
ensina o critério. Todo o roadmap abaixo gira em torno de baratear a produção de
verdade rotulada, porque é ali que está o gargalo real de escala. Não é computação,
não é modelo, não é coleta. É rotulagem.

---

## 2. A funcionalidade que muda o jogo: detecção cross-municipal

Se houver uma única coisa a construir depois do hackathon, é esta.

**O argumento:** um jornalista local enxerga uma cidade. Um agente enxerga 2.504.
Existe uma classe inteira de pauta que **só é visível na escala** e que nenhum
humano no município consegue produzir — não por falta de competência, mas por falta
de campo de visão.

Padrões detectáveis com dados que o pipeline **já extrai e valida** (CNPJ, valor,
data, tipo de ato):

| Padrão | Sinal | Por que é pauta |
|---|---|---|
| Mesmo CNPJ vencendo dispensas em N municípios vizinhos no mesmo período | grafo fornecedor↔município | indício de articulação regional |
| Contratos com **valor idêntico** em municípios diferentes | igualdade exata de valor + proximidade temporal | sugere template/combinação |
| Empresa constituída poucas semanas antes de vencer | data de abertura CNPJ vs data do ato | clássico de fraude licitatória |
| Fornecedor cuja receita só existe em contrato público | ausência de outra pegada | risco de empresa de fachada |
| Mesma justificativa de emergência copiada entre cidades | similaridade textual alta entre municípios | decreto de emergência industrializado |

**Por que isso importa estrategicamente:** move o produto de "resume o que já está
público" para "revela o que não estava visível em lugar nenhum". A primeira coisa
qualquer LLM faz; a segunda exige corpus, escala e memória — exatamente os três
ativos da seção 1.

**Validável barato:** a similaridade textual e o grafo de CNPJ rodam offline sobre
o corpus atual. Com 20 edições não haverá sinal, mas com 200 já dá para testar a
hipótese sem construir plataforma nenhuma.

---

## 2.1 Segunda funcionalidade de padrão: nomeações

Descoberta durante a rotulagem do corpus, ao decidir se nomeação isolada entra no
gabarito. A resposta do revisor humano reformulou o problema:

> Nomeação isolada é rotina. O que seria notícia é a **série** — vários servidores
> com o mesmo sobrenome, ou a mesma convocação repetida para o mesmo servidor.

É a mesma estrutura da detecção cross-municipal da seção 2, aplicada a pessoal em
vez de fornecedores: **o ato individual não carrega sinal; a distribuição carrega.**

| Padrão | Sinal | Por que é pauta |
|---|---|---|
| Vários nomeados com o mesmo sobrenome numa gestão | frequência do sobrenome vs. base populacional local | indício de nepotismo |
| Mesma pessoa convocada ou nomeada repetidamente | repetição de CPF/nome em atos distintos | possível cargo fantasma ou fraude de posse |
| Pico de nomeações às vésperas de vedação eleitoral | densidade temporal vs. marco legal | conecta com a camada eleitoral |
| Nomeação e exoneração da mesma pessoa em janela curta | pareamento temporal | contratação de conveniência |

**Consequência para o gabarito:** nomeações individuais ficam `relevante=false`, e
isso está correto — não são notícia isoladamente. Medir o pipeline pela detecção
delas seria medir a coisa errada.

**Consequência para o roadmap:** é a evidência mais forte de que o produto não é
"ler o diário" e sim "ver o que só aparece na escala" — a tese da seção 1, chegando
agora por um segundo caminho independente.

---

## 3. Eixos de evolução

### E1 — Baratear a verdade (rotulagem)

O gargalo. Enquanto rotular custar hora humana pura, o corpus não passa de algumas
dezenas de casos — e nenhuma métrica sobre 19 atos convence ninguém.

1. **Pré-rotulagem assistida.** O LLM propõe o rótulo; o humano só confirma ou
   corrige. Meta: 10× mais casos pelo mesmo esforço.
   *Armadilha:* o humano vira carimbador e o gabarito herda o viés do modelo.
   Mitigação: medir taxa de correção — se cair perto de zero, o humano parou de
   olhar, e o gabarito perdeu valor.
2. **Rotulagem por discordância.** Rodar N configurações do pipeline; onde
   concordam, aceitar automaticamente; onde discordam, mandar ao humano. Concentra
   esforço humano exatamente onde há informação.
3. **Correção do usuário vira gabarito.** A fila de revisão humana já existe. Cada
   aprovação ou rejeição é um rótulo de graça. É o flywheel: uso → rótulo →
   qualidade → uso.

### E2 — Calibração (confiança que significa alguma coisa)

Hoje a confiança é heurística alto/médio/baixo. Para um observatório social, uma
confiança mal calibrada é **pior que nenhuma** — ela transfere risco sem avisar.

- Medir calibração de verdade: *quando o sistema diz 0,9, ele acerta 90%?*
  Métrica: **ECE** (expected calibration error) e reliability diagram.
- Incorporar a **métrica de silêncio**: precisão em dias sem ato relevante. Hoje
  invisível — e é onde a solução mais ganha do baseline.
- Consequência de produto: o gate de revisão humana deixa de ser regra fixa e passa
  a ser função do custo de erro. Ato grave com confiança 0,7 escala; ato rotineiro
  com 0,7 publica.

### E3 — Vigilância (de boletim para monitor)

O boletim é passivo: o usuário lê o que o agente achou relevante. A evolução óbvia
é deixar o usuário **declarar o que importa para ele**.

- "Me avise sobre este CNPJ" · "esta secretaria" · "contratos acima de R$ X" ·
  "qualquer dispensa nesta cidade".
- Muda o verbo do produto de *ler* para *me avise quando* — e muda a métrica de
  engajamento de pageview para alerta acionado.
- Barato de construir sobre o que existe: os canais de distribuição já estão
  prontos (WhatsApp, email, widget).

### E4 — Rede cross-municipal

Seção 2. É onde E1 (corpus), E2 (confiança) e E3 (vigilância) se combinam e viram
algo que nenhum concorrente com um LLM copia em um fim de semana.

### E5 — Prova e auditabilidade

Contexto jurídico exige cadeia de evidência. Se um achado virar matéria e for
contestado, precisa haver prova de que o excerto não foi adulterado.

- Hash do PDF fonte + timestamp + link permanente por afirmação.
- Diferencia "o documento diz, e aqui está o byte" de "o LLM disse".
- Barato, e é o tipo de rigor que um observatório social entende imediatamente.

---

## 4. Cronograma evolutivo (unidade: **sessão**, não semana)

Este projeto entregou **45 commits em 2h37**. Cronograma em semanas seria ficção.
A unidade honesta é a **sessão**: 2–4h de trabalho assistido por IA, com portão de
qualidade rodando ao fim.

| Fase | Escopo | Sessões | Gate de saída |
|---|---|---|---|
| **F0 — Submissão** | ablação, métrica de silêncio, holdout-2 limpo, higiene, vídeo | **2–3** | entregáveis completos; todo número com comando ao lado |
| **F1 — Provar que escala** | rotulagem assistida (E1.1), 100 edições / 20 municípios de ≥5 estados, calibração medida (E2) | **4–6** | **H1** abaixo |
| **F2 — Revelar o invisível** | vigilância (E3), cross-municipal sobre o corpus ampliado (E4), auditabilidade (E5) | **6–8** | **H4** abaixo |
| **F3 — Plataforma** | multi-tenant, API pública, flywheel de correção (E1.3) | **10+** | **H5** abaixo |

O salto de custo real está entre F2 e F3: até F2 é software; F3 é operação — SLA,
suporte, custo recorrente de inferência, responsabilidade sobre o que é publicado.
**F3 só se justifica se H5 passar.**

---

## 5. Validação: hipóteses falsificáveis

O projeto adotou disciplina de eval e apanhou por não segui-la à risca. O roadmap
herda a mesma regra: **cada fase tem uma hipótese que pode ser derrubada por
medição, com o critério de morte escrito antes de medir.**

| # | Hipótese | Falsificada se | Consequência se falsificar |
|---|---|---|---|
| **H1** | O pipeline generaliza além de AL/MA/PI | F1 holdout cai **>15pp** em municípios de outros estados | o critério era regional, não geral — voltar a E1 antes de qualquer feature |
| **H2** | Rotulagem assistida é ~10× mais barata sem perder qualidade | concordância humano↔pré-rótulo **<85%**, ou taxa de correção humana **≈0** (carimbo) | rotulagem volta a ser manual; corpus cresce devagar; F3 morre |
| **H3** | Confiança é calibrável | **ECE > 0,15** após calibração | remover o número de confiança da UI — melhor não exibir que exibir errado |
| **H4** | Cross-municipal produz pauta real | em **100 achados**, nenhum jornalista confirma valor editorial | E4 é vaidade técnica; matar e focar em E3 |
| **H5** | Existe demanda real | nenhum observatório usa **4 semanas seguidas** sem incentivo | não vira plataforma; permanece ferramenta aberta |

**H4 é a mais importante e a mais fácil de enganar a si mesmo.** "Padrão
estatisticamente interessante" ≠ "pauta". O juiz da hipótese tem que ser um
jornalista externo, não o autor do sistema — pela mesma razão que um holdout tocado
por tuning deixa de ser holdout.

---

## 6. Anti-roadmap: o que **não** fazer

Tão importante quanto a lista de cima. Cada item abaixo é sedutor e desperdiça o
recurso escasso.

| Ideia | Por que parece boa | Por que não |
|---|---|---|
| **Crawler próprio** | independência da API | Querido Diário resolveu; é reconstruir problema resolvido. Já é fronteira inviolável (ADR-002) |
| **Julgamento de legalidade** | "o agente aponta a irregularidade" | risco jurídico e destruição de confiança. Reportar com evidência; o humano conclui |
| **Cobertura nacional cedo** | 2.504 municípios é o pitch | sem gabarito, cobertura vira ruído em escala. Escalar cobertura **antes** de E1 multiplica erro, não valor |
| **App mobile nativo** | "mobile-first" | WhatsApp já é o canal e o público está lá. PWA no máximo |
| **Fine-tuning de modelo** | métrica melhor | o gargalo é rotulagem, não capacidade — a ablação e o baseline de 131 atos mostram que o modelo já é forte o bastante. Fine-tuning cedo é otimizar a parte que não é o gargalo |
| **Dashboard de analytics** | parece produto sério | ninguém em observatório social pede dashboard; pedem alerta certo na hora certa |

---

## 7. O que fazer na próxima sessão

Ordem, com justificativa de retorno:

1. **Métrica de silêncio** — 7 das 20 edições não têm ato relevante; o baseline
   inventou 7 atos nelas e a solução reportou 0. Maior acerto do projeto, hoje
   invisível na métrica. Barato.
2. **Holdout-2 limpo** — rotular antes de rodar, congelar, rodar uma vez. Converte
   "declaramos contaminação" em "medimos limpo depois". Resolve o denominador de 19
   atos e o resíduo da contaminação de uma vez.
3. **Cross-municipal exploratório** — só o grafo de CNPJ sobre o corpus atual, sem
   produto, sem UI. Não vai achar nada com 20 edições, e é exatamente esse o ponto:
   estabelece o método antes de haver dados, para que a hipótese H4 possa ser testada
   de verdade quando o corpus crescer.
