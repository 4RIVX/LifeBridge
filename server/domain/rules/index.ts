import type { ActionLens } from '../schemas.js';
import { matchRedFlagRules } from './matcher.js';
import { crisisRedFlagRules } from './crisis.js';
import { emergencyRedFlagRules } from './emergency.js';
import { medicalRedFlagRules } from './medical.js';
import type { RedFlagMatch, RedFlagRule } from './types.js';

const rulesByLens: Record<ActionLens, readonly RedFlagRule[]> = {
  medical: medicalRedFlagRules,
  emergency: emergencyRedFlagRules,
  crisis: crisisRedFlagRules,
};

export function findRedFlags(input: string, lens: ActionLens): RedFlagMatch[] {
  return matchRedFlagRules(input, rulesByLens[lens]);
}
