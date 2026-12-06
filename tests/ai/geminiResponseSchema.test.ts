import { Type } from '@google/genai';
import type { Schema } from '@google/genai';
import { describe, expect, it } from 'vitest';
import { getLensConfig } from '../../server/domain/lenses/index.js';
import { createActionCardResponseSchema } from '../../server/ai/gemini/responseSchema.js';

describe('Gemini action-card response schema', () => {
  it('fills missing property containers from a minimal base schema', () => {
    const hints = getLensConfig('medical').schemaHints;
    const schema = createActionCardResponseSchema(hints, {
      type: Type.OBJECT,
    } as Schema);

    expect(schema).toMatchObject({
      type: Type.OBJECT,
      properties: {
        summary: { description: hints.summary },
        fields: { items: { description: hints.fields } },
        redFlags: { items: { description: hints.redFlags } },
        actions: { items: { description: hints.actions } },
      },
    });
  });
});
