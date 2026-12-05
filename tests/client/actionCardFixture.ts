import type { ActionCard } from '../../server/domain/schemas.js';

export const actionCardFixture: ActionCard = {
  lens: 'medical',
  summary: 'Chest pain was reported this morning.',
  sourceText: 'Handwritten note: chest pain reported at 9 AM.',
  urgency: 'URGENT',
  language: 'English',
  fields: [
    {
      label: 'Symptom',
      value: 'chest pain',
      sourceQuote: 'My chest hurts',
      confidence: 0.9,
    },
  ],
  redFlags: ['Chest pain can require urgent assessment.'],
  actions: [
    {
      title: 'Call emergency services',
      why: 'Prompt assessment may be important for chest pain.',
      priority: 'URGENT',
      kind: 'call',
      phone: '112',
    },
  ],
  disclaimers: ['This is not a diagnosis.'],
};
