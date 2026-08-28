import { z } from "zod";

export const ActSchema = z.object({
  id: z.string().optional(),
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
