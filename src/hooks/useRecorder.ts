import { useEffect, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';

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
  useEffect(() => () => cleanupRecorder(recorderRef, streamRef), []);
  const toggleRecording = () =>
    controlRecording({
      isRecording,
      recorderRef,
      streamRef,
      callbacksRef,
      setIsRecording,
    });
  return { isRecording, toggleRecording };
}

interface RecorderContext {
  isRecording: boolean;
  recorderRef: MutableRefObject<MediaRecorder | null>;
  streamRef: MutableRefObject<MediaStream | null>;
  callbacksRef: MutableRefObject<RecorderCallbacks>;
  setIsRecording: Dispatch<SetStateAction<boolean>>;
}

async function controlRecording(context: RecorderContext) {
  if (context.isRecording) {
    if (context.recorderRef.current?.state === 'recording') {
      context.recorderRef.current.stop();
    }
    return;
  }
  await startRecording(context);
}

async function startRecording(context: RecorderContext) {
  context.callbacksRef.current.onError('');
  const stream = await requestMicrophone(context.callbacksRef.current);
  if (!stream) {
    return;
  }
  const mimeType = supportedAudioType();
  if (!mimeType) {
    stopStream(stream);
    context.callbacksRef.current.onError(
      'This browser cannot record audio in a supported format.',
    );
    return;
  }
  try {
    const recorder = createRecorder({ ...context, stream, mimeType });
    context.streamRef.current = stream;
    context.recorderRef.current = recorder;
    recorder.start();
    context.setIsRecording(true);
  } catch (error) {
    stopStream(stream);
    context.streamRef.current = null;
    context.callbacksRef.current.onError(permissionMessage(error));
  }
}

async function requestMicrophone(callbacks: RecorderCallbacks) {
  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    callbacks.onError('Audio recording is not available in this browser.');
    return null;
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    callbacks.onError(permissionMessage(error));
    return null;
  }
}

function supportedAudioType() {
  return ['audio/webm;codecs=opus', 'audio/webm'].find((type) =>
    MediaRecorder.isTypeSupported(type),
  );
}

function createRecorder({
  stream,
  mimeType,
  streamRef,
  callbacksRef,
  setIsRecording,
}: RecorderContext & { stream: MediaStream; mimeType: string }) {
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  recorder.onstop = () =>
    completeRecording({
      chunks,
      stream,
      streamRef,
      callbacksRef,
      setIsRecording,
    });
  recorder.onerror = () => {
    stopStream(stream);
    streamRef.current = null;
    setIsRecording(false);
    callbacksRef.current.onError(
      'The recording stopped unexpectedly. Please try again.',
    );
  };
  return recorder;
}

function completeRecording({
  chunks,
  stream,
  streamRef,
  callbacksRef,
  setIsRecording,
}: Pick<RecorderContext, 'streamRef' | 'callbacksRef' | 'setIsRecording'> & {
  chunks: BlobPart[];
  stream: MediaStream;
}) {
  stopStream(stream);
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
}

function cleanupRecorder(
  recorderRef: MutableRefObject<MediaRecorder | null>,
  streamRef: MutableRefObject<MediaStream | null>,
) {
  const recorder = recorderRef.current;
  if (recorder) {
    recorder.onstop = null;
    recorder.onerror = null;
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
  }
  if (streamRef.current) {
    stopStream(streamRef.current);
  }
}

function stopStream(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop());
}

function permissionMessage(error: unknown) {
  const name =
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    typeof error.name === 'string'
      ? error.name
      : 'UnknownError';
  return permissionErrorNames.includes(name)
    ? 'Microphone permission was denied. Allow microphone access in your browser settings, then try again.'
    : 'The microphone could not be started. Check your device and try again.';
}
