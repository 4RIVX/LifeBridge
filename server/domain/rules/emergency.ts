import type { RedFlagRule } from './types.js';

export const emergencyRedFlagRules: readonly RedFlagRule[] = [
  {
    id: 'fire',
    label: 'Fire',
    keywords: ['fire', 'building on fire', 'thee', 'aag', 'ghar mein aag'],
    urgency: 'CRITICAL',
  },
  {
    id: 'accident',
    label: 'Accident or collision',
    keywords: [
      'accident',
      'car crash',
      'collision',
      'vipathu',
      'vibathu',
      'sadak hadsa',
      'durghatna',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'weapon',
    label: 'Weapon present',
    keywords: [
      'weapon',
      'gun',
      'knife',
      'armed person',
      'ayudham',
      'thuppakki',
      'hathiyar',
      'bandook',
      'chaku',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'trapped',
    label: 'Trapped or unable to exit',
    keywords: [
      'trapped',
      'stuck inside',
      "can't get out",
      'cannot get out',
      'sikki irukken',
      'veliye vara mudiyala',
      'phas gaya',
      'phas gayi',
      'bahar nahi nikal',
    ],
    urgency: 'CRITICAL',
  },
  {
    id: 'not-breathing',
    label: 'Not breathing',
    keywords: [
      'not breathing',
      'stopped breathing',
      'no breathing',
      'moochu vidamudiyala',
      'saans nahi aa rahi',
    ],
    urgency: 'CRITICAL',
  },
];
