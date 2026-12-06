import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnalyze } from '../../src/hooks/useAnalyze';
import { actionCardFixture } from './actionCardFixture';

afterEach(() => vi.unstubAllGlobals());

const cardWithMultipleFields = {
  ...actionCardFixture,
  fields: [
    ...actionCardFixture.fields,
    {
      label: 'Duration',
      value: 'This morning',
      sourceQuote: 'since this morning',
      confidence: 0.9,
    },
  ],
};

describe('useAnalyze', () => {
  it('submits multipart input, stores the result, and supports field edits', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => ({
        card: cardWithMultipleFields,
        source: 'gemini',
        groundedEvidence: 'An official notice confirms the details.',
        sourceUrls: ['https://example.gov/notice'],
      }),
    } as Response);
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useAnalyze());

    await act(async () => {
      await result.current.analyze({
        text: '  My chest hurts.  ',
        lens: 'medical',
        language: 'en',
        upload: null,
      });
    });

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = request.body as FormData;
    expect(body.get('text')).toBe('My chest hurts.');
    expect(body.get('lens')).toBe('medical');
    expect(result.current.result?.source).toBe('gemini');
    expect(result.current.result?.groundedEvidence).toBe(
      'An official notice confirms the details.',
    );
    expect(result.current.result?.sourceUrls).toEqual([
      'https://example.gov/notice',
    ]);

    act(() => result.current.updateFieldValue(0, 'pain'));
    expect(result.current.result?.card.fields[0].value).toBe('pain');
    expect(result.current.result?.card.fields[1].value).toBe('This morning');
  });

  it('rejects empty input and reports server errors', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Service unavailable.' }),
    } as Response);
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useAnalyze());

    await act(async () => {
      await result.current.analyze({
        text: ' ',
        lens: 'medical',
        language: 'en',
        upload: null,
      });
    });
    expect(result.current.error).toContain('Describe the situation');
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.analyze({
        text: 'My chest hurts.',
        lens: 'medical',
        language: 'en',
        upload: null,
      });
    });
    expect(result.current.error).toBe('Service unavailable.');
    expect(result.current.isSubmitting).toBe(false);
  });

  it('aborts an in-flight request without reporting it as an error', async () => {
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useAnalyze());
    let analysis!: Promise<void>;

    act(() => {
      analysis = result.current.analyze({
        text: 'My chest hurts.',
        lens: 'medical',
        language: 'en',
        upload: null,
      });
    });
    const signal = fetchMock.mock.calls[0][1]?.signal;

    act(() => result.current.cancel());
    await act(async () => analysis);

    expect(signal?.aborted).toBe(true);
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.error).toBe('');
    expect(result.current.isCancelled).toBe(true);
    expect(result.current.result).toBeNull();
  });

  it('does not cancel or update fields when no analysis exists', () => {
    const { result } = renderHook(() => useAnalyze());

    act(() => {
      result.current.cancel();
      result.current.updateFieldValue(0, 'ignored');
    });

    expect(result.current.isCancelled).toBe(false);
    expect(result.current.result).toBeNull();
  });

  it('aborts an in-flight request when the hook unmounts', async () => {
    let signal: AbortSignal | undefined;
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          signal = init?.signal ?? undefined;
          signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { result, unmount } = renderHook(() => useAnalyze());
    let analysis!: Promise<void>;

    act(() => {
      analysis = result.current.analyze({
        text: 'My chest hurts.',
        lens: 'medical',
        language: 'en',
        upload: null,
      });
    });
    unmount();
    await analysis;

    expect(signal?.aborted).toBe(true);
  });

  it('keeps the newer request submitting while an older request aborts', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener(
              'abort',
              () => reject(new DOMException('Aborted', 'AbortError')),
              { once: true },
            );
          }),
      )
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ card: actionCardFixture, source: 'gemini' }),
      } as Response);
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useAnalyze());
    const payload = {
      text: 'My chest hurts.',
      lens: 'medical' as const,
      language: 'en',
      upload: null,
    };
    let firstAnalysis!: Promise<void>;
    let secondAnalysis!: Promise<void>;

    act(() => {
      firstAnalysis = result.current.analyze(payload);
      secondAnalysis = result.current.analyze(payload);
    });
    await act(async () => {
      await Promise.all([firstAnalysis, secondAnalysis]);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.result?.source).toBe('gemini');
  });

  it('uses safe defaults for incomplete responses and non-Error failures', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ card: actionCardFixture }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      } as Response)
      .mockRejectedValueOnce('network failure');
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useAnalyze());
    const payload = {
      text: 'My chest hurts.',
      lens: 'medical' as const,
      language: 'en',
      upload: null,
    };

    await act(async () => result.current.analyze(payload));
    expect(result.current.result?.source).toBe('fallback');
    expect(result.current.result?.groundedEvidence).toBeUndefined();
    expect(result.current.result?.sourceUrls).toBeUndefined();

    await act(async () => result.current.analyze(payload));
    expect(result.current.error).toBe('The situation could not be analyzed.');

    await act(async () => result.current.analyze(payload));
    expect(result.current.error).toBe(
      'The server returned an incomplete action card.',
    );

    await act(async () => result.current.analyze(payload));
    expect(result.current.error).toBe(
      'Something went wrong. Please try again.',
    );
    expect(result.current.isSubmitting).toBe(false);
  });
});
