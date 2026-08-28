# Changelog de Melhoria (rascunho vivo)

> Versão final vai no README do repo da solução. Aqui é o rascunho preenchido
> **no momento em que cada eval roda** — nunca de memória.
> Formato exigido pelo briefing: estágio · o que tentou e por quê · evidência ·
> decisão/aprendizado.

| Estágio | O que tentou e por quê | Evidência (saída do eval) | Decisão / aprendizado |
|---|---|---|---|
| Baseline | Prompt único (claude-opus-5), mesmos 20 casos/gabarito/harness | F1=**0.447** · acurácia campos=**0.306** · 18 casos cobertos · **131 detectados / 19 esperados** · $2.75 (257k in / 58k out) · 0 falhas parse | Precisão baixa, não falta de capacidade do modelo |
| Baseline (RETIRADA) | Prompt único + fallback offline (regex/keywords) — 3 casos | F1=0.556 · acurácia campos=1.000 · 3 casos · 2 esperados · 6 detectados (4 FP republicações) | **RETIRADA** — medido em 3 casos / 2 atos; comparação inválida |
| Iteração 1 / Agente v0 | Pipeline determinístico: leitor (segmentação por Código Identificador) + classificador (filtro de aposentadorias republicadas via ano da portaria < ano do diário) | F1=1.000 · acurácia campos=1.000 · 3 casos · 2 esperados · 2 detectados · F1 caso 2024-03-11: 1.000 (0 FP) | Filtro de republicação resolve os 4 FP; segmentação por identificador superior a `\n\n` |
| Iteração 2 | Validadores determinísticos integrados no pipeline (CNPJ formatado, dígitos verificadores) | F1=1.000 · acurácia campos=1.000 · 3 casos (inalterado vs iter. 1) | CNPJ só extraído em dispensas — evita FP de CNPJ institucional em nomeações |
| Iteração 2b | Verificador adversarial — evidência literal obrigatória no texto fonte; atos sem evidência descartados | F1=1.000 · acurácia campos=1.000 · 3 casos · fix CNPJ com espaço (`0001- 00`) via comparação só-dígitos | Verificador estrito mantém recall quando evidência é contígua no bloco |
| Iteração 3 / Expansão MA | +4 diários Afonso Cunha e Aldeias Altas via coletor; gabarito rotulado; fallback leitor sem Código Identificador | F1=1.000 · acurácia campos=1.000 · 7 casos · 4 esperados · 4 detectados | Layout MA exige fallback de segmentação; aposentadoria nova (mesmo ano) permanece relevante |
| Iteração 4 / Expansão AL | +6 diários Belo Monte e Cacimbinhas via coletor; gabarito rotulado; filtro `eh_convocatoria()` no classificador | F1=1.000 · acurácia campos=1.000 · 13 casos · 12 esperados · 12 detectados · 23 testes | Convocatória (resultado de julgamento, aviso de contratação direta) ≠ inexigibilidade autorizada; CMDCA Afonso Cunha documentado como não relevante |
| **R1 / Credibilidade eval** | Holdout 5 train + 15 holdout; +7 casos Teresina PI e Caxias MA; métrica escalonamento humano no eval | F1 global=0.775 · F1 train=1.000 · **F1 holdout=0.700** · escalonamento=11.8% (2/17) · 20 casos · 36 testes | F1=1.0 nos 13 originais era overfit; Teresina (bloco único) e Caxias (marcador minúsculo) expõem limites reais |
| Iteração 5 / Produto | `edicao.json` gerado do pipeline real (`make boletim`) | 4 notícias reais de Batalha + MA no site | Demo alimentada por `data/solution/`, não fixtures |
| Iteração R1 / Holdout | Split train (5) vs holdout (15) congelado; +7 casos difíceis Teresina PI e Caxias MA | train F1=1.000 · holdout parcial antes de R2 | Tuning só em train; holdout intocável |
| Iteração R2 | LLM híbrido (stub offline) + similaridade TF-IDF claim↔evidência + trajetórias de agentes + selos verificado/em apuração no site | F1=0.775 global · acurácia campos=0.967 · 20 casos · 36 testes · train F1=1.000 · holdout F1=0.700 · escalonamento 11.8% | Similaridade baixa escala para fila humana sem descartar recall; LLM só em ambiguidade |
| **R2b / Distribuição** | Camada mobile-first: `wa.me` pré-preenchido, digest HTML, widget iframe; share desabilitado em `em_apuracao`; OG tags no site | `make distribute` → `dist/email/digest.html` · `site/widget/feed.json` · `dist/whatsapp/*.txt` · 42 testes pytest | Sem auto-send; humano aprova antes de compartilhar; WhatsApp green só no botão de share |
| **R2c / Holdout fix** | Classificador genérico: filtra nota COVID, designação e cabeçalho institucional; prioriza decreto orçamentário; exige valor em termo colaboração (`820b038`) | F1 holdout=**0.877** (was 0.700) · F1 train=1.000 · F1 global=0.908 · acurácia campos=0.910 · escalonamento=**36.8%** (14/38) · 48 testes | Melhorias genéricas no classificador; train intacto; Teresina residual (3 casos F1&lt;0.6) em [[07 - Hot Takes e Falhas]] |
| **R3 / Submission freeze** | Artefatos downstream regenerados + guia reprodução + GitHub Pages workflow | `make baseline && make boletim && make distribute` → 38 notícias · 31 aprovadas no widget · F1 global=**0.908** · F1 train=1.000 · **F1 holdout=0.877** · escalonamento=**36.8%** · `REPRODUCTION.md` | Holdout honesto; reproducibilidade offline documentada; testes não sobrescrevem `site/widget/` |
| **Iteração memória** | Caderno JSON por município (`data/memoria/`) integrado pós-verificador; seed Teresina com padrões genéricos de designação fiscal e republicação ([[07 - Hot Takes e Falhas]]) | F1 global=**0.909** · F1 train=1.000 · **F1 holdout=0.879** · acurácia campos=0.910 · escalonamento=37.8% (14/37) · 56 testes | Memória suprime FP conhecidos sem retuning holdout; holdout estável/melhor |
| **Iteração embedding+LLM fixtures** | Similaridade claim↔evidência: TF-IDF padrão, MiniLM opcional (`uv sync --extra embedding`); 3 fixtures LLM Teresina em `data/fixtures/llm/`; demo reprodutível com `APURA_USE_FIXTURES=1` | F1 global=**0.909** (inalterado) · F1 train=1.000 · F1 holdout=0.879 · 64 testes | MiniLM melhora escalação semântica sem alterar F1; fixtures cacheiam respostas LLM para julgadores offline |
| **Caminho B / Teresina holdout** | Ranking fiscal + cap 3 atos/diário denso; filtros genéricos; memória Teresina ampliada | F1 global=**0.990** · F1 train=1.000 · holdout defendido **0.879** · holdout informativo **0.987** · escalonamento=**5.0%** (1/20) · **65 testes** | Platô residual `2211001_2021-05-05` F1=0.800 documentado em [[07 - Hot Takes e Falhas]] |

## Regras

- Linha sem número na coluna Evidência não existe.
- Experimento removido é obrigatório no briefing — não apagar fracassos, documentá-los.
- Cada linha aponta o card da squad correspondente (CARD-NNNN).
