import type { LensConfig } from './types.js';
import { crisisRedFlagRules } from '../rules/crisis.js';

export const crisisLensConfig: LensConfig = {
  lens: 'crisis',
  promptAddendum:
    'For community crises, distinguish official alerts from reports, retain any stated place and time, and prioritize verified local instructions.',
  schemaHints: {
    summary:
      'Summarize the reported community hazard and any stated affected area or timing.',
    fields:
      'Prefer the hazard, affected place, stated timing, and official instruction; quote each detail verbatim.',
    redFlags:
      'List only directly reported crisis hazards such as flooding, cyclone, evacuation, or gas leak.',
    actions:
      'Prioritize following verified local alerts, moving to safety, and contacting local emergency services; never invent a phone number.',
  },
  rules: crisisRedFlagRules,
  defaultActions: {
    routine: [
      {
        title: 'Monitor verified local updates',
        why: 'Local authorities can provide current instructions for the affected area.',
        kind: 'monitor',
      },
    ],
    redFlag: [
      {
        title: 'Follow official evacuation or shelter instructions',
        why: 'Use current guidance from local emergency authorities for the affected area.',
        kind: 'do',
      },
      {
        title: 'Contact local emergency services',
        why: 'Contact responders if anyone is in immediate danger or needs rescue.',
        kind: 'call',
      },
    ],
  },
};
