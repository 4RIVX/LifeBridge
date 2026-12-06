import { beforeEach, describe, expect, it, vi } from 'vitest';

const { generateContent, interactionsCreate } = vi.hoisted(() => ({
  generateContent: vi.fn(),
  interactionsCreate: vi.fn(),
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: { generateContent },
    interactions: { create: interactionsCreate },
  })),
}));

import {
  createGeminiClient,
  resolveGeminiClient,
} from '../../server/ai/gemini/client.js';

const groundedParameters = {
  model: 'test-model',
  input: 'A weather warning.',
  systemInstruction: 'Return structured information.',
  responseSchema: {},
  timeoutMs: 1_000,
  maxAttempts: 2,
};

describe('Gemini SDK client adapter', () => {
  beforeEach(() => {
    generateContent.mockReset();
    interactionsCreate.mockReset();
  });

  it('passes the configured timeout and retry count to content generation', async () => {
    generateContent.mockResolvedValueOnce({ text: 'generated response' });
    const client = createGeminiClient({
      apiKey: 'test-api-key',
      timeoutMs: 1_000,
      maxAttempts: 2,
    });

    await expect(
      client.generateContent({
        model: 'test-model',
        contents: 'A weather warning.',
        config: { temperature: 0.2 },
      }),
    ).resolves.toEqual({ text: 'generated response' });
    expect(generateContent).toHaveBeenCalledWith({
      model: 'test-model',
      contents: 'A weather warning.',
      config: {
        temperature: 0.2,
        httpOptions: {
          timeout: 1_000,
          retryOptions: { attempts: 2 },
        },
      },
    });
  });

  it('uses empty grounded output when the SDK omits its optional response fields', async () => {
    interactionsCreate.mockResolvedValueOnce({});
    const client = createGeminiClient({
      apiKey: 'test-api-key',
      timeoutMs: 1_000,
      maxAttempts: 2,
    });

    await expect(
      client.generateGroundedContent?.(groundedParameters),
    ).resolves.toEqual({ text: '', sourceUrls: [] });
  });

  it('filters non-text, malformed, insecure, and invalid citations from model steps', async () => {
    interactionsCreate.mockResolvedValueOnce({
      output_text: 'grounded response',
      steps: [
        null,
        { type: 'reasoning' },
        { type: 'model_output' },
        {
          type: 'model_output',
          content: [
            null,
            { type: 'image' },
            { type: 'text' },
            {
              type: 'text',
              annotations: [
                null,
                {},
                { type: 'url_citation' },
                { type: 'url_citation', url: 12 },
                { type: 'url_citation', url: 'http://unsafe.example/source' },
                { type: 'url_citation', url: 'not a URL' },
                {
                  type: 'url_citation',
                  url: 'https://weather.example.gov/alert',
                },
              ],
            },
          ],
        },
      ],
    });
    const client = createGeminiClient({
      apiKey: 'test-api-key',
      timeoutMs: 1_000,
      maxAttempts: 2,
    });

    await expect(
      client.generateGroundedContent?.(groundedParameters),
    ).resolves.toEqual({
      text: 'grounded response',
      sourceUrls: ['https://weather.example.gov/alert'],
    });
  });

  it('requires an API key unless a client override is provided', () => {
    expect(() =>
      resolveGeminiClient({
        apiKey: '',
        timeoutMs: 1_000,
        maxAttempts: 2,
      }),
    ).toThrow('Gemini API key is not configured');

    const override = { generateContent: vi.fn() };
    expect(
      resolveGeminiClient({
        client: override,
        apiKey: '',
        timeoutMs: 1_000,
        maxAttempts: 2,
      }),
    ).toBe(override);
  });
});
