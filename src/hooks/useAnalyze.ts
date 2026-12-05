import { useEffect, useRef, useState } from 'react';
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

  async function analyze({ text, lens, language, upload }: AnalyzePayload) {
    setError('');
    setResult(null);
    setIsCancelled(false);
    if (!text.trim() && !upload) {
      setError(
        'Describe the situation or attach a file before creating an action card.',
      );
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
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
        signal: controller.signal,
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
        ...(payload.groundedEvidence
          ? { groundedEvidence: payload.groundedEvidence }
          : {}),
        ...(payload.sourceUrls ? { sourceUrls: payload.sourceUrls } : {}),
      });
    } catch (requestError) {
      if (!isAbortError(requestError)) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Something went wrong. Please try again.',
        );
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setIsSubmitting(false);
      }
    }
  }

  function cancel() {
    if (controllerRef.current) {
      setIsCancelled(true);
      controllerRef.current.abort();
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
