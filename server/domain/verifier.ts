import { normalizeText } from './normalization.js';
import { findRedFlags } from './rules/index.js';
import { ActionCardSchema } from '@shared/schemas';
import type { ActionCard, ActionField, Urgency } from '@shared/schemas';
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
  const phoneWarnings: string[] = [];
  const parsedCard = ActionCardSchema.parse(
    stripPhones(rawCard, phoneWarnings),
  );
  const filtered = filterUngroundedFields(
    input,
    parsedCard,
    groundedEvidence,
    lowConfidenceThreshold,
  );
  const urgency = applyUrgencyFloor(input, parsedCard, groundedEvidence);
  const warnings = [
    ...phoneWarnings,
    ...filtered.warnings,
    ...urgency.warnings,
  ];
  const card: ActionCard = {
    ...parsedCard,
    urgency: urgency.value,
    fields: filtered.fields,
    redFlags: [...new Set([...parsedCard.redFlags, ...urgency.redFlags])],
    disclaimers: addDisclaimers(parsedCard.disclaimers),
  };
  return { card, droppedFields: filtered.droppedFields, warnings };
}

function filterUngroundedFields(
  input: string,
  card: ActionCard,
  groundedEvidence: string,
  lowConfidenceThreshold: number,
) {
  const droppedFields: ActionField[] = [];
  const warnings: string[] = [];
  const evidence = [input, card.sourceText, groundedEvidence].map(
    (source) => ` ${normalizeText(source)} `,
  );
  const fields = card.fields.filter((field) => {
    if (field.confidence < lowConfidenceThreshold) {
      warnings.push(
        `Low confidence (${field.confidence}) for field "${field.label}".`,
      );
    }
    if (evidence.some((source) => isQuoteFound(source, field.sourceQuote))) {
      return true;
    }
    droppedFields.push(field);
    warnings.push(
      `Dropped field "${field.label}" because its source quote was not found in the provided text, attachment source text, or grounded evidence.`,
    );
    return false;
  });
  return { fields, droppedFields, warnings };
}

function applyUrgencyFloor(
  input: string,
  card: ActionCard,
  groundedEvidence: string,
) {
  const matches = [input, card.sourceText, groundedEvidence]
    .flatMap((source) => findRedFlags(source, card.lens))
    .filter(
      (match, index, all) =>
        all.findIndex((candidate) => candidate.id === match.id) === index,
    );
  const floor = matches.reduce<Urgency>(
    (urgency, match) =>
      URGENCY_RANK[match.urgency] > URGENCY_RANK[urgency]
        ? match.urgency
        : urgency,
    'INFO',
  );
  const value =
    URGENCY_RANK[card.urgency] < URGENCY_RANK[floor] ? floor : card.urgency;
  const warnings = matches.map(
    (match) => `Detected possible red flag: ${match.label}.`,
  );
  if (value !== card.urgency) {
    warnings.unshift(
      `Urgency raised from ${card.urgency} to ${value} based on detected red flags.`,
    );
  }
  return { value, redFlags: matches.map((match) => match.label), warnings };
}

function addDisclaimers(disclaimers: string[]) {
  return [...new Set([...disclaimers, ...requiredDisclaimers])];
}

function stripPhones(rawCard: unknown, warnings: string[]) {
  return stripModelPhones(rawCard, warnings);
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
