import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import type { ActionCard, ActionLens } from '../../server/domain/schemas.js';
import { usePageMeta } from '../hooks/usePageMeta';
import { prepareUpload } from '../lib/prepareUpload';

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

const acceptedFileTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'application/pdf',
].join(',');

interface AnalysisResult {
  card: ActionCard;
  source: 'gemini' | 'fallback';
}

interface AnalyzeResponse {
  card?: ActionCard;
  source?: 'gemini' | 'fallback';
  error?: string;
}

const urgencyDetails = {
  CRITICAL: {
    label: 'Critical urgency',
    icon: '‼',
    className: 'urgency-critical',
  },
  URGENT: { label: 'Urgent', icon: '⚠', className: 'urgency-urgent' },
  ROUTINE: { label: 'Routine', icon: '●', className: 'urgency-routine' },
  INFO: { label: 'Information', icon: 'ℹ', className: 'urgency-info' },
} as const;

export default function HomePage() {
  usePageMeta('Home');
  const [lens, setLens] = useState<ActionLens>('medical');
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [upload, setUpload] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isPreparingUpload, setIsPreparingUpload] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!upload?.type.startsWith('image/')) {
      setPreviewUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(upload);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [upload]);

  useEffect(() => {
    if (result) {
      resultHeadingRef.current?.focus();
    }
  }, [result]);

  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.onerror = null;
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  function moveLensWithKeyboard(event: KeyboardEvent<HTMLInputElement>) {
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
    const currentIndex = lensOptions.findIndex(
      (option) => option.value === lens,
    );
    const nextIndex =
      (currentIndex + direction + lensOptions.length) % lensOptions.length;
    const nextLens = lensOptions[nextIndex].value;
    setLens(nextLens);
    document.getElementById(`lens-${nextLens}`)?.focus();
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.currentTarget.files?.[0];
    setError('');
    setUpload(null);
    if (!selectedFile) {
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('Choose a file that is no larger than 5 MB.');
      event.currentTarget.value = '';
      return;
    }
    if (!acceptedFileTypes.split(',').includes(selectedFile.type)) {
      setError('Choose a supported image, audio recording, or PDF file.');
      event.currentTarget.value = '';
      return;
    }

    setIsPreparingUpload(true);
    try {
      setUpload(await prepareUpload(selectedFile));
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'This file could not be prepared for upload.',
      );
      event.currentTarget.value = '';
    } finally {
      setIsPreparingUpload(false);
    }
  }

  async function handleRecording() {
    if (isRecording) {
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop();
      }
      return;
    }

    setError('');
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Audio recording is not available in this browser.');
      return;
    }

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm'].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) {
        stream.getTracks().forEach((track) => track.stop());
        setError('This browser cannot record audio in a supported format.');
        return;
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      recorder.onstop = () => {
        stream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setIsRecording(false);
        const recording = new Blob(chunks, { type: 'audio/webm' });
        if (recording.size === 0) {
          setError('No audio was captured. Please try recording again.');
          return;
        }
        setUpload(
          new File([recording], 'voice-note.webm', { type: 'audio/webm' }),
        );
        setError('');
      };
      recorder.onerror = () => {
        stream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setIsRecording(false);
        setError('The recording stopped unexpectedly. Please try again.');
      };
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (recordingError) {
      stream?.getTracks().forEach((track) => track.stop());
      const name =
        typeof recordingError === 'object' &&
        recordingError !== null &&
        'name' in recordingError &&
        typeof recordingError.name === 'string'
          ? recordingError.name
          : 'UnknownError';
      setError(
        ['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(
          name,
        )
          ? 'Microphone permission was denied. Allow microphone access in your browser settings, then try again.'
          : 'The microphone could not be started. Check your device and try again.',
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setCopyMessage('');
    setResult(null);
    if (!text.trim() && !upload) {
      setError(
        'Describe the situation or attach a file before creating an action card.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('text', text.trim());
      formData.append('lens', lens);
      formData.append('language', language);
      if (upload) {
        formData.append('file', upload);
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });
      const payload = (await response.json()) as AnalyzeResponse;
      if (!response.ok) {
        throw new Error(
          payload.error ?? 'The situation could not be analyzed.',
        );
      }
      if (!payload.card) {
        throw new Error('The server returned an incomplete action card.');
      }
      setResult({
        card: payload.card,
        source: payload.source ?? 'fallback',
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateFieldValue(index: number, value: string) {
    setResult((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        card: {
          ...current.card,
          fields: current.card.fields.map((field, fieldIndex) =>
            fieldIndex === index ? { ...field, value } : field,
          ),
        },
      };
    });
  }

  function createCardText(card: ActionCard) {
    const sections = [
      'LIFEBRIDGE ACTION CARD',
      `${urgencyDetails[card.urgency].label}: ${card.summary}`,
    ];
    if (card.redFlags.length > 0) {
      sections.push(
        `RED FLAGS\n${card.redFlags.map((flag) => `• ${flag}`).join('\n')}`,
      );
    }
    if (card.sourceText.trim()) {
      sections.push(`ATTACHMENT SOURCE TEXT\n${card.sourceText}`);
    }
    if (card.fields.length > 0) {
      sections.push(
        `DETAILS\n${card.fields.map((field) => `• ${field.label}: ${field.value} (“${field.sourceQuote}”; ${Math.round(field.confidence * 100)}% confidence)`).join('\n')}`,
      );
    }
    if (card.actions.length > 0) {
      sections.push(
        `NEXT STEPS\n${card.actions.map((action) => `• ${action.title} — ${action.why}${action.phone ? ` Phone: ${action.phone}` : ''}`).join('\n')}`,
      );
    }
    if (card.disclaimers.length > 0) {
      sections.push(`IMPORTANT\n${card.disclaimers.join('\n')}`);
    }
    return sections.join('\n\n');
  }

  async function copyCard() {
    if (!result) {
      return;
    }
    try {
      await navigator.clipboard.writeText(createCardText(result.card));
      setCopyMessage('Action card copied.');
    } catch {
      setError(
        'Copy is unavailable in this browser. You can print or download the card instead.',
      );
    }
  }

  function downloadCard() {
    if (!result) {
      return;
    }
    const file = new Blob([createCardText(result.card)], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lifebridge-action-card.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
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
        <fieldset
          aria-describedby={error ? 'form-error' : undefined}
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
                  id={`lens-${option.value}`}
                  name="lens"
                  onChange={() => setLens(option.value)}
                  onKeyDown={moveLensWithKeyboard}
                  type="radio"
                  value={option.value}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="control-label" htmlFor="language">
          Response language
        </label>
        <select
          aria-describedby={error ? 'form-error' : undefined}
          id="language"
          onChange={(event) => setLanguage(event.currentTarget.value)}
          value={language}
        >
          {languageOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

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

        <div className="upload-controls">
          <div>
            <label className="control-label" htmlFor="file-upload">
              Add a photo, recording, or PDF (optional)
            </label>
            <input
              accept={acceptedFileTypes}
              aria-describedby={[
                error ? 'form-error' : '',
                upload ? 'upload-preview' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              id="file-upload"
              onChange={(event) => void handleFileChange(event)}
              type="file"
            />
          </div>
          <button
            className="button button-secondary"
            disabled={isPreparingUpload || isSubmitting}
            onClick={() => void handleRecording()}
            type="button"
          >
            {isRecording ? 'Stop recording' : 'Record a voice note'}
          </button>
        </div>

        {isRecording && <p role="status">Recording is in progress.</p>}
        {isPreparingUpload && <p role="status">Preparing your file…</p>}
        {upload && (
          <div className="upload-preview" id="upload-preview">
            {previewUrl && (
              <img alt={`Preview of ${upload.name}`} src={previewUrl} />
            )}
            <span>{upload.name}</span>
            <button
              aria-label={`Remove ${upload.name}`}
              className="text-button"
              onClick={() => setUpload(null)}
              type="button"
            >
              Remove file
            </button>
          </div>
        )}

        {error && (
          <p className="error-message" id="form-error" role="alert">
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
        <section aria-labelledby="result-title" className="result-card">
          <div className="result-heading-row">
            <div>
              <p className="eyebrow">Your action card</p>
              <h2 id="result-title" ref={resultHeadingRef} tabIndex={-1}>
                A clear next step
              </h2>
            </div>
            <div className="result-actions">
              <button
                className="button button-secondary"
                onClick={() => void copyCard()}
                type="button"
              >
                Copy
              </button>
              <button
                className="button button-secondary"
                onClick={() => window.print()}
                type="button"
              >
                Print
              </button>
              <button
                className="button button-secondary"
                onClick={downloadCard}
                type="button"
              >
                Download .txt
              </button>
            </div>
          </div>
          {copyMessage && (
            <p aria-live="polite" className="copy-message">
              {copyMessage}
            </p>
          )}

          <div
            aria-label={`Urgency: ${urgencyDetails[result.card.urgency].label}`}
            className={`urgency-banner ${urgencyDetails[result.card.urgency].className}`}
          >
            <span aria-hidden="true" className="urgency-icon">
              {urgencyDetails[result.card.urgency].icon}
            </span>
            <strong>{urgencyDetails[result.card.urgency].label}</strong>
          </div>

          {result.card.redFlags.length > 0 && (
            <section aria-labelledby="red-flags-title" className="red-flags">
              <h3 id="red-flags-title">Important warning signs</h3>
              <ul>
                {result.card.redFlags.map((flag) => (
                  <li key={flag}>{flag}</li>
                ))}
              </ul>
            </section>
          )}

          <p className="result-summary">{result.card.summary}</p>

          {result.card.sourceText.trim() && (
            <section
              aria-labelledby="attachment-source-title"
              className="result-section"
            >
              <h3 id="attachment-source-title">
                Text read from your attachment
              </h3>
              <blockquote className="attachment-source-text">
                {result.card.sourceText}
              </blockquote>
            </section>
          )}

          {result.card.fields.length > 0 && (
            <section aria-labelledby="details-title" className="result-section">
              <h3 id="details-title">Verified details</h3>
              <div className="field-list">
                {result.card.fields.map((field, index) => (
                  <div
                    className="verified-field"
                    key={`${field.label}-${index}`}
                  >
                    <label className="editable-field">
                      <span>{field.label}</span>
                      <input
                        aria-label={`Edit ${field.label}`}
                        onChange={(event) =>
                          updateFieldValue(index, event.currentTarget.value)
                        }
                        value={field.value}
                      />
                    </label>
                    <blockquote>“{field.sourceQuote}”</blockquote>
                    <p className="field-confidence">
                      Confidence: {Math.round(field.confidence * 100)}%
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.card.actions.length > 0 && (
            <section
              aria-labelledby="next-steps-title"
              className="result-section"
            >
              <h3 id="next-steps-title">Prioritized next steps</h3>
              <ol className="action-list">
                {result.card.actions.map((action, index) => (
                  <li key={`${action.title}-${index}`}>
                    <div className="action-title-row">
                      <h4>{action.title}</h4>
                      <span className="action-priority">{action.priority}</span>
                    </div>
                    <p>{action.why}</p>
                    {action.phone && (
                      <a href={`tel:${action.phone.replace(/[^\d+]/g, '')}`}>
                        Call {action.phone}
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {result.card.disclaimers.length > 0 && (
            <section aria-labelledby="important-title" className="disclaimers">
              <h3 id="important-title">Important</h3>
              <ul>
                {result.card.disclaimers.map((disclaimer) => (
                  <li key={disclaimer}>{disclaimer}</li>
                ))}
              </ul>
            </section>
          )}
          <p className="result-source">
            Prepared with{' '}
            {result.source === 'gemini'
              ? 'AI assistance'
              : 'the safety-first backup'}
            . Review details and use your judgment.
          </p>
        </section>
      )}
    </section>
  );
}
