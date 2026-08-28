#!/usr/bin/env bash
cd /Users/victor/Documents/dev/hackaton || exit 1
JUIZES=("composer-2.5:composer")
for BATCH in data/ensemble/batch-*.json; do
  NN=$(basename "$BATCH" .json | sed 's/batch-//')
  N=$(python3 -c "import json;print(len(json.load(open('$BATCH'))))")
  for J in "${JUIZES[@]}"; do
    MODEL="${J%%:*}"; TAG="${J##*:}"
    OUT="data/ensemble/verdict-${NN}-${TAG}.json"
    [ -f "$OUT" ] && { echo "$NN/$TAG cache"; continue; }
    cursor-agent -f --model "$MODEL" -p "Você é um JUIZ EDITORIAL independente de diários oficiais municipais brasileiros. Julgue TODOS os ${N} atos de ${BATCH}.

CRITÉRIO ÚNICO: um jornalista local publicaria isso como notícia?

relevante=true: despesa pública, contratação, dispensa de licitação, transferência de valor, alteração de quadro de pessoal com efeito fiscal ou político, declaração de emergência.
relevante=false: rotina sem impacto fiscal, folha de pagamento rotineira, ata ou comunicado, errata, convocatória sem despesa, republicação de ato de ano anterior, remanejamento contábil interno (crédito suplementar, decreto orçamentário) — remanejar rubrica não é contratar.

IGNORE os campos 'proposto' e 'conf': são opinião de OUTRO rotulador. Julgue de forma independente, sem usá-los como âncora.

Grave em ${OUT} um JSON array puro, sem texto em volta, com os ${N} atos:
[{\"uid\":\"<uid exato>\",\"relevante\":true|false}]

Responda apenas: OK <n>" --output-format text >/dev/null 2>&1
    [ -f "$OUT" ] && echo "$NN/$TAG ok" || echo "$NN/$TAG FALHOU"
  done
done
~/.claude/notify/send.sh "Ensemble terminou os julgamentos. Consolidando." info
echo FIM
