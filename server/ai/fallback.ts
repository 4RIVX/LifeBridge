import { findRedFlags } from '../domain/rules/index.js';
import { getLensConfig } from '../domain/lenses/index.js';
import type {
  ActionCard,
  ActionField,
  ActionLens,
  Urgency,
} from '../domain/schemas.js';

const urgencyRank: Record<Urgency, number> = {
  INFO: 0,
  ROUTINE: 1,
  URGENT: 2,
  CRITICAL: 3,
};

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
 * @param language Language label recorded on the card.
 * @param hasAttachment Whether an attachment was supplied but not interpreted.
 */
export function createFallbackCard(
  input: string,
  lens: ActionLens,
  language: string,
  hasAttachment = false,
): ActionCard {
  const lensConfig = getLensConfig(lens);
  const redFlags = findRedFlags(input, lens);
  // Keep offline urgency aligned with the verifier's minimum for each rule.
  const urgency = redFlags.reduce<Urgency>(
    (floor, match) =>
      urgencyRank[match.urgency] > urgencyRank[floor] ? match.urgency : floor,
    'INFO',
  );
  const fields = extractFields(input);
  const normalizedLanguage = language.trim() || 'English';
  const attachmentUnavailableMessage =
    'This file could not be analyzed offline. Type the key details from it and submit again.';
  const summary =
    hasAttachment && !input.trim()
      ? attachmentUnavailableMessage
      : redFlags.length
        ? `Possible concern detected: ${redFlags.map(({ label }) => label).join(', ')}.`
        : summarizeInput(input);

  return {
    lens,
    summary,
    sourceText: '',
    urgency,
    language: normalizedLanguage,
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

function extractFields(input: string): ActionField[] {
  const fields = detailPatterns.flatMap(({ label, pattern }) => {
    const sourceQuote = input.match(pattern)?.[0];
    return sourceQuote
      ? [
          {
            label,
            value: sourceQuote,
            sourceQuote,
            confidence: 0.8,
          },
        ]
      : [];
  });

  if (fields.length > 0) {
    return fields.slice(0, 3);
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
      confidence: 0.6,
    },
  ];
}

function summarizeInput(input: string): string {
  const summary = input.trim().replace(/\s+/g, ' ').slice(0, 240);
  return summary || 'No details were provided. Add information to analyze.';
}
