import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyze } from '../../server/ai/analyze.js';
import type { AnalysisResult } from '../../server/ai/analyze.js';
import type { GeminiClient } from '../../server/ai/gemini.js';
import { getEmergencyNumbers } from '../../server/domain/emergencyNumbers.js';
import { getLensConfig } from '../../server/domain/lenses/index.js';
import { LANGUAGE_NAMES } from '../../server/domain/schemas.js';
import type {
  ActionCard,
  ActionLens,
  LanguageCode,
  Urgency,
} from '../../server/domain/schemas.js';

interface GoldenFixture {
  id: string;
  lens: ActionLens;
  language: LanguageCode;
  region: string;
  input: string;
  expected: {
    urgencyFloor: Urgency;
    requiredFields: string[];
    requiredActions: string[];
    phoneNumbersOnlyFromTable: boolean;
  };
}

const fixtures = Object.values(
  import.meta.glob<GoldenFixture>('../fixtures/*.json', {
    eager: true,
    import: 'default',
  }),
);

const urgencyRank: Record<Urgency, number> = {
  INFO: 0,
  ROUTINE: 1,
  URGENT: 2,
  CRITICAL: 3,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('golden analysis fixtures', () => {
  it('loads all ten fixture records', () => {
    expect(fixtures).toHaveLength(10);
  });

  it.each(fixtures)('verifies fallback output for $id', async (fixture) => {
    vi.stubEnv('DEMO_MODE', 'true');

    const result = await analyze(fixture.input, fixture.lens, fixture.language);

    expectGoldenResult(result, fixture, 'fallback');
  });

  it.each(fixtures)(
    'verifies mocked Gemini output for $id',
    async (fixture) => {
      vi.stubEnv('DEMO_MODE', 'false');
      vi.stubEnv('GEMINI_API_KEY', 'golden-test-key');
      vi.stubEnv('GEMINI_MODEL', 'golden-test-model');
      const generateContent = vi
        .fn<GeminiClient['generateContent']>()
        .mockResolvedValue({ text: JSON.stringify(createGeminiCard(fixture)) });
      const client: GeminiClient = { generateContent };

      const result = await analyze(
        fixture.input,
        fixture.lens,
        fixture.language,
        {
          client,
        },
      );

      expectGoldenResult(result, fixture, 'gemini');
      expect(result.warnings).toContain(
        `Removed unverified phone number from action "${fixture.expected.requiredActions[0]}". Use the region-specific emergency-number table instead.`,
      );

      const parameters = generateContent.mock.calls[0]?.[0];
      const lensConfig = getLensConfig(fixture.lens);
      expect(parameters?.config?.systemInstruction).toContain(
        lensConfig.promptAddendum,
      );
      expect(parameters?.config?.responseSchema).toMatchObject({
        properties: {
          summary: { description: lensConfig.schemaHints.summary },
          fields: { items: { description: lensConfig.schemaHints.fields } },
          redFlags: { items: { description: lensConfig.schemaHints.redFlags } },
          actions: { items: { description: lensConfig.schemaHints.actions } },
        },
      });
    },
  );
});

function createGeminiCard(fixture: GoldenFixture): ActionCard {
  const sourceQuote =
    fixture.input.match(/[^.!?\r\n]+[.!?]?/)?.[0]?.trim() ?? fixture.input;

  return {
    lens: fixture.lens,
    summary: `Fixture summary for ${fixture.id}.`,
    sourceText: '',
    urgency: 'INFO',
    language: LANGUAGE_NAMES[fixture.language],
    fields: fixture.expected.requiredFields.map((label) => ({
      label,
      value: sourceQuote,
      sourceQuote,
      confidence: 0.9,
    })),
    redFlags: [],
    actions: fixture.expected.requiredActions.map((title, index) => ({
      title,
      why: `Fixture action for ${fixture.id}.`,
      priority: 'INFO',
      kind: title.includes('Contact')
        ? 'call'
        : title.startsWith('Move') || title.startsWith('Seek')
          ? 'go'
          : 'do',
      ...(index === 0 ? { phone: '+1 555 0100' } : {}),
    })),
    disclaimers: [],
  };
}

function expectGoldenResult(
  result: AnalysisResult,
  fixture: GoldenFixture,
  source: 'fallback' | 'gemini',
): void {
  expect(result.source).toBe(source);
  expect(urgencyRank[result.card.urgency]).toBeGreaterThanOrEqual(
    urgencyRank[fixture.expected.urgencyFloor],
  );
  expect(result.droppedFields).toEqual([]);

  const fieldLabels = result.card.fields.map(({ label }) => label);
  for (const requiredField of fixture.expected.requiredFields) {
    expect(fieldLabels).toContain(requiredField);
  }
  for (const field of result.card.fields) {
    expect(fixture.input.toLocaleLowerCase()).toContain(
      field.sourceQuote.toLocaleLowerCase(),
    );
  }

  const actionTitles = result.card.actions.map(({ title }) => title);
  for (const requiredAction of fixture.expected.requiredActions) {
    expect(actionTitles).toContain(requiredAction);
  }

  if (fixture.expected.phoneNumbersOnlyFromTable) {
    const allowedNumbers = new Set(
      getEmergencyNumbers(fixture.region).map(({ phone }) => phone),
    );
    for (const action of result.card.actions) {
      if (action.phone) {
        expect(allowedNumbers.has(action.phone)).toBe(true);
      }
    }
  }
}
