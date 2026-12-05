import type { KeyboardEvent } from 'react';
import type { ActionLens } from '../../server/domain/schemas.js';

const lensOptions: { value: ActionLens; label: string }[] = [
  { value: 'medical', label: 'Medical' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'crisis', label: 'Crisis' },
];

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'ta', label: 'தமிழ் (Tamil)' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
];

interface LensSelectorProps {
  lens: ActionLens;
  language: string;
  error: string;
  onLensChange: (lens: ActionLens) => void;
  onLanguageChange: (language: string) => void;
}

export function LensSelector({
  lens,
  language,
  error,
  onLensChange,
  onLanguageChange,
}: LensSelectorProps) {
  return (
    <>
      <fieldset
        aria-describedby={error ? 'lens-hint form-error' : 'lens-hint'}
        className="lens-selector"
      >
        <legend>What kind of help do you need?</legend>
        <div className="lens-options">
          {lensOptions.map((option) => (
            <label
              className="lens-option"
              htmlFor={`lens-${option.value}`}
              key={option.value}
            >
              <input
                checked={lens === option.value}
                aria-describedby={error ? 'lens-hint form-error' : 'lens-hint'}
                id={`lens-${option.value}`}
                name="lens"
                onChange={() => onLensChange(option.value)}
                onKeyDown={(event) =>
                  moveLensWithKeyboard(event, lens, onLensChange)
                }
                type="radio"
                value={option.value}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="field-hint" id="lens-hint">
        Choose the perspective that best fits your situation.
      </p>

      <LanguageSelect
        error={error}
        language={language}
        onLanguageChange={onLanguageChange}
      />
    </>
  );
}

function moveLensWithKeyboard(
  event: KeyboardEvent<HTMLInputElement>,
  lens: ActionLens,
  onLensChange: (lens: ActionLens) => void,
) {
  const direction =
    event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? -1
        : 0;
  if (!direction) {
    return;
  }
  event.preventDefault();
  const currentIndex = lensOptions.findIndex((option) => option.value === lens);
  const nextIndex =
    (currentIndex + direction + lensOptions.length) % lensOptions.length;
  const nextLens = lensOptions[nextIndex].value;
  onLensChange(nextLens);
  document.getElementById(`lens-${nextLens}`)?.focus();
}

function LanguageSelect({
  error,
  language,
  onLanguageChange,
}: {
  error: string;
  language: string;
  onLanguageChange: (language: string) => void;
}) {
  return (
    <>
      <label className="control-label" htmlFor="language">
        Response language
      </label>
      <select
        aria-describedby={error ? 'language-hint form-error' : 'language-hint'}
        id="language"
        onChange={(event) => onLanguageChange(event.currentTarget.value)}
        value={language}
      >
        {languageOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <p className="field-hint" id="language-hint">
        Choose the language for the response and action card.
      </p>
    </>
  );
}
