# Arquitetura — Apura

Status: D1 scaffold concluído (commit fabe264). Decisões em `.squad/decisions.md`.

## Pipeline de agentes

```
[coletor]      API Querido Diário → PDF/texto do diário do dia (determinístico, sem LLM)
    |
[leitor]       segmenta o diário em atos candidatos (LLM barato)
    |
[classificador] tipifica cada ato: dispensa de licitação, contratação emergencial,
    |           nomeação, subsídio, decreto de emergência, outros (LLM barato)
    |
[validadores]  determinísticos, custo zero de token:
    |           CNPJ (dígito verificador), aritmética de valores, datas,
    |           coerência extrato × corpo do ato
    |
[verificador]  2ª passada adversarial: cada campo extraído precisa de trecho
    |           literal do diário como evidência; sem evidência → confiança cai
    |
[memória]      caderno por município: peculiaridades de diagramação, seções
    |           recorrentes, falsos positivos já corrigidos
    |
[editor]       redige o boletim final em linguagem jornalística sóbria
    |
[fila humana]  achados com confiança < limiar OU gravidade alta → revisão
               humana antes de publicar (ground rules 04/05)
```

Cada capability mapeada a uma justificativa (é isso que os 30 pts pedem):

| Capability | Onde | Por que existe |
|---|---|---|
| Tools | coletor + validadores | check determinístico é grátis e não alucina |
| Verificação | verificador adversarial | campo sem evidência literal não entra no boletim |
| Memória | caderno por município | diagramação varia por município; erro corrigido não se repete |
| Orquestração | papéis separados | leitor barato em volume, verificador caro só no que importa |
| Human-in-the-loop | fila de revisão | calibração: escalar pouco, mas nunca perder ato grave |

## Tríplice verificação

Posicionamento de produto: **validação cruzada com evidência**, não "anti-fakenews"
genérico. Três camadas independentes — cada uma barata ou determinística — antes
de publicar um achado:

| Camada | Módulo | O que faz | Custo |
|---|---|---|---|
| 1 — Determinística | `validadores` | CNPJ (dígito verificador), aritmética de valores, datas, coerência extrato × corpo | zero token |
| 2 — Adversarial | `verificador` | Cada campo extraído exige trecho literal do diário como evidência; sem evidência → confiança cai | LLM barato, só nos candidatos |
| 3 — Semântica (D2) | _embedding similarity_ | Similaridade claim↔trecho via embedding; detecta paráfrase correta vs. alucinação sutil | ML útil e barato (local ou API) |

Camada 3 é **opcional no D1** — entra no D2 como iteracao mensurável no changelog.
Não substitui camadas 1–2: embedding sozinho não valida CNPJ nem prova literalidade.

**Backlog (fora do escopo D1):** cruzamento com Portal da Transparência — categoria
de ato futura, não bloqueia eval vs gabarito manual.

ADR: `.squad/decisions.md` ADR-004.

## Estrutura prevista do repo da solução

```
hackaton/
  docs/            ← submódulo (este vault)
  data/
    cases/         diários baixados (PDF+texto), versionados
    gabarito/      rotulagem manual por diário (JSON)
  src/
    coletor/  leitor/  verificador/  memoria/  editor/
  eval/
    run.py         roda baseline e solução nos mesmos casos → tabela
  baseline/
    prompt.md      o prompt único do baseline
  package.json     npm install · npm run baseline · npm run eval · npm run boletim
  README.md        usuário, gargalo, valor, changelog, reprodução
```

## Design da avaliação (fechar antes do primeiro commit de solução)

1. Escolher 3-5 municípios com diagramação variada (mín. 1 do Nordeste,
   1 diário denso de capital, 1 município pequeno).
2. Baixar 12-15 diários de datas fixas (pin das URLs) → `data/cases/`.
3. Rotular à mão o gabarito: lista de atos relevantes + campos por ato.
   ~2-3h de trabalho manual no D1 — é o investimento mais rentável do hackathon.
4. `eval/run.py` compara saída (baseline ou solução) com gabarito → F1 + acurácia
   de campos + custo + tempo. Mesma tabela para todas as versões.
5. Congelar casos e gabarito depois do baseline. Mexeu no gabarito → reroda tudo.

## Riscos técnicos específicos

| Risco | Mitigação |
|---|---|
| Diário grande estoura contexto | leitor trabalha por seção/página; nunca o PDF inteiro num prompt |
| PDF com OCR ruim | preferir municípios com texto extraível; 1 caso ruim vira caso difícil documentado |
| API do QD fora do ar durante demo | casos versionados no repo; demo nunca depende de rede |
| Variação de diagramação quebra o leitor | é exatamente o que a memória por município resolve — documentar no changelog |
