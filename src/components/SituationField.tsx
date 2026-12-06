import { MAX_ANALYZE_TEXT_CHARACTERS } from '@shared/constants';

/** Accessible text input for details that are not in an attachment. */
export function SituationField({
  error,
  text,
  onTextChange,
}: {
  error: string;
  text: string;
  onTextChange: (text: string) => void;
}) {
  return (
    <>
      <label className="control-label" htmlFor="situation">
        Describe the situation
      </label>
      <textarea
        aria-describedby={
          error ? 'form-error situation-hint' : 'situation-hint'
        }
        aria-invalid={Boolean(error)}
        id="situation"
        maxLength={MAX_ANALYZE_TEXT_CHARACTERS}
        onChange={(event) => onTextChange(event.currentTarget.value)}
        placeholder="What happened? Include the details that feel important."
        rows={6}
        value={text}
      />
      <p className="field-hint" id="situation-hint">
        Add a short description, attach a file, or both. If offline analysis
        cannot read the file, type its key details.
      </p>
    </>
  );
}
