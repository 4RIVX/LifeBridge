import { z } from 'zod';

/** Confidence range accepted by the action-card contract. */
export const CONFIDENCE_BOUNDS = Object.freeze({ min: 0, max: 1 });

/** Maps the supported language codes to names safe for prompts and cards. */
export const LANGUAGE_NAMES = {
  en: 'English',
  ta: 'Tamil',
  hi: 'Hindi',
} as const;

/** Validates the language code accepted from callers. */
export const LanguageCodeSchema = z.enum(['en', 'ta', 'hi']);

/** Validates display names returned in action cards. */
export const LanguageNameSchema = z.enum(LANGUAGE_NAMES);

/** Resolves a supported language code to its display name. */
export function getLanguageName(language: unknown): LanguageName {
  return LANGUAGE_NAMES[LanguageCodeSchema.parse(language)];
}

/** Validates the lens that scopes analysis and safety rules. */
export const ActionLensSchema = z.enum(['medical', 'emergency', 'crisis']);

/** Validates the ordered urgency labels used by cards and actions. */
export const UrgencySchema = z.enum(['CRITICAL', 'URGENT', 'ROUTINE', 'INFO']);

/** Restricts recommended steps to kinds the client knows how to present. */
export const ActionKindSchema = z.enum([
  'call',
  'go',
  'bring',
  'do',
  'monitor',
]);

const requiredText = z.string().trim().min(1);

/** Validates a detail and its confidence-bearing source evidence. */
export const ActionFieldSchema = z
  .object({
    label: requiredText,
    value: requiredText,
    sourceQuote: requiredText,
    confidence: z
      .number()
      .min(CONFIDENCE_BOUNDS.min)
      .max(CONFIDENCE_BOUNDS.max),
  })
  .strict();

/** Validates a next step; model-provided phone values are removed later. */
export const ActionSchema = z
  .object({
    title: requiredText,
    why: requiredText,
    priority: UrgencySchema,
    kind: ActionKindSchema,
    phone: requiredText.optional(),
  })
  .strict();

/** Validates the complete action card exchanged between analysis and UI. */
export const ActionCardSchema = z
  .object({
    lens: ActionLensSchema,
    summary: requiredText,
    sourceText: z.string(),
    urgency: UrgencySchema,
    language: LanguageNameSchema,
    fields: z.array(ActionFieldSchema),
    redFlags: z.array(requiredText),
    actions: z.array(ActionSchema),
    disclaimers: z.array(requiredText),
  })
  .strict();

/** The supported perspective used to select analysis rules. */
export type ActionLens = z.infer<typeof ActionLensSchema>;
/** A supported language selected by a caller. */
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;
/** A supported language display name stored on a card. */
export type LanguageName = z.infer<typeof LanguageNameSchema>;
/** The card urgency and action priority levels. */
export type Urgency = z.infer<typeof UrgencySchema>;
/** A supported next-step interaction. */
export type ActionKind = z.infer<typeof ActionKindSchema>;
/** A grounded detail shown on an action card. */
export type ActionField = z.infer<typeof ActionFieldSchema>;
/** A prioritized next step on an action card. */
export type Action = z.infer<typeof ActionSchema>;
/** The verified, client-facing result of an analysis. */
export type ActionCard = z.infer<typeof ActionCardSchema>;
