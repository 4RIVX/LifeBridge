import { normalizeText } from '../normalization.js';
import type { RedFlagMatch, RedFlagRule } from './types.js';

/** Finds each rule whose complete keyword sequence occurs in the input.
 * @param input Text to inspect.
 * @param rules Lens-specific safety rules.
 */
export function matchRedFlagRules(
  input: string,
  rules: readonly RedFlagRule[],
): RedFlagMatch[] {
  const inputWords = normalizeText(input).split(' ').filter(Boolean);

  // Sequence matching avoids "pain" matching inside "painting".
  return rules
    .filter((rule) =>
      rule.keywords.some((keyword) =>
        containsWordSequence(inputWords, normalizeText(keyword).split(' ')),
      ),
    )
    .map(({ id, label, urgency }) => ({ id, label, urgency }));
}

function containsWordSequence(
  inputWords: string[],
  keywordWords: string[],
): boolean {
  if (keywordWords.length === 0 || keywordWords.length > inputWords.length) {
    return false;
  }

  for (
    let start = 0;
    start <= inputWords.length - keywordWords.length;
    start += 1
  ) {
    if (
      keywordWords.every((word, offset) => inputWords[start + offset] === word)
    ) {
      return true;
    }
  }

  return false;
}
