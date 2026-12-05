import { useEffect, useLayoutEffect, useRef } from 'react';

interface AnalysisControlsProps {
  error: string;
  isCancelled: boolean;
  isPreparingUpload: boolean;
  isRecording: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
}

export function AnalysisControls({
  error,
  isCancelled,
  isPreparingUpload,
  isRecording,
  isSubmitting,
  onCancel,
}: AnalysisControlsProps) {
  const errorRef = useRef<HTMLParagraphElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  useEffect(() => {
    if (!error && isCancelled && !isSubmitting) {
      submitButtonRef.current?.focus();
    }
  }, [error, isCancelled, isSubmitting]);

  return (
    <>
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
        ref={submitButtonRef}
        type="submit"
      >
        {isSubmitting ? 'Creating your action card…' : 'Create my action card'}
      </button>
      {isSubmitting && (
        <button
          className="button button-secondary"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      )}
      {(isSubmitting || isCancelled) && (
        <p aria-live="polite" className="loading-message" role="status">
          {isSubmitting
            ? 'Reviewing your information and preparing next steps…'
            : 'Analysis cancelled.'}
        </p>
      )}
    </>
  );
}
