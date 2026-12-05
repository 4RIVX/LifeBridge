import type { ActionLens } from '../schemas.js';
import { matchRedFlagRules } from './matcher.js';
import { getLensConfig } from '../lenses/index.js';
import type { RedFlagMatch, RedFlagRule } from './types.js';

export function findRedFlags(input: string, lens: ActionLens): RedFlagMatch[] {
  const rules: readonly RedFlagRule[] = getLensConfig(lens).rules;
  return matchRedFlagRules(input, rules);
}
