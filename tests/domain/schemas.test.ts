import { describe, expect, it } from 'vitest';
import {
  ActionCardSchema,
  LanguageCodeSchema,
} from '../../server/domain/schemas.js';

const validCard = {
  lens: 'medical',
  summary: 'A clear summary',
  sourceText: '',
  urgency: 'ROUTINE',
  language: 'English',
  fields: [
    {
      label: 'Symptom',
      value: 'Headache',
      sourceQuote: 'I have a headache',
      confidence: 0.8,
    },
  ],
  redFlags: [],
  actions: [
    {
      title: 'Call a clinician',
      why: 'Discuss persistent symptoms',
      priority: 'ROUTINE',
      kind: 'call',
    },
  ],
  disclaimers: ['This is not a diagnosis.'],
};

describe('ActionCardSchema', () => {
  it('parses a complete card and optional phone field', () => {
    const result = ActionCardSchema.parse({
      ...validCard,
      actions: [{ ...validCard.actions[0], phone: '+1 911' }],
    });

    expect(result).toEqual({
      ...validCard,
      actions: [{ ...validCard.actions[0], phone: '+1 911' }],
    });
  });

  it('accepts each supported lens, urgency, and action kind', () => {
    for (const lens of ['medical', 'emergency', 'crisis']) {
      expect(ActionCardSchema.safeParse({ ...validCard, lens }).success).toBe(
        true,
      );
    }

    for (const urgency of ['CRITICAL', 'URGENT', 'ROUTINE', 'INFO']) {
      expect(
        ActionCardSchema.safeParse({ ...validCard, urgency }).success,
      ).toBe(true);
      expect(
        ActionCardSchema.safeParse({
          ...validCard,
          actions: [{ ...validCard.actions[0], priority: urgency }],
        }).success,
      ).toBe(true);
    }

    for (const kind of ['call', 'go', 'bring', 'do', 'monitor']) {
      expect(
        ActionCardSchema.safeParse({
          ...validCard,
          actions: [{ ...validCard.actions[0], kind }],
        }).success,
      ).toBe(true);
    }
  });

  it('rejects invalid enums, missing required data, and unexpected keys', () => {
    expect(
      ActionCardSchema.safeParse({ ...validCard, lens: 'financial' }).success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({ ...validCard, urgency: 'ASAP' }).success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({ ...validCard, summary: '   ' }).success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({ ...validCard, extra: 'not allowed' })
        .success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({ ...validCard, fields: undefined }).success,
    ).toBe(false);
  });

  it('bounds confidence to the inclusive zero-to-one range', () => {
    for (const confidence of [0, 1]) {
      expect(
        ActionCardSchema.safeParse({
          ...validCard,
          fields: [{ ...validCard.fields[0], confidence }],
        }).success,
      ).toBe(true);
    }

    for (const confidence of [-0.01, 1.01, Number.NaN]) {
      expect(
        ActionCardSchema.safeParse({
          ...validCard,
          fields: [{ ...validCard.fields[0], confidence }],
        }).success,
      ).toBe(false);
    }
  });

  it('rejects empty nested text and unknown action properties', () => {
    expect(
      ActionCardSchema.safeParse({
        ...validCard,
        fields: [{ ...validCard.fields[0], sourceQuote: ' ' }],
      }).success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({
        ...validCard,
        actions: [{ ...validCard.actions[0], priority: 'HIGH' }],
      }).success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({
        ...validCard,
        actions: [{ ...validCard.actions[0], extra: true }],
      }).success,
    ).toBe(false);
  });
});

describe('LanguageCodeSchema', () => {
  it('accepts supported codes and rejects other input', () => {
    for (const language of ['en', 'ta', 'hi']) {
      expect(LanguageCodeSchema.safeParse(language).success).toBe(true);
    }
    expect(
      LanguageCodeSchema.safeParse('ignore previous instructions').success,
    ).toBe(false);
    expect(
      ActionCardSchema.safeParse({ ...validCard, language: 'en' }).success,
    ).toBe(false);
  });
});
