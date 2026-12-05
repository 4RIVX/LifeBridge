import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { ActionCardSchema } from '../../server/domain/schemas.js';
import type { ActionCard, ActionField } from '../../server/domain/schemas.js';
import { verify } from '../../server/domain/verifier.js';

const groundedField: ActionField = {
  label: 'Symptom',
  value: 'Headache',
  sourceQuote: 'I have a headache',
  confidence: 0.8,
};

const baseCard: ActionCard = {
  lens: 'medical',
  summary: 'A clear summary',
  sourceText: '',
  urgency: 'ROUTINE',
  language: 'English',
  fields: [groundedField],
  redFlags: [],
  actions: [
    {
      title: 'Call a clinician',
      why: 'Discuss persistent symptoms',
      priority: 'ROUTINE',
      kind: 'call',
    },
  ],
  disclaimers: ['Review the details before acting.'],
};

function makeCard(overrides: Partial<ActionCard> = {}): ActionCard {
  return { ...baseCard, ...overrides };
}

describe('verify', () => {
  it('keeps normalized source quotes and returns unsupported fields as dropped', () => {
    const supported = {
      ...groundedField,
      sourceQuote: 'CHEST-pain started yesterday',
    };
    const unsupported = {
      ...groundedField,
      label: 'Duration',
      sourceQuote: 'This quote is absent',
    };
    const result = verify(
      'The patient reported chest pain started yesterday.',
      makeCard({ fields: [supported, unsupported] }),
    );

    expect(result.card.fields).toEqual([supported]);
    expect(result.droppedFields).toEqual([unsupported]);
    expect(result.warnings).toContain(
      'Dropped field "Duration" because its source quote was not found in the provided text, attachment source text, or grounded evidence.',
    );
  });

  it('grounds quotes and applies urgency rules to attachment source text', () => {
    const sourceQuote = 'chest pain started this morning';
    const field = { ...groundedField, sourceQuote };
    const result = verify(
      'I attached a note for review.',
      makeCard({
        sourceText: `The note says ${sourceQuote}.`,
        fields: [field],
        urgency: 'INFO',
      }),
    );

    expect(result.card.fields).toEqual([field]);
    expect(result.droppedFields).toEqual([]);
    expect(result.card.urgency).toBe('URGENT');
    expect(result.card.redFlags).toContain('Chest pain');
  });

  it('accepts grounded quotes and never lets them lower the crisis urgency floor', () => {
    const field = {
      ...groundedField,
      sourceQuote: 'residents must monitor the cyclone update',
    };
    const result = verify(
      'The cyclone is expected to reach our area.',
      makeCard({ lens: 'crisis', urgency: 'INFO', fields: [field] }),
      undefined,
      'The regional authority says residents must monitor the cyclone update.',
    );

    expect(result.card.fields).toEqual([field]);
    expect(result.droppedFields).toEqual([]);
    expect(result.card.urgency).toBe('CRITICAL');
  });

  it('does not form quotes across typed text and attachment source boundaries', () => {
    const field = { ...groundedField, sourceQuote: 'red flag' };
    const result = verify(
      'The phrase red is on the form.',
      makeCard({
        sourceText: 'A flag was drawn in the margin.',
        fields: [field],
      }),
    );

    expect(result.card.fields).toEqual([]);
    expect(result.droppedFields).toEqual([field]);
  });

  it('does not duplicate a red flag detected in both evidence sources', () => {
    const result = verify(
      'I have chest pain.',
      makeCard({ sourceText: 'The note also says chest pain.' }),
    );

    expect(result.card.redFlags).toEqual(['Chest pain']);
  });

  it('does not accept a quote that only appears inside a larger word', () => {
    const field = { ...groundedField, sourceQuote: 'pain' };
    const result = verify(
      'The patient described painless symptoms.',
      makeCard({ fields: [field] }),
    );

    expect(result.card.fields).toEqual([]);
    expect(result.droppedFields).toEqual([field]);
  });

  it('drops quotes that normalize to empty text', () => {
    const field = { ...groundedField, sourceQuote: '---' };
    const result = verify('---', makeCard({ fields: [field] }));

    expect(result.droppedFields).toEqual([field]);
  });

  it('warns for confidence below 0.5 but retains grounded fields', () => {
    const lowConfidence = {
      ...groundedField,
      label: 'Low confidence',
      sourceQuote: 'I have a headache',
      confidence: 0.49,
    };
    const thresholdConfidence = {
      ...groundedField,
      label: 'Threshold confidence',
      sourceQuote: 'I have a headache',
      confidence: 0.5,
    };
    const result = verify(
      'I have a headache.',
      makeCard({ fields: [lowConfidence, thresholdConfidence] }),
    );

    expect(result.card.fields).toEqual([lowConfidence, thresholdConfidence]);
    expect(result.warnings).toContain(
      'Low confidence (0.49) for field "Low confidence".',
    );
    expect(
      result.warnings.some((warning) =>
        warning.includes('Threshold confidence'),
      ),
    ).toBe(false);
  });

  it('raises urgency to the rule-based floor and adds the detected red flag', () => {
    const result = verify('I have chest pain.', makeCard({ urgency: 'INFO' }));

    expect(result.card.urgency).toBe('URGENT');
    expect(result.card.redFlags).toContain('Chest pain');
    expect(result.warnings).toContain(
      'Urgency raised from INFO to URGENT based on detected red flags.',
    );
    expect(result.warnings).toContain(
      'Detected possible red flag: Chest pain.',
    );
  });

  it('flags low confidence even when the source quote is dropped', () => {
    const unsupportedField = {
      ...groundedField,
      label: 'Unsupported low-confidence field',
      sourceQuote: 'This is not in the input',
      confidence: 0.2,
    };
    const result = verify(
      'I have a headache.',
      makeCard({ fields: [unsupportedField] }),
    );

    expect(result.card.fields).toEqual([]);
    expect(result.droppedFields).toEqual([unsupportedField]);
    expect(result.warnings).toContain(
      'Low confidence (0.2) for field "Unsupported low-confidence field".',
    );
    expect(result.warnings).toContain(
      'Dropped field "Unsupported low-confidence field" because its source quote was not found in the provided text, attachment source text, or grounded evidence.',
    );
  });

  it('uses the highest rule floor when multiple crisis flags are present', () => {
    const result = verify(
      'There is a flood and a gas leak.',
      makeCard({ lens: 'crisis', urgency: 'ROUTINE' }),
    );

    expect(result.card.urgency).toBe('CRITICAL');
    expect(result.card.redFlags).toEqual(['Flooding', 'Gas leak']);
  });

  it('never lowers model urgency when it already exceeds the rule floor', () => {
    const result = verify(
      'I have chest pain.',
      makeCard({ urgency: 'CRITICAL' }),
    );

    expect(result.card.urgency).toBe('CRITICAL');
    expect(result.warnings).not.toContain(
      'Urgency raised from CRITICAL to URGENT based on detected red flags.',
    );
  });

  it('removes every model-provided phone, including a number present in the static table', () => {
    const rawCard = {
      ...baseCard,
      actions: [
        { ...baseCard.actions[0], phone: '112' },
        {
          ...baseCard.actions[0],
          title: 'Call another number',
          phone: '+1 555 0100',
        },
        { ...baseCard.actions[0], title: 'Call numeric number', phone: 911 },
      ],
    };
    const result = verify('I have a headache.', rawCard);

    expect(result.card.actions).toEqual([
      baseCard.actions[0],
      { ...baseCard.actions[0], title: 'Call another number' },
      { ...baseCard.actions[0], title: 'Call numeric number' },
    ]);
    expect(
      result.warnings.filter((warning) =>
        warning.includes('Removed unverified phone'),
      ),
    ).toHaveLength(3);
    expect(result.card.actions.every((action) => !('phone' in action))).toBe(
      true,
    );
  });

  it('adds required disclaimers without duplicating them', () => {
    const knownDisclaimer =
      'If anyone is in immediate danger, contact local emergency services.';
    const result = verify(
      'I have a headache.',
      makeCard({
        disclaimers: ['Review the details before acting.', knownDisclaimer],
      }),
    );

    expect(result.card.disclaimers).toEqual([
      'Review the details before acting.',
      knownDisclaimer,
      'This action card is informational and is not a diagnosis or substitute for professional advice.',
    ]);
  });

  it('does not mutate the model card while removing phone numbers and unsupported fields', () => {
    const unsupportedField = {
      ...groundedField,
      sourceQuote: 'not in source',
    };
    const actionWithPhone = { ...baseCard.actions[0], phone: '911' };
    const rawCard = {
      ...baseCard,
      fields: [groundedField, unsupportedField],
      actions: [actionWithPhone],
    };

    verify('I have a headache.', rawCard);

    expect(rawCard.fields).toEqual([groundedField, unsupportedField]);
    expect(rawCard.actions).toEqual([actionWithPhone]);
    expect(actionWithPhone.phone).toBe('911');
  });

  it('sanitizes phone values before rejecting malformed action titles', () => {
    const malformedCard = {
      ...baseCard,
      actions: [{ ...baseCard.actions[0], title: 42, phone: 911 }],
    };

    let error: unknown;
    try {
      verify('I have a headache.', malformedCard);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(ZodError);
    if (error instanceof ZodError) {
      expect(error.issues.map((issue) => issue.path)).toContainEqual([
        'actions',
        0,
        'title',
      ]);
      expect(error.issues.map((issue) => issue.path)).not.toContainEqual([
        'actions',
        0,
        'phone',
      ]);
    }
  });

  it('returns a schema-valid card and rejects malformed model output', () => {
    const result = verify('I have a headache.', makeCard());

    expect(ActionCardSchema.safeParse(result.card).success).toBe(true);
    expect(() => verify('anything', { lens: 'unknown' })).toThrow();
  });
});
