import { useEffect, useRef, useState } from 'react';

const permissionErrorNames = [
  'NotAllowedError',
  'PermissionDeniedError',
  'SecurityError',
];

interface RecorderCallbacks {
  onRecording: (file: File) => void;
  onError: (message: string) => void;
}

export function useRecorder({ onRecording, onError }: RecorderCallbacks) {
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const callbacksRef = useRef({ onRecording, onError });
  callbacksRef.current = { onRecording, onError };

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

  async function toggleRecording() {
    if (isRecording) {
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop();
      }
      return;
    }

    callbacksRef.current.onError('');
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      callbacksRef.current.onError(
        'Audio recording is not available in this browser.',
      );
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
        callbacksRef.current.onError(
          'This browser cannot record audio in a supported format.',
        );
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
          callbacksRef.current.onError(
            'No audio was captured. Please try recording again.',
          );
          return;
        }
        callbacksRef.current.onRecording(
          new File([recording], 'voice-note.webm', { type: 'audio/webm' }),
        );
        callbacksRef.current.onError('');
      };
      recorder.onerror = () => {
        stream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setIsRecording(false);
        callbacksRef.current.onError(
          'The recording stopped unexpectedly. Please try again.',
        );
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
      callbacksRef.current.onError(
        permissionErrorNames.includes(name)
          ? 'Microphone permission was denied. Allow microphone access in your browser settings, then try again.'
          : 'The microphone could not be started. Check your device and try again.',
      );
    }
  }

  return { isRecording, toggleRecording };
}
