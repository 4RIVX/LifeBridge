import type { LensConfig } from './types.js';
import { emergencyRedFlagRules } from '../rules/emergency.js';

export const emergencyLensConfig: LensConfig = {
  lens: 'emergency',
  promptAddendum:
    'For immediate hazards, prioritize personal safety, the reported location and hazard, and clear actions that do not require entering danger.',
  schemaHints: {
    summary:
      'State the reported hazard and immediate safety concern without speculating.',
    fields:
      'Prefer the hazard, location, people at risk, and whether anyone is trapped or injured; quote each detail verbatim.',
    redFlags:
      'List only directly reported immediate hazards such as fire, collision, weapons, entrapment, or not breathing.',
    actions:
      'Prioritize moving to safety and contacting local emergency services; never invent a phone number.',
  },
  rules: emergencyRedFlagRules,
  defaultActions: {
    routine: [
      {
        title: 'Check for immediate hazards before approaching',
        why: 'Avoid entering an unsafe scene while assessing the situation.',
        kind: 'monitor',
      },
    ],
    redFlag: [
      {
        title: 'Move to a safe location',
        why: 'Create distance from the reported immediate hazard when it is safe to do so.',
        kind: 'go',
      },
      {
        title: 'Contact local emergency services',
        why: 'A reported immediate hazard may require trained responders.',
        kind: 'call',
      },
    ],
  },
};
