import type { ActionLens } from '../schemas.js';
import { matchRedFlagRules } from './matcher.js';
import { getLensConfig } from '../lenses/index.js';
import type { RedFlagMatch, RedFlagRule } from './types.js';

/** Finds the safety signals configured for a selected lens.
 * @param input Text to inspect, including attachment-derived source text when available.
 * @param lens Lens whose rules should be applied.
 */
export function findRedFlags(input: string, lens: ActionLens): RedFlagMatch[] {
  const rules: readonly RedFlagRule[] = getLensConfig(lens).rules;
  return matchRedFlagRules(input, rules);
}
