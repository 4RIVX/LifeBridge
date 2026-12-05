import { getServerConfig } from '../../config.js';
import { getLensConfig } from '../../domain/lenses/index.js';
import type { ActionLens, LanguageCode } from '../../domain/schemas.js';
import { createAttachmentParts } from './attachment.js';
import { resolveGeminiClient } from './client.js';
import type { GeminiAttachment, GeminiClient } from './client.js';
import { buildGeminiPrompt, systemInstruction } from './prompts.js';
import { createActionCardResponseSchema } from './responseSchema.js';

/** Input options for schema-constrained Gemini card generation. */
export interface GeminiCardOptions {
  input: string;
  lens: ActionLens;
  language: LanguageCode;
  attachment?: GeminiAttachment;
  client?: GeminiClient;
}

/** Generates untrusted schema-constrained card JSON for later verification. */
export async function generateGeminiCard({
  input,
  lens,
  language,
  attachment,
  client: injectedClient,
}: GeminiCardOptions): Promise<unknown> {
  const config = getServerConfig();
  const client = resolveGeminiClient({
    client: injectedClient,
    apiKey: process.env.GEMINI_API_KEY?.trim(),
    timeoutMs: config.geminiTimeoutMs,
    maxAttempts: config.geminiMaxAttempts,
  });
  const lensConfig = getLensConfig(lens);
  const response = await client.generateContent({
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: buildGeminiPrompt({
              input,
              lens,
              language,
              hasAttachment: Boolean(attachment),
            }),
          },
          ...createAttachmentParts(attachment),
        ],
      },
    ],
    config: {
      systemInstruction: `${systemInstruction}\nLens-specific guidance: ${lensConfig.promptAddendum}`,
      responseMimeType: 'application/json',
      responseSchema: createActionCardResponseSchema(lensConfig.schemaHints),
      httpOptions: {
        timeout: config.geminiTimeoutMs,
        retryOptions: { attempts: config.geminiMaxAttempts },
      },
    },
  });
  if (!response.text?.trim()) {
    throw new Error('Gemini returned an empty response');
  }
  return JSON.parse(response.text) as unknown;
}

export { generateGroundedGeminiCard } from './grounding.js';
export type {
  GeminiAttachment,
  GeminiClient,
  GroundedGenerateParameters,
  GroundedGenerateResponse,
} from './client.js';
export type { GroundedGeminiOptions } from './grounding.js';
