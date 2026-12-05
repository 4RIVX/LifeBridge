import { Type } from '@google/genai';
import type { Schema } from '@google/genai';
import { CONFIDENCE_BOUNDS } from '../../config.js';
import { LANGUAGE_NAMES } from '../../domain/schemas.js';
import { getLensConfig } from '../../domain/lenses/index.js';

const urgencySchema: Schema = {
  type: Type.STRING,
  format: 'enum',
  enum: ['CRITICAL', 'URGENT', 'ROUTINE', 'INFO'],
};

const actionCardResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    lens: {
      type: Type.STRING,
      format: 'enum',
      enum: ['medical', 'emergency', 'crisis'],
    },
    summary: { type: Type.STRING },
    sourceText: {
      type: Type.STRING,
      description:
        'Verbatim transcript or visible text read from the attachment, or an empty string when no attachment text is available.',
    },
    urgency: urgencySchema,
    language: {
      type: Type.STRING,
      format: 'enum',
      enum: Object.values(LANGUAGE_NAMES),
    },
    fields: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          sourceQuote: {
            type: Type.STRING,
            description:
              'A verbatim contiguous quote from user text, attachment sourceText, or crisis groundedEvidence.',
          },
          confidence: {
            type: Type.NUMBER,
            minimum: CONFIDENCE_BOUNDS.min,
            maximum: CONFIDENCE_BOUNDS.max,
          },
        },
        required: ['label', 'value', 'sourceQuote', 'confidence'],
      },
    },
    redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
    actions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          why: { type: Type.STRING },
          priority: urgencySchema,
          kind: {
            type: Type.STRING,
            format: 'enum',
            enum: ['call', 'go', 'bring', 'do', 'monitor'],
          },
          phone: { type: Type.STRING },
        },
        required: ['title', 'why', 'priority', 'kind'],
      },
    },
    disclaimers: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'lens',
    'summary',
    'sourceText',
    'urgency',
    'language',
    'fields',
    'redFlags',
    'actions',
    'disclaimers',
  ],
};

/** Enriches the common action-card contract with lens-specific descriptions. */
export function createActionCardResponseSchema(
  hints: ReturnType<typeof getLensConfig>['schemaHints'],
): Schema {
  const properties = actionCardResponseSchema.properties ?? {};
  const fields = properties.fields ?? {};
  const redFlags = properties.redFlags ?? {};
  const actions = properties.actions ?? {};
  return {
    ...actionCardResponseSchema,
    properties: {
      ...properties,
      summary: { ...properties.summary, description: hints.summary },
      fields: {
        ...fields,
        items: { ...fields.items, description: hints.fields },
      },
      redFlags: {
        ...redFlags,
        items: { ...redFlags.items, description: hints.redFlags },
      },
      actions: {
        ...actions,
        items: { ...actions.items, description: hints.actions },
      },
    },
  };
}

/** Wraps the crisis card schema with evidence returned by Google Search. */
export function createGroundedCardResponseSchema(): Schema {
  return {
    type: Type.OBJECT,
    properties: {
      card: createActionCardResponseSchema(getLensConfig('crisis').schemaHints),
      groundedEvidence: {
        type: Type.STRING,
        description:
          'Short verbatim excerpts from Google Search sources that support crisis-related fields and urgency.',
      },
    },
    required: ['card', 'groundedEvidence'],
  };
}
