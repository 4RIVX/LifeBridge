import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { ReactNode } from 'react';
import { prepareUpload } from '../lib/prepareUpload';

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

interface UploadFieldProps {
  upload: File | null;
  error: string;
  isPreparing: boolean;
  isRecording: boolean;
  onUploadChange: (file: File | null) => void;
  onError: (message: string) => void;
  onPreparationChange: (preparing: boolean) => void;
  children: ReactNode;
}

export function UploadField({
  upload,
  error,
  isPreparing,
  isRecording,
  onUploadChange,
  onError,
  onPreparationChange,
  children,
}: UploadFieldProps) {
  const previewUrl = useUploadPreview(upload);

  return (
    <>
      <div className="upload-controls">
        <div>
          <label className="control-label" htmlFor="file-upload">
            Add a photo, recording, or PDF (optional)
          </label>
          <input
            accept={acceptedFileTypes}
            aria-describedby={[
              'upload-hint',
              error ? 'form-error' : '',
              upload ? 'upload-preview' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            id="file-upload"
            onChange={(event) =>
              void prepareSelectedFile(event, {
                onUploadChange,
                onError,
                onPreparationChange,
              })
            }
            type="file"
          />
          <p className="field-hint" id="upload-hint">
            Supported images, audio recordings, or PDF files up to 5 MB.
          </p>
        </div>
        {children}
      </div>

      <UploadStatus isPreparing={isPreparing} isRecording={isRecording} />
      <UploadPreview
        onUploadChange={onUploadChange}
        previewUrl={previewUrl}
        upload={upload}
      />
    </>
  );
}

function UploadStatus({
  isPreparing,
  isRecording,
}: Pick<UploadFieldProps, 'isPreparing' | 'isRecording'>) {
  return (
    <>
      {isRecording && (
        <p aria-live="polite" role="status">
          Recording is in progress.
        </p>
      )}
      {isPreparing && (
        <p aria-live="polite" role="status">
          Preparing your file…
        </p>
      )}
    </>
  );
}

function UploadPreview({
  upload,
  previewUrl,
  onUploadChange,
}: {
  upload: File | null;
  previewUrl: string;
  onUploadChange: UploadFieldProps['onUploadChange'];
}) {
  if (!upload) {
    return null;
  }

  return (
    <div className="upload-preview" id="upload-preview">
      {previewUrl && <img alt={`Preview of ${upload.name}`} src={previewUrl} />}
      <span>{upload.name}</span>
      <button
        aria-label={`Remove file: ${upload.name}`}
        className="text-button"
        onClick={() => onUploadChange(null)}
        type="button"
      >
        Remove file
      </button>
    </div>
  );
}

function useUploadPreview(upload: File | null) {
  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => {
    if (!upload?.type.startsWith('image/')) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(upload);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [upload]);
  return previewUrl;
}

async function prepareSelectedFile(
  event: ChangeEvent<HTMLInputElement>,
  callbacks: Pick<
    UploadFieldProps,
    'onUploadChange' | 'onError' | 'onPreparationChange'
  >,
) {
  const input = event.currentTarget;
  const selectedFile = input.files?.[0];
  callbacks.onError('');
  callbacks.onUploadChange(null);
  if (!selectedFile) {
    return;
  }
  if (selectedFile.size > 5 * 1024 * 1024) {
    callbacks.onError('Choose a file that is no larger than 5 MB.');
    input.value = '';
    return;
  }
  if (!acceptedFileTypes.split(',').includes(selectedFile.type)) {
    callbacks.onError(
      'Choose a supported image, audio recording, or PDF file.',
    );
    input.value = '';
    return;
  }
  callbacks.onPreparationChange(true);
  try {
    callbacks.onUploadChange(await prepareUpload(selectedFile));
  } catch (uploadError) {
    callbacks.onError(
      uploadError instanceof Error
        ? uploadError.message
        : 'This file could not be prepared for upload.',
    );
    input.value = '';
  } finally {
    callbacks.onPreparationChange(false);
  }
}
