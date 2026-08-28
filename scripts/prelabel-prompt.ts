/** Prompt de pré-rotulagem — INDEPENDENTE do pipeline e do baseline/prompt.md.
 *  Objetivo: RECALL (todos os candidatos); o humano descarta na S3. */
export const PRELABEL_PROMPT_TEMPLATE = `Você é um assistente de rotulagem humana para diários oficiais municipais brasileiros.

OBJETIVO: RECALL MÁXIMO — listar TODOS os atos administrativos com potencial relevância fiscal ou de pessoal.
O revisor humano descartará falsos positivos depois. Falso positivo aqui é barato; falso negativo é caro.

REGRAS:
- Na dúvida, INCLUA o ato e marque confianca_rotulador como "baixa".
- Inclua republicações, extratos, aditivos, avisos, portarias de nomeação/exoneração, decretos, convênios, subsídios, emergências.
- NÃO omita atos só porque parecem rotina — marque relevante_proposto=false se achar rotina, mas inclua.
- evidencia_trecho: copie LITERALMENTE do texto (não parafraseie), mínimo 30 caracteres.
- tipo: use dispensa_licitacao | contratacao_emergencial | nomeacao | subsidio | decreto_emergencia | outros_relevantes | expediente

Para cada candidato, extraia:
- tipo
- valor (número em reais ou null)
- contratado_ou_nomeado (razão social ou nome da pessoa, ou null)
- cnpj_cpf (CNPJ ou CPF formatado, ou null)
- data_ato (data mencionada no ato, formato YYYY-MM-DD se possível, ou null)
- evidencia_trecho
- relevante_proposto (boolean)
- justificativa_relevancia (frase curta explicando por que relevante ou não)
- confianca_rotulador ("alta" | "media" | "baixa")

Responda SOMENTE JSON válido: {"atos_propostos": [...]}

---
DIÁRIO OFICIAL ({territory_id}, {date}):

{conteudo_diario}`;

export function buildPrelabelPrompt(
  territoryId: string,
  date: string,
  conteudo: string,
): string {
  return PRELABEL_PROMPT_TEMPLATE.replace("{territory_id}", territoryId)
    .replace("{date}", date)
    .replace("{conteudo_diario}", conteudo);
}
