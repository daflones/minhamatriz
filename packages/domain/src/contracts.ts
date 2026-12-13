/**
 * Contratos compartilhados (frontend ↔ Edge Functions) validados com Zod.
 * IMPLEMENTACAO-E-INTEGRACOES §3. Números calculados nunca são aceitos do cliente.
 */
import { z } from 'zod';

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'INVALID_DATE')
  .refine((v) => {
    const [y, m, d] = v.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, 'INVALID_DATE');

export const arcanaIdSchema = z.number().int().min(1).max(22);

export const houseCodeSchema = z.enum([
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I',
  'AP', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U',
  'V', 'W', 'X', 'Y', 'Z', 'SEX', 'C1', 'C2', 'AMOR', 'DINHEIRO',
]);

/* ------------------------------ Operações ------------------------------ */

export const matrixCalculateInput = z.object({
  birthDate: birthDateSchema,
  save: z.boolean().default(false),
  birthProfileLabel: z.string().trim().min(1).max(120).optional(),
  methodologyVersion: z.string().default('mm-1.1'),
});
export type MatrixCalculateInput = z.infer<typeof matrixCalculateInput>;

export const compatibilityCalculateInput = z.object({
  ownMatrixId: z.string().uuid().optional(),
  birthDate: birthDateSchema.optional(),
  otherBirthDate: birthDateSchema,
  otherLabel: z.string().trim().min(1).max(120),
  relationType: z.enum([
    'romantic', 'friendship', 'parent_child', 'family', 'professional', 'partnership', 'other',
  ]),
  save: z.boolean().default(false),
});
export type CompatibilityCalculateInput = z.infer<typeof compatibilityCalculateInput>;

export const readingGetInput = z.object({
  matrixId: z.string().uuid(),
  houseCode: houseCodeSchema,
  locale: z.string().default('pt-BR'),
});
export type ReadingGetInput = z.infer<typeof readingGetInput>;

export const reportKindSchema = z.enum(['essence', 'journey', 'joint_essence', 'joint_journey']);
export type ReportKind = z.infer<typeof reportKindSchema>;

export const reportRequestInput = z.object({
  matrixId: z.string().uuid().optional(),
  compatibilityMatrixId: z.string().uuid().optional(),
  kind: reportKindSchema,
  permittedContextScopes: z.array(z.string()).default([]),
  idempotencyKey: z.string().min(8).max(128),
});
export type ReportRequestInput = z.infer<typeof reportRequestInput>;

export const oracleChatInput = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(4000),
  contextScopes: z.array(z.string()).default([]),
});
export type OracleChatInput = z.infer<typeof oracleChatInput>;

export const meditationRequestInput = z.object({
  intention: z.string().trim().min(1).max(2000),
  durationMinutes: z.number().int().min(3).max(60),
  voice: z.string().trim().max(60).optional(),
  ambience: z.string().trim().max(60).optional(),
  authorizedContext: z.array(z.string()).default([]),
  idempotencyKey: z.string().min(8).max(128),
});
export type MeditationRequestInput = z.infer<typeof meditationRequestInput>;

export const checkoutCreateInput = z.object({
  productId: z.string().uuid(),
  coupon: z.string().trim().max(64).optional(),
  idempotencyKey: z.string().min(8).max(128),
});
export type CheckoutCreateInput = z.infer<typeof checkoutCreateInput>;

/* --------------------------- Erros padronizados -------------------------- */

export const API_ERROR_CODES = [
  'UNAUTHENTICATED', 'FORBIDDEN', 'ENTITLEMENT_REQUIRED', 'CONTENT_NOT_READY',
  'CONSENT_REQUIRED', 'QUOTA_EXCEEDED', 'PROVIDER_DISABLED', 'INVALID_DATE',
  'METHODOLOGY_UNAVAILABLE', 'JOB_FAILED', 'NOT_FOUND', 'VALIDATION_ERROR',
  'RATE_LIMITED', 'INTERNAL_ERROR',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(API_ERROR_CODES),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/* ---------------------- Contrato de interpretação ----------------------- */
/* §5.2 mestre + §7.2 adendo: ficha posicional (house_code × arcana_id). */

export const editorialStatusSchema = z.enum([
  'draft', 'review', 'approved', 'published', 'archived',
]);
export type EditorialStatus = z.infer<typeof editorialStatusSchema>;

export const interpretationSectionSchema = z.object({
  heading: z.string().min(1),
  text: z.string().min(1),
});

export const houseInterpretationSchema = z.object({
  house_code: houseCodeSchema,
  arcana_id: arcanaIdSchema,
  locale: z.string().default('pt-BR'),
  revision: z.number().int().min(1),
  editorial_status: editorialStatusSchema,
  methodology_reference: z.string(),
  content_origin: z.string(),
  source_references: z.array(z.unknown()).default([]),
  title: z.string().min(1),
  summary: z.string().default(''),
  word_count: z.number().int().min(0).default(0),
  sections: z.array(interpretationSectionSchema).min(1),
  body_markdown: z.string().min(1),
});
export type HouseInterpretation = z.infer<typeof houseInterpretationSchema>;

/* ------------------------ Contrato de relatório IA ---------------------- */

export const evidenceRefSchema = z.object({
  houseCode: houseCodeSchema,
  arcanaId: arcanaIdSchema,
  revisionId: z.string().uuid().optional(),
  matrixRef: z.string(),
});
export type EvidenceRef = z.infer<typeof evidenceRefSchema>;

export const reportChapterSchema = z.object({
  kind: z.string(),
  title: z.string().min(1),
  summary: z.string().default(''),
  sections: z.array(z.object({ heading: z.string(), text: z.string() })).min(1),
  positionRefs: z.array(evidenceRefSchema).default([]),
  sourceRefs: z.array(z.string()).default([]),
  reflectionQuestions: z.array(z.string()).default([]),
  suggestedPracticeIds: z.array(z.string()).default([]),
});
export type ReportChapter = z.infer<typeof reportChapterSchema>;

export const reportOutputSchema = z.object({
  reportTitle: z.string().min(1),
  chapters: z.array(reportChapterSchema).min(1),
});
export type ReportOutput = z.infer<typeof reportOutputSchema>;

/* ----------------------- Programa kármico (import) ---------------------- */

export const karmicProgramImportSchema = z.object({
  code: z.string().regex(/^\d{1,2}-\d{1,2}-\d{1,2}$/),
  title_pt: z.string().min(1),
  title_original: z.string().default(''),
  source_capture: z.string().default(''),
  source_summary: z.string().default(''),
  editorial: z.object({
    past_life_narrative: z.string().default(''),
    childhood: z.string().default(''),
    relationships_and_career: z.string().default(''),
    negative: z.string().default(''),
    positive: z.string().default(''),
    transmutation: z.string().default(''),
    ai_cross_references: z.string().default(''),
  }),
  status: z.string().default('draft_review'),
});
export type KarmicProgramImport = z.infer<typeof karmicProgramImportSchema>;
