import type { ActionLens } from '../../server/domain/schemas.js';

interface SampleInputExample {
  lens: ActionLens;
  label: string;
  text: string;
}

const examples: SampleInputExample[] = [
  {
    lens: 'medical',
    label: 'Messy medical history',
    text: [
      'I have had a cough on and off for a week.',
      'I take a blood pressure pill but cannot remember its name.',
      'I am allergic to penicillin, I think it was written in my old notes.',
      'The cough is worse at night, no fever that I know of.',
    ].join(' '),
  },
  {
    lens: 'emergency',
    label: 'Panicked emergency transcript',
    text: [
      'Please help, there is smoke coming from the apartment downstairs.',
      'The hallway is filling up. My neighbor may still be inside.',
      'I am at 14 Lake Road, I do not know what to do.',
    ].join(' '),
  },
  {
    lens: 'crisis',
    label: 'Cyclone alert',
    text: [
      'Emergency alert: Cyclone Varuna is expected to bring destructive winds',
      'and flooding to the coastal district tonight.',
      'Residents in low-lying areas should move to the nearest official shelter',
      'and follow local authority updates.',
    ].join(' '),
  },
];

interface SampleInputsProps {
  onLensChange: (lens: ActionLens) => void;
  onTextChange: (text: string) => void;
}

export function SampleInputs({
  onLensChange,
  onTextChange,
}: SampleInputsProps) {
  return (
    <section aria-labelledby="sample-inputs-title" className="sample-inputs">
      <h2 id="sample-inputs-title">Try an example</h2>
      <p>Use these fictional examples to explore the intake flow.</p>
      <div className="sample-input-buttons">
        {examples.map((example) => (
          <button
            className="button button-secondary"
            key={example.lens}
            onClick={() => {
              onLensChange(example.lens);
              onTextChange(example.text);
            }}
            type="button"
          >
            {example.label}
          </button>
        ))}
      </div>
    </section>
  );
}
