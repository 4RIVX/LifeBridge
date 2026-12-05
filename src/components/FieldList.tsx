import type { ActionField } from '../../server/domain/schemas.js';

interface FieldListProps {
  fields: ActionField[];
  onFieldChange: (index: number, value: string) => void;
}

export function FieldList({ fields, onFieldChange }: FieldListProps) {
  if (fields.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="details-title" className="result-section">
      <h3 id="details-title">Verified details</h3>
      <div className="field-list">
        {fields.map((field, index) => (
          <div className="verified-field" key={`${field.label}-${index}`}>
            <label className="editable-field">
              <span>{field.label}</span>
              <input
                aria-label={`Edit ${field.label}`}
                aria-describedby={`field-source-${index} field-confidence-${index}`}
                onChange={(event) =>
                  onFieldChange(index, event.currentTarget.value)
                }
                value={field.value}
              />
            </label>
            <blockquote id={`field-source-${index}`}>
              “{field.sourceQuote}”
            </blockquote>
            <p className="field-confidence" id={`field-confidence-${index}`}>
              Confidence: {Math.round(field.confidence * 100)}%
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
