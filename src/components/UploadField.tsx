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

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selectedFile = input.files?.[0];
    onError('');
    onUploadChange(null);
    if (!selectedFile) {
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      onError('Choose a file that is no larger than 5 MB.');
      input.value = '';
      return;
    }
    if (!acceptedFileTypes.split(',').includes(selectedFile.type)) {
      onError('Choose a supported image, audio recording, or PDF file.');
      input.value = '';
      return;
    }

    onPreparationChange(true);
    try {
      onUploadChange(await prepareUpload(selectedFile));
    } catch (uploadError) {
      onError(
        uploadError instanceof Error
          ? uploadError.message
          : 'This file could not be prepared for upload.',
      );
      input.value = '';
    } finally {
      onPreparationChange(false);
    }
  }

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
        {children}
      </div>

      {isRecording && <p role="status">Recording is in progress.</p>}
      {isPreparing && <p role="status">Preparing your file…</p>}
      {upload && (
        <div className="upload-preview" id="upload-preview">
          {previewUrl && (
            <img alt={`Preview of ${upload.name}`} src={previewUrl} />
          )}
          <span>{upload.name}</span>
          <button
            aria-label={`Remove ${upload.name}`}
            className="text-button"
            onClick={() => onUploadChange(null)}
            type="button"
          >
            Remove file
          </button>
        </div>
      )}
    </>
  );
}
