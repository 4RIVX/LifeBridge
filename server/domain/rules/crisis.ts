import type { RedFlagRule } from './types.js';

export const crisisRedFlagRules: readonly RedFlagRule[] = [
  {
    id: 'flood',
    label: 'Flooding',
    keywords: [
      'flood',
      'flooding',
      'water is rising',
      'vellam',
      'vellaperukku',
      'baadh',
      'baadh aa gayi',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'cyclone',
    label: 'Cyclone or severe storm',
    keywords: [
      'cyclone',
      'hurricane',
      'typhoon',
      'puyal',
      'sooravali',
      'chakravaat',
      'toofan',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'evacuation',
    label: 'Evacuation',
    keywords: [
      'evacuate',
      'evacuation',
      'ordered to leave',
      'leave immediately',
      'veliyerunga',
      'kaali seiyunga',
      'khali karo',
      'ghar khali karo',
      'nikalne ka order',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'gas-leak',
    label: 'Gas leak',
    keywords: [
      'gas leak',
      'leaking gas',
      'smell gas',
      'gas smell',
      'gas kasivu',
      'vaayu kasivu',
      'gas ki gandh',
      'gas nikal rahi',
    ],
    urgency: 'CRITICAL',
  },
];
