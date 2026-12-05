import { useState } from 'react';
import type { ActionCard, ActionLens } from '../../server/domain/schemas.js';

export interface AnalysisResult {
  card: ActionCard;
  source: 'gemini' | 'fallback';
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
  error?: string;
}

export function useAnalyze() {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  async function analyze({ text, lens, language, upload }: AnalyzePayload) {
    setError('');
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

  return { error, setError, isSubmitting, result, analyze, updateFieldValue };
}
