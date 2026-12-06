import type { ActionField } from '@shared/schemas';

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
        {fields.map((field, index) => {
          const describedBy = `field-source-${index} field-confidence-${index}`;
          return (
            <div className="verified-field" key={field.label}>
              <label className="editable-field">
                <span>{field.label}</span>
                <input
                  aria-describedby={describedBy}
                  onChange={(event) =>
                    onFieldChange(index, event.currentTarget.value)
                  }
                  value={field.value}
                />
              </label>
              <blockquote id={`field-source-${index}`}>
                <span className="visually-hidden">Source quote: </span>
                <span>“{field.sourceQuote}”</span>
              </blockquote>
              <p className="field-confidence" id={`field-confidence-${index}`}>
                Confidence: {Math.round(field.confidence * 100)}%
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
