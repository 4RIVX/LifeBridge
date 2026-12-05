import { normalizeText } from './normalization.js';
import { findRedFlags } from './rules/index.js';
import { ActionCardSchema } from './schemas.js';
import type { ActionCard, ActionField, Urgency } from './schemas.js';
import { DEFAULT_LOW_CONFIDENCE_THRESHOLD, URGENCY_RANK } from '../config.js';

const requiredDisclaimers = [
  'This action card is informational and is not a diagnosis or substitute for professional advice.',
  'If anyone is in immediate danger, contact local emergency services.',
];

/** Card plus audit details produced while checking untrusted analysis output. */
export interface VerificationResult {
  card: ActionCard;
  droppedFields: ActionField[];
  warnings: string[];
}

/** Validates a card, grounds its fields, and enforces rule-based safety floors.
 * @param input User-provided text used as first-party evidence.
 * @param rawCard Untrusted model or fallback output to validate.
 * @param lowConfidenceThreshold Configured warning boundary for field scores.
 * @param groundedEvidence Optional text supported by attached Search citations.
 */
export function verify(
  input: string,
  rawCard: unknown,
  lowConfidenceThreshold = DEFAULT_LOW_CONFIDENCE_THRESHOLD,
  groundedEvidence = '',
): VerificationResult {
  const droppedFields: ActionField[] = [];
  const warnings: string[] = [];
  const parsedCard = ActionCardSchema.parse(
    stripModelPhones(rawCard, warnings),
  );
  // Keep each evidence source separate and use token boundaries for quotes.
  const evidenceSources = [input, parsedCard.sourceText, groundedEvidence];
  const normalizedEvidence = evidenceSources.map(
    (source) => ` ${normalizeText(source)} `,
  );
  const fields = parsedCard.fields.filter((field) => {
    // Low confidence warns; failed grounding, not the score alone, drops a field.
    if (field.confidence < lowConfidenceThreshold) {
      warnings.push(
        `Low confidence (${field.confidence}) for field "${field.label}".`,
      );
    }

    if (
      !normalizedEvidence.some((normalizedText) =>
        isQuoteFound(normalizedText, field.sourceQuote),
      )
    ) {
      droppedFields.push(field);
      warnings.push(
        `Dropped field "${field.label}" because its source quote was not found in the provided text, attachment source text, or grounded evidence.`,
      );
      return false;
    }

    return true;
  });

  const redFlagMatches = findRedFlags(input, parsedCard.lens);
  for (const source of [parsedCard.sourceText, groundedEvidence]) {
    for (const match of findRedFlags(source, parsedCard.lens)) {
      if (!redFlagMatches.some(({ id }) => id === match.id)) {
        redFlagMatches.push(match);
      }
    }
  }
  // Combine every evidence source while keeping the urgency floor monotonic.
  const urgencyFloor = redFlagMatches.reduce<Urgency>(
    (floor, match) =>
      URGENCY_RANK[match.urgency] > URGENCY_RANK[floor] ? match.urgency : floor,
    'INFO',
  );
  const urgency =
    URGENCY_RANK[parsedCard.urgency] < URGENCY_RANK[urgencyFloor]
      ? urgencyFloor
      : parsedCard.urgency;

  if (urgency !== parsedCard.urgency) {
    warnings.push(
      `Urgency raised from ${parsedCard.urgency} to ${urgency} based on detected red flags.`,
    );
  }

  const detectedRedFlags = redFlagMatches.map((match) => match.label);
  for (const label of detectedRedFlags) {
    warnings.push(`Detected possible red flag: ${label}.`);
  }

  const card: ActionCard = {
    ...parsedCard,
    urgency,
    fields,
    redFlags: [...new Set([...parsedCard.redFlags, ...detectedRedFlags])],
    actions: parsedCard.actions,
    disclaimers: [
      ...new Set([...parsedCard.disclaimers, ...requiredDisclaimers]),
    ],
  };

  return { card, droppedFields, warnings };
}

function stripModelPhones(rawCard: unknown, warnings: string[]): unknown {
  if (
    typeof rawCard !== 'object' ||
    rawCard === null ||
    Array.isArray(rawCard) ||
    !('actions' in rawCard) ||
    !Array.isArray(rawCard.actions)
  ) {
    return rawCard;
  }

  const actions: unknown[] = rawCard.actions;
  return {
    ...rawCard,
    actions: actions.map((action) => {
      if (
        typeof action !== 'object' ||
        action === null ||
        Array.isArray(action) ||
        !('phone' in action)
      ) {
        return action;
      }

      const title =
        'title' in action && typeof action.title === 'string'
          ? action.title
          : 'unknown';
      warnings.push(
        `Removed unverified phone number from action "${title}". Use the region-specific emergency-number table instead.`,
      );
      // Only trusted region tables may supply callable numbers to the client.
      const actionWithoutPhone: Record<string, unknown> = { ...action };
      delete actionWithoutPhone.phone;
      return actionWithoutPhone;
    }),
  };
}

function isQuoteFound(
  normalizedInput: string,
  normalizedQuote: string,
): boolean {
  const quote = normalizeText(normalizedQuote);

  return quote.length > 0 && normalizedInput.includes(` ${quote} `);
}
