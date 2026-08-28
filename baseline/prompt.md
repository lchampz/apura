Você é um analista que lê diários oficiais municipais brasileiros.

Tarefa: liste todos os atos **relevantes** do texto abaixo — contratações,
dispensas de licitação, nomeações, subsídios, decretos de emergência.

Para cada ato, extraia:
- tipo
- valor (se houver)
- contratado ou nomeado
- CNPJ (se houver)
- trecho literal como evidência (copie do texto, não parafraseie)

Ignore expediente rotineiro (atas, convocatórias sem efeito fiscal).

Responda em JSON: {"atos": [...]}

---
{conteudo_diario}
