import { useEffect, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { ActionCard, ActionLens } from '../../server/domain/schemas.js';

export interface AnalysisResult {
  card: ActionCard;
  source: 'gemini' | 'fallback';
  groundedEvidence?: string;
  sourceUrls?: string[];
}

interface AnalyzePayload {
  text: string;
  lens: ActionLens;
  language: string;
  upload: File | null;
}

interface AnalyzeResponse {
  card?: ActionCard;
  source?: 'gemini' | 'fallback';
  groundedEvidence?: string;
  sourceUrls?: string[];
  error?: string;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'AbortError'
  );
}

export function useAnalyze() {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );
  const state = {
    setError,
    setIsSubmitting,
    setIsCancelled,
    setResult,
    controllerRef,
  };
  const analyze = (payload: AnalyzePayload) => submitAnalysis(payload, state);
  const cancel = () => cancelAnalysis(controllerRef, setIsCancelled);
  const updateFieldValue = (index: number, value: string) =>
    updateResultField(setResult, index, value);

  return {
    error,
    setError,
    isSubmitting,
    isCancelled,
    result,
    analyze,
    cancel,
    updateFieldValue,
  };
}

interface AnalyzeState {
  setError: Dispatch<SetStateAction<string>>;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
  setIsCancelled: Dispatch<SetStateAction<boolean>>;
  setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
  controllerRef: MutableRefObject<AbortController | null>;
}

async function submitAnalysis(payload: AnalyzePayload, state: AnalyzeState) {
  state.setError('');
  state.setResult(null);
  state.setIsCancelled(false);
  if (!payload.text.trim() && !payload.upload) {
    state.setError(
      'Describe the situation or attach a file before creating an action card.',
    );
    return;
  }
  state.controllerRef.current?.abort();
  const controller = new AbortController();
  state.controllerRef.current = controller;
  state.setIsSubmitting(true);
  await sendAnalysisRequest({ payload, state, controller });
}

async function sendAnalysisRequest({
  payload,
  state,
  controller,
}: {
  payload: AnalyzePayload;
  state: AnalyzeState;
  controller: AbortController;
}) {
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      body: createFormData(payload),
      signal: controller.signal,
    });
    const responseBody = (await response.json()) as AnalyzeResponse;
    setAnalysisResult(response, responseBody, state.setResult);
  } catch (requestError) {
    if (!isAbortError(requestError)) {
      state.setError(errorMessage(requestError));
    }
  } finally {
    finishSubmission(state.controllerRef, controller, state.setIsSubmitting);
  }
}

function createFormData({ text, lens, language, upload }: AnalyzePayload) {
  const formData = new FormData();
  formData.append('text', text.trim());
  formData.append('lens', lens);
  formData.append('language', language);
  if (upload) {
    formData.append('file', upload);
  }
  return formData;
}

function setAnalysisResult(
  response: Response,
  payload: AnalyzeResponse,
  setResult: AnalyzeState['setResult'],
) {
  if (!response.ok) {
    throw new Error(payload.error ?? 'The situation could not be analyzed.');
  }
  if (!payload.card) {
    throw new Error('The server returned an incomplete action card.');
  }
  setResult({
    card: payload.card,
    source: payload.source ?? 'fallback',
    ...(payload.groundedEvidence
      ? { groundedEvidence: payload.groundedEvidence }
      : {}),
    ...(payload.sourceUrls ? { sourceUrls: payload.sourceUrls } : {}),
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

function finishSubmission(
  controllerRef: AnalyzeState['controllerRef'],
  controller: AbortController,
  setIsSubmitting: AnalyzeState['setIsSubmitting'],
) {
  if (controllerRef.current === controller) {
    controllerRef.current = null;
    setIsSubmitting(false);
  }
}

function cancelAnalysis(
  controllerRef: AnalyzeState['controllerRef'],
  setIsCancelled: AnalyzeState['setIsCancelled'],
) {
  if (!controllerRef.current) {
    return;
  }
  setIsCancelled(true);
  controllerRef.current.abort();
}

function updateResultField(
  setResult: AnalyzeState['setResult'],
  index: number,
  value: string,
) {
  setResult((current) =>
    current
      ? {
          ...current,
          card: {
            ...current.card,
            fields: current.card.fields.map((field, fieldIndex) =>
              fieldIndex === index ? { ...field, value } : field,
            ),
          },
        }
      : current,
  );
}
