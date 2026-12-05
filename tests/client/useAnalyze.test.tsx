import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnalyze } from '../../src/hooks/useAnalyze';
import { actionCardFixture } from './actionCardFixture';

afterEach(() => vi.unstubAllGlobals());

describe('useAnalyze', () => {
  it('submits multipart input, stores the result, and supports field edits', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => ({ card: actionCardFixture, source: 'gemini' }),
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

    act(() => result.current.updateFieldValue(0, 'pain'));
    expect(result.current.result?.card.fields[0].value).toBe('pain');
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
});
