import { getServerConfig, URGENCY_RANK } from '../config.js';
import type { ServerConfig } from '../config.js';
import { findRedFlags } from '../domain/rules/index.js';
import { getLensConfig } from '../domain/lenses/index.js';
import type {
  ActionCard,
  ActionField,
  ActionLens,
  LanguageCode,
  Urgency,
} from '../domain/schemas.js';
import { getLanguageName } from '../domain/schemas.js';

const detailPatterns: { label: string; pattern: RegExp }[] = [
  {
    label: 'Breathing concern',
    pattern:
      /\b(?:difficulty breathing|trouble breathing|shortness of breath|cannot breathe|can't breathe)\b/i,
  },
  {
    label: 'Reported pain',
    pattern: /\b(?:chest pain|stomach pain|headache|pain|hurts)\b/i,
  },
  {
    label: 'Reported symptom',
    pattern: /\b(?:fever|cough|bleeding|rash|swelling|dizzy|vomiting)\b/i,
  },
  {
    label: 'Situation detail',
    pattern:
      /\b(?:fire|accident|car crash|collision|weapon|knife|trapped|not breathing|flood|cyclone|evacuation|gas leak)\b/i,
  },
];

/** Builds a deterministic card when Gemini is unavailable or disabled.
 * @param input Typed user details used for rule matching and grounded fields.
 * @param lens Perspective used to select rules and default actions.
 * @param language Supported language code recorded on the card.
 * @param hasAttachment Whether an attachment was supplied but not interpreted.
 * @param config Validated policy values for deterministic extraction.
 */
export function createFallbackCard({
  input,
  lens,
  language,
  hasAttachment = false,
  config = getServerConfig(),
}: {
  input: string;
  lens: ActionLens;
  language: LanguageCode;
  hasAttachment?: boolean;
  config?: ServerConfig;
}): ActionCard {
  const lensConfig = getLensConfig(lens);
  const redFlags = findRedFlags(input, lens);
  // Keep offline urgency aligned with the verifier's minimum for each rule.
  const urgency = redFlags.reduce<Urgency>(
    (floor, match) =>
      URGENCY_RANK[match.urgency] > URGENCY_RANK[floor] ? match.urgency : floor,
    'INFO',
  );
  const fields = extractFields(input, config);
  const languageName = getLanguageName(language);
  const attachmentUnavailableMessage =
    'This file could not be analyzed offline. Type the key details from it and submit again.';
  const summary =
    hasAttachment && !input.trim()
      ? attachmentUnavailableMessage
      : redFlags.length
        ? `Possible concern detected: ${redFlags.map(({ label }) => label).join(', ')}.`
        : summarizeInput(input, config.fallbackSummaryMaxCharacters);

  return {
    lens,
    summary,
    sourceText: '',
    urgency,
    language: languageName,
    fields,
    redFlags: redFlags.map(({ label }) => label),
    actions: (redFlags.length
      ? lensConfig.defaultActions.redFlag
      : lensConfig.defaultActions.routine
    ).map((action) => ({
      ...action,
      priority: redFlags.length ? urgency : 'ROUTINE',
    })),
    disclaimers: [
      'This action card is informational and is not a diagnosis or substitute for professional advice.',
      'If anyone is in immediate danger, contact local emergency services.',
      ...(hasAttachment && input.trim()
        ? [
            'The attachment was not analyzed by the offline fallback; only your typed details were used.',
          ]
        : []),
    ],
  };
}

function extractFields(input: string, config: ServerConfig): ActionField[] {
  const fields = detailPatterns.flatMap(({ label, pattern }) => {
    const sourceQuote = input.match(pattern)?.[0];
    return sourceQuote
      ? [
          {
            label,
            value: sourceQuote,
            sourceQuote,
            confidence: config.fallbackPatternConfidence,
          },
        ]
      : [];
  });

  if (fields.length > 0) {
    return fields.slice(0, config.fallbackMaxFields);
  }

  const sourceQuote = input.match(/[^.!?\r\n]+[.!?]?/)?.[0]?.trim();
  if (!sourceQuote) {
    return [];
  }

  return [
    {
      label: 'User-provided detail',
      value: sourceQuote,
      sourceQuote,
      confidence: config.fallbackGenericConfidence,
    },
  ];
}

function summarizeInput(input: string, maximumCharacters: number): string {
  const summary = input.trim().replace(/\s+/g, ' ').slice(0, maximumCharacters);
  return summary || 'No details were provided. Add information to analyze.';
}
