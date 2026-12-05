import type { FormEvent } from 'react';
import type { ActionLens } from '../../server/domain/schemas.js';
import { AnalysisControls } from './AnalysisControls';
import { LensSelector } from './LensSelector';
import { MicRecorder } from './MicRecorder';
import { SampleInputs } from './SampleInputs';
import { SituationField } from './SituationField';
import { UploadField } from './UploadField';

export interface IntakeFormProps {
  lens: ActionLens;
  language: string;
  text: string;
  upload: File | null;
  error: string;
  isPreparingUpload: boolean;
  isRecording: boolean;
  isSubmitting: boolean;
  isCancelled: boolean;
  onLensChange: (lens: ActionLens) => void;
  onLanguageChange: (language: string) => void;
  onTextChange: (text: string) => void;
  onUploadChange: (file: File | null) => void;
  onError: (message: string) => void;
  onPreparationChange: (preparing: boolean) => void;
  onToggleRecording: () => void | Promise<void>;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** Composes intake controls while leaving state and analysis to the page. */
export function IntakeForm({
  lens,
  language,
  text,
  upload,
  error,
  isPreparingUpload,
  isRecording,
  isSubmitting,
  isCancelled,
  onLensChange,
  onLanguageChange,
  onTextChange,
  onUploadChange,
  onError,
  onPreparationChange,
  onToggleRecording,
  onCancel,
  onSubmit,
}: IntakeFormProps) {
  return (
    <form className="intake-card" onSubmit={onSubmit}>
      <LensSelector
        error={error}
        language={language}
        onLanguageChange={onLanguageChange}
        onLensChange={onLensChange}
        lens={lens}
      />
      <SampleInputs onLensChange={onLensChange} onTextChange={onTextChange} />
      <SituationField error={error} onTextChange={onTextChange} text={text} />
      <UploadField
        error={error}
        isPreparing={isPreparingUpload}
        isRecording={isRecording}
        onError={onError}
        onPreparationChange={onPreparationChange}
        onUploadChange={onUploadChange}
        upload={upload}
      >
        <MicRecorder
          disabled={isPreparingUpload || isSubmitting}
          isRecording={isRecording}
          onToggle={() => void onToggleRecording()}
        />
      </UploadField>
      <AnalysisControls
        error={error}
        isCancelled={isCancelled}
        isPreparingUpload={isPreparingUpload}
        isRecording={isRecording}
        isSubmitting={isSubmitting}
        onCancel={onCancel}
      />
      <p className="privacy-note">
        Your information is not stored by this page.
      </p>
    </form>
  );
}
