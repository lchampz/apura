# Gabarito e Rotulagem — Apura

Status: **rascunho D1** · gabarito manual pendente (~2–3h de trabalho).

## Objetivo

Rotular à mão 12–15 diários de 3–5 municípios fixos para medir F1 de detecção
de atos relevantes e acurácia de campos extraídos. O gabarito é congelado após
o baseline — qualquer mudança exige rerodar todas as versões.

## Formato do gabarito (`data/gabarito/{territory_id}_{date}.json`)

```json
{
  "territory_id": "2700706",
  "date": "2024-03-05",
  "atos": [
    {
      "id": "ato-001",
      "tipo": "dispensa_licitacao",
      "relevante": true,
      "gravidade": "media",
      "campos": {
        "valor": 45000.00,
        "contratado": "Empresa Exemplo Ltda",
        "cnpj": "12.345.678/0001-90",
        "fundamento_legal": "Art. 75, II, Lei 14.133/2021"
      },
      "evidencia": "trecho literal copiado do diário",
      "pagina": 3,
      "notas_rotulador": "dispensa no meio de expediente — caso armadilha candidato"
    }
  ]
}
```

## Tipos de ato (taxonomia fechada)

| Tipo | Incluir no gabarito? | Exemplos |
|---|---|---|
| `dispensa_licitacao` | sim | contratação direta, inexigibilidade |
| `contratacao_emergencial` | sim | calamidade, urgência |
| `nomeacao` | sim | exoneração, designação |
| `subsidio` | sim | verba, auxílio, benefício |
| `decreto_emergencia` | sim | estado de calamidade |
| `outros_relevantes` | sim | ato com impacto fiscal/social claro |
| `expediente` | **não** (negativo) | atas, comunicados sem efeito fiscal |
| `publicacao_rubrica` | **não** | folha de pagamento rotineira |

## Critérios de relevância

**Relevante = true** quando o ato:
- envolve despesa pública, contratação ou transferência de valor;
- altera quadro de pessoal com efeito político/fiscal;
- declara emergência ou flexibiliza normas;
- um jornalista local publicaria em manchete ou segunda página.

**Relevante = false** quando:
- é rotina administrativa sem impacto fiscal;
- repete publicação anterior;
- é apenas convocatória de sessão ordinária.

## Campos obrigatórios por ato relevante

| Campo | Obrigatório | Regra de rotulagem |
|---|---|---|
| `tipo` | sim | um valor da taxonomia |
| `valor` | quando existir | número em reais, ponto decimal |
| `contratado` | quando existir | razão social ou nome da pessoa |
| `cnpj` | quando existir | validar com `validadores.validar_cnpj` |
| `fundamento_legal` | quando citado | trecho ou referência normativa |
| `evidencia` | sim | trecho literal mínimo de 20 caracteres |
| `pagina` | desejável | página no PDF |

## Gravidade (para fila humana)

| Nível | Critério |
|---|---|
| `alta` | valor > R$ 100.000, emergência, ou possível irregularidade |
| `media` | contratação relevante abaixo do limiar |
| `baixa` | nomeação rotineira, subsídio pequeno |

## Casos armadilha (obrigatórios no corpus)

1. **Dispensa diluída** — ato relevante no meio de expediente burocrático.
2. **Valor divergente** — extrato/resumo com valor diferente do corpo do ato.
3. **Falso positivo** — comunicado que parece contratação mas não é.

## Processo de rotulagem

1. Abrir PDF + texto (`txt_url`) lado a lado.
2. Listar todos os blocos candidatos.
3. Marcar relevantes com evidência literal.
4. Revisão cruzada (se possível) em 10% dos atos.
5. Salvar JSON; registrar tempo gasto (métrica secundária).

## Meta de qualidade do gabarito

- Dois rotuladores concordam em ≥ 90% dos atos relevantes (ideal; solo no hackathon: revisão em cold read no dia seguinte).
- Todo ato relevante tem evidência citável.
