import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ActionLens } from '../../server/domain/schemas.js';
import { LensSelector } from '../components/LensSelector';
import { MicRecorder } from '../components/MicRecorder';
import { ResultCard } from '../components/ResultCard';
import { SampleInputs } from '../components/SampleInputs';
import { UploadField } from '../components/UploadField';
import { useAnalyze } from '../hooks/useAnalyze';
import { usePageMeta } from '../hooks/usePageMeta';
import { useRecorder } from '../hooks/useRecorder';

export default function HomePage() {
  usePageMeta('Home');
  const [lens, setLens] = useState<ActionLens>('medical');
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [upload, setUpload] = useState<File | null>(null);
  const [isPreparingUpload, setIsPreparingUpload] = useState(false);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const { error, setError, isSubmitting, result, analyze, updateFieldValue } =
    useAnalyze();
  const { isRecording, toggleRecording } = useRecorder({
    onRecording: (file) => {
      setUpload(file);
      setError('');
    },
    onError: setError,
  });

  useEffect(() => {
    if (result) {
      resultHeadingRef.current?.focus();
    }
  }, [result]);

  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void analyze({ text, lens, language, upload });
  }

  return (
    <section aria-labelledby="home-title" className="home-page">
      <div className="home-intro">
        <p className="eyebrow">
          When life gets complicated, start with what you have.
        </p>
        <h1 id="home-title" tabIndex={-1}>
          Turn the loose ends into a clear next step.
        </h1>
        <p>
          LifeBridge helps organize a situation into a grounded action card,
          keeping important details and uncertainties visible.
        </p>
      </div>

      <form className="intake-card" onSubmit={handleSubmit}>
        <LensSelector
          error={error}
          language={language}
          onLanguageChange={setLanguage}
          onLensChange={setLens}
          lens={lens}
        />

        <SampleInputs onLensChange={setLens} onTextChange={setText} />

        <label className="control-label" htmlFor="situation">
          Describe the situation
        </label>
        <textarea
          aria-describedby={
            error ? 'form-error situation-hint' : 'situation-hint'
          }
          aria-invalid={Boolean(error)}
          id="situation"
          maxLength={8000}
          onChange={(event) => setText(event.currentTarget.value)}
          placeholder="What happened? Include the details that feel important."
          rows={6}
          value={text}
        />
        <p className="field-hint" id="situation-hint">
          Add a short description, attach a file, or both. If offline analysis
          cannot read the file, type its key details.
        </p>

        <UploadField
          error={error}
          isPreparing={isPreparingUpload}
          isRecording={isRecording}
          onError={setError}
          onPreparationChange={setIsPreparingUpload}
          onUploadChange={setUpload}
          upload={upload}
        >
          <MicRecorder
            disabled={isPreparingUpload || isSubmitting}
            isRecording={isRecording}
            onToggle={() => void toggleRecording()}
          />
        </UploadField>

        {error && (
          <p
            className="error-message"
            id="form-error"
            ref={errorRef}
            role="alert"
            tabIndex={-1}
          >
            {error}
          </p>
        )}

        <button
          className="button button-primary"
          disabled={isPreparingUpload || isSubmitting || isRecording}
          type="submit"
        >
          {isSubmitting
            ? 'Creating your action card…'
            : 'Create my action card'}
        </button>
        {isSubmitting && (
          <p aria-live="polite" className="loading-message" role="status">
            Reviewing your information and preparing next steps…
          </p>
        )}
        <p className="privacy-note">
          Your information is not stored by this page.
        </p>
      </form>

      {result && (
        <ResultCard
          headingRef={resultHeadingRef}
          language={language}
          onError={setError}
          onFieldChange={updateFieldValue}
          result={result}
        />
      )}
    </section>
  );
}
