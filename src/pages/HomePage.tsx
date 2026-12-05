import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ActionLens } from '../../server/domain/schemas.js';
import { IntakeForm } from '../components/IntakeForm';
import { ResultCard } from '../components/ResultCard';
import { useAnalyze } from '../hooks/useAnalyze';
import { usePageMeta } from '../hooks/usePageMeta';
import { useRecorder } from '../hooks/useRecorder';

export default function HomePage() {
  usePageMeta('Home');
  const state = useHomePageState();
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
      <IntakeForm {...state.form} />
      {state.result && (
        <ResultCard
          headingRef={state.resultHeadingRef}
          language={state.form.language}
          onError={state.form.onError}
          onFieldChange={state.updateFieldValue}
          result={state.result}
        />
      )}
    </section>
  );
}

function useHomePageState() {
  const [lens, setLens] = useState<ActionLens>('medical');
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [upload, setUpload] = useState<File | null>(null);
  const [isPreparingUpload, setIsPreparingUpload] = useState(false);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const {
    error,
    setError,
    isSubmitting,
    isCancelled,
    result,
    analyze,
    cancel,
    updateFieldValue,
  } = useAnalyze();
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void analyze({ text, lens, language, upload });
  }
  return {
    form: {
      lens,
      language,
      text,
      upload,
      error,
      isPreparingUpload,
      isRecording,
      isSubmitting,
      isCancelled,
      onLensChange: setLens,
      onLanguageChange: setLanguage,
      onTextChange: setText,
      onUploadChange: setUpload,
      onError: setError,
      onPreparationChange: setIsPreparingUpload,
      onToggleRecording: toggleRecording,
      onCancel: cancel,
      onSubmit: handleSubmit,
    },
    result,
    resultHeadingRef,
    updateFieldValue,
  };
}
