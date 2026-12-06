import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { ActionLens } from '@shared/schemas';

const lensOptions: { value: ActionLens; label: string }[] = [
  { value: 'medical', label: 'Medical' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'crisis', label: 'Crisis' },
];

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'ta', label: 'தமிழ் (Tamil)', lang: 'ta' },
  { value: 'hi', label: 'हिन्दी (Hindi)', lang: 'hi' },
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
  const lensInputs = useRef<Record<ActionLens, HTMLInputElement | null>>({
    medical: null,
    emergency: null,
    crisis: null,
  });

  return (
    <>
      <LensOptions
        error={error}
        lens={lens}
        lensInputs={lensInputs.current}
        onLensChange={onLensChange}
      />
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

function LensOptions({
  error,
  lens,
  lensInputs,
  onLensChange,
}: {
  error: string;
  lens: ActionLens;
  lensInputs: Record<ActionLens, HTMLInputElement | null>;
  onLensChange: (lens: ActionLens) => void;
}) {
  return (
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
                moveLensWithKeyboard(event, lens, onLensChange, lensInputs)
              }
              ref={(element) => {
                lensInputs[option.value] = element;
              }}
              type="radio"
              value={option.value}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function moveLensWithKeyboard(
  event: KeyboardEvent<HTMLInputElement>,
  lens: ActionLens,
  onLensChange: (lens: ActionLens) => void,
  lensInputs: Record<ActionLens, HTMLInputElement | null>,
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
  lensInputs[nextLens]?.focus();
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
          <option key={option.value} lang={option.lang} value={option.value}>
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
