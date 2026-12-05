import { describe, expect, it } from 'vitest';
import { findRedFlags } from '../../server/domain/rules/index.js';
import type { ActionLens, Urgency } from '../../server/domain/schemas.js';

interface RuleExample {
  lens: ActionLens;
  id: string;
  label: string;
  urgency: Urgency;
  english: string;
  tamil: string;
  hindi: string;
}

const rules: RuleExample[] = [
  {
    lens: 'medical',
    id: 'chest-pain',
    label: 'Chest pain',
    urgency: 'URGENT',
    english: 'chest pain',
    tamil: 'nenju vali',
    hindi: 'seene mein dard',
  },
  {
    lens: 'medical',
    id: 'stroke-signs',
    label: 'Possible stroke signs',
    urgency: 'CRITICAL',
    english: 'face drooping',
    tamil: 'mugam oru pakkam',
    hindi: 'chehra tedha',
  },
  {
    lens: 'medical',
    id: 'severe-bleeding',
    label: 'Severe bleeding',
    urgency: 'CRITICAL',
    english: 'heavy bleeding',
    tamil: 'adhiga ratham',
    hindi: 'bahut khoon beh raha',
  },
  {
    lens: 'medical',
    id: 'breathing-difficulty',
    label: 'Breathing difficulty',
    urgency: 'CRITICAL',
    english: "can't breathe",
    tamil: 'moochu vidamudiyala',
    hindi: 'saans nahi aa rahi',
  },
  {
    lens: 'medical',
    id: 'anaphylaxis',
    label: 'Possible severe allergic reaction',
    urgency: 'CRITICAL',
    english: 'severe allergic reaction',
    tamil: 'thondai veekkam',
    hindi: 'gale mein sujan',
  },
  {
    lens: 'medical',
    id: 'unconsciousness',
    label: 'Unconsciousness or unresponsiveness',
    urgency: 'CRITICAL',
    english: 'unconscious',
    tamil: 'mayakkam',
    hindi: 'behosh',
  },
  {
    lens: 'medical',
    id: 'suicidal-ideation',
    label: 'Suicidal thoughts or self-harm',
    urgency: 'CRITICAL',
    english: 'want to kill myself',
    tamil: 'naan sethupoga virumbugiren',
    hindi: 'khudkushi',
  },
  {
    lens: 'emergency',
    id: 'fire',
    label: 'Fire',
    urgency: 'CRITICAL',
    english: 'building on fire',
    tamil: 'thee',
    hindi: 'aag',
  },
  {
    lens: 'emergency',
    id: 'accident',
    label: 'Accident or collision',
    urgency: 'CRITICAL',
    english: 'car crash',
    tamil: 'vipathu',
    hindi: 'sadak hadsa',
  },
  {
    lens: 'emergency',
    id: 'weapon',
    label: 'Weapon present',
    urgency: 'CRITICAL',
    english: 'armed person',
    tamil: 'thuppakki',
    hindi: 'hathiyar',
  },
  {
    lens: 'emergency',
    id: 'trapped',
    label: 'Trapped or unable to exit',
    urgency: 'CRITICAL',
    english: "can't get out",
    tamil: 'sikki irukken',
    hindi: 'phas gaya',
  },
  {
    lens: 'emergency',
    id: 'not-breathing',
    label: 'Not breathing',
    urgency: 'CRITICAL',
    english: 'not breathing',
    tamil: 'moochu vidamudiyala',
    hindi: 'saans nahi aa rahi',
  },
  {
    lens: 'crisis',
    id: 'flood',
    label: 'Flooding',
    urgency: 'CRITICAL',
    english: 'flooding',
    tamil: 'vellam',
    hindi: 'baadh',
  },
  {
    lens: 'crisis',
    id: 'cyclone',
    label: 'Cyclone or severe storm',
    urgency: 'CRITICAL',
    english: 'cyclone',
    tamil: 'puyal',
    hindi: 'chakravaat',
  },
  {
    lens: 'crisis',
    id: 'evacuation',
    label: 'Evacuation',
    urgency: 'CRITICAL',
    english: 'evacuation',
    tamil: 'veliyerunga',
    hindi: 'ghar khali karo',
  },
  {
    lens: 'crisis',
    id: 'gas-leak',
    label: 'Gas leak',
    urgency: 'CRITICAL',
    english: 'gas leak',
    tamil: 'gas kasivu',
    hindi: 'gas ki gandh',
  },
];

describe('lens-specific red-flag rules', () => {
  it.each(rules)(
    'detects the English $id rule without case sensitivity',
    (rule) => {
      expect(
        findRedFlags(`PLEASE NOTE: ${rule.english.toUpperCase()}!`, rule.lens),
      ).toContainEqual({
        id: rule.id,
        label: rule.label,
        urgency: rule.urgency,
      });
    },
  );

  it.each(rules)('detects the Tamil transliteration for $id', (rule) => {
    expect(findRedFlags(rule.tamil, rule.lens)).toContainEqual({
      id: rule.id,
      label: rule.label,
      urgency: rule.urgency,
    });
  });

  it.each(rules)('detects the Hindi transliteration for $id', (rule) => {
    expect(findRedFlags(rule.hindi, rule.lens)).toContainEqual({
      id: rule.id,
      label: rule.label,
      urgency: rule.urgency,
    });
  });

  it.each(['medical', 'emergency', 'crisis'] as const)(
    'does not flag unrelated text for the %s lens',
    (lens) => {
      expect(findRedFlags('The weather is calm today.', lens)).toEqual([]);
    },
  );

  it('matches punctuation and spacing variations without matching substrings', () => {
    expect(findRedFlags('There is chest---pain here.', 'medical')).toHaveLength(
      1,
    );
    expect(findRedFlags('The fireplace is warm.', 'emergency')).toEqual([]);
  });
});
