import type { LensConfig } from './types.js';
import { medicalRedFlagRules } from '../rules/medical.js';

export const medicalLensConfig: LensConfig = {
  lens: 'medical',
  promptAddendum:
    'For medical information, organize reported symptoms, timing, medication, and allergies only when explicitly stated. Never infer a diagnosis or treatment.',
  schemaHints: {
    summary:
      'Summarize reported symptoms and relevant medical history without diagnosing.',
    fields:
      'Prefer explicitly reported symptoms, onset, medication, and allergies; quote each detail verbatim.',
    redFlags:
      'List only medical warning signs directly supported by the input.',
    actions:
      'Favor safe next steps such as urgent assessment, professional review, or monitoring; do not prescribe.',
  },
  rules: medicalRedFlagRules,
  defaultActions: {
    routine: [
      {
        title: 'Review symptoms with a qualified healthcare professional',
        why: 'A qualified professional can assess the reported information.',
        kind: 'do',
      },
    ],
    redFlag: [
      {
        title: 'Seek urgent medical care',
        why: 'A medical warning sign was detected; prompt in-person assessment may be needed.',
        kind: 'go',
      },
      {
        title: 'Contact local emergency services',
        why: 'Use emergency services if there is immediate danger or severe deterioration.',
        kind: 'call',
      },
    ],
  },
};
