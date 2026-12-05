import { z } from 'zod';

export const ActionLensSchema = z.enum(['medical', 'emergency', 'crisis']);

export const UrgencySchema = z.enum(['CRITICAL', 'URGENT', 'ROUTINE', 'INFO']);

export const ActionKindSchema = z.enum([
  'call',
  'go',
  'bring',
  'do',
  'monitor',
]);

const requiredText = z.string().trim().min(1);

export const ActionFieldSchema = z
  .object({
    label: requiredText,
    value: requiredText,
    sourceQuote: requiredText,
    confidence: z.number().min(0).max(1),
  })
  .strict();

export const ActionSchema = z
  .object({
    title: requiredText,
    why: requiredText,
    priority: UrgencySchema,
    kind: ActionKindSchema,
    phone: requiredText.optional(),
  })
  .strict();

export const ActionCardSchema = z
  .object({
    lens: ActionLensSchema,
    summary: requiredText,
    sourceText: z.string(),
    urgency: UrgencySchema,
    language: requiredText,
    fields: z.array(ActionFieldSchema),
    redFlags: z.array(requiredText),
    actions: z.array(ActionSchema),
    disclaimers: z.array(requiredText),
  })
  .strict();

export type ActionLens = z.infer<typeof ActionLensSchema>;
export type Urgency = z.infer<typeof UrgencySchema>;
export type ActionKind = z.infer<typeof ActionKindSchema>;
export type ActionField = z.infer<typeof ActionFieldSchema>;
export type Action = z.infer<typeof ActionSchema>;
export type ActionCard = z.infer<typeof ActionCardSchema>;
