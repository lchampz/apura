import { z } from "zod";

export const ACT_TYPES = [
  "dispensa_licitacao",
  "contratacao_emergencial",
  "nomeacao",
  "subsidio",
  "decreto_emergencia",
  "outros_relevantes",
  "expediente",
] as const;

export type ActType = (typeof ACT_TYPES)[number];

export const BlockSchema = z.object({
  indice: z.number(),
  texto: z.string(),
  codigo_identificador: z.string().nullable().optional(),
  strategy: z.string().optional(),
});

export type Block = z.infer<typeof BlockSchema>;

export const ActSchema = z.object({
  id: z.string().optional(),
  indice: z.number().optional(),
  texto: z.string().optional(),
  codigo_identificador: z.string().nullable().optional(),
  tipo: z.string().optional(),
  relevante: z.boolean().optional(),
  valor: z.union([z.number(), z.string(), z.null()]).optional(),
  contratado_cnpj: z.string().nullable().optional(),
  fundamento: z.string().nullable().optional(),
  evidencia_trecho: z.string().nullable().optional(),
  evidencia: z.string().nullable().optional(),
  gravidade: z.string().optional(),
  confianca: z.number().optional(),
  verificado: z.boolean().optional(),
  em_apuracao: z.boolean().optional(),
  similaridade_score: z.number().optional(),
  republicado: z.boolean().optional(),
  classificador: z.string().optional(),
  llm_usado: z.boolean().optional(),
  llm_motivo: z.string().optional(),
  tipo_corrigido_memoria: z.boolean().optional(),
  suprimido_memoria: z.boolean().optional(),
  motivo_memoria: z.string().optional(),
});

export type Act = z.infer<typeof ActSchema>;

export const GazetteSchema = z.object({
  territoryId: z.string(),
  territoryName: z.string(),
  stateCode: z.string(),
  date: z.string(),
  edition: z.string(),
  pdfUrl: z.string().url(),
  txtUrl: z.string().url().nullable(),
  isExtraEdition: z.boolean(),
});

export type Gazette = z.infer<typeof GazetteSchema>;

export const GabaritoSchema = z.object({
  territory_id: z.string(),
  date: z.string(),
  atos: z.array(ActSchema),
});

export type Gabarito = z.infer<typeof GabaritoSchema>;

export const EditionSchema = z.object({
  case_id: z.string().optional(),
  territory_id: z.string(),
  date: z.string(),
  modo: z.string().optional(),
  atos: z.array(ActSchema),
});

export type Edition = z.infer<typeof EditionSchema>;

export const MemorySchema = z.object({
  territory_id: z.string(),
  false_positive_patterns: z.array(
    z.union([
      z.string(),
      z.object({
        pattern: z.string().optional(),
        regex: z.string().optional(),
        reason: z.string().optional(),
        kind: z.string().optional(),
      }),
    ]),
  ),
  layout_hints: z.array(z.string()),
  corrected_types: z.array(
    z.object({
      when_pattern: z.string(),
      tipo: z.string(),
    }),
  ),
});

export type Memory = z.infer<typeof MemorySchema>;

export const PipelineOutputSchema = EditionSchema.extend({
  case_id: z.string(),
  territory_id: z.string(),
  date: z.string(),
  modo: z.string(),
});

export type PipelineOutput = z.infer<typeof PipelineOutputSchema>;
