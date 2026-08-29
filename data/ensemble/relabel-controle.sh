#!/usr/bin/env bash
cd /Users/victor/Documents/dev/hackaton || exit 1
CASOS="2100105_2023-07-10 2100105_2023-07-11 2100303_2018-12-19 2100303_2022-07-08 2103000_2022-01-27 2103000_2022-01-31 2103000_2022-02-01 2103000_2022-03-16 2700706_2024-02-29 2700706_2024-03-05 2700706_2024-03-11 2700904_2024-02-28 2700904_2024-03-05 2700904_2024-03-11 2701209_2024-02-29 2701209_2024-03-04 2701209_2024-03-13 2211001_2021-05-05 2211001_2021-10-11 2211001_2021-12-22"
for C in $CASOS; do
  [ -f "data/prelabel/${C}.json" ] && { echo "$C cache"; continue; }
  cursor-agent -f --model composer-2.5 -p "Pré-rotule o diário data/cases/${C}.txt

Leia data/prelabel/2408003_2022-06-30.json primeiro — use EXATAMENTE esse schema, com model='composer-2.5 (via cursor-agent)' e usage=null.

TAXONOMIA: dispensa_licitacao, contratacao_emergencial, nomeacao, subsidio, decreto_emergencia, outros_relevantes, expediente, publicacao_rubrica.

OBJETIVO: ALTA RECALL. Liste TODO ato com potencial relevância fiscal ou de pessoal — extratos de contrato, adjudicações item a item, atas de registro de preços, nomeações, aposentadorias, diárias, tudo com valor ou CNPJ. Na dúvida INCLUA com confianca_rotulador='baixa'.
evidencia_trecho SEMPRE literal do arquivo, nunca parafraseado.

Grave em data/prelabel/${C}.json e responda só: OK <n>" --output-format text >/dev/null 2>&1
  [ -f "data/prelabel/${C}.json" ] && echo "$C ok" || echo "$C FALHOU"
done
~/.claude/notify/send.sh "Re-rotulagem do controle terminou. Reconciliando as reguas." info
echo FIM
