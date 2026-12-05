import type { ServerConfig } from './types.js';
import {
  MAX_GEMINI_ATTEMPTS,
  MAX_GEMINI_TIMEOUT_MS,
  readInteger,
} from './shared.js';

/** Reads Gemini request timeout and retry bounds. */
export function readGeminiConfig(): Pick<
  ServerConfig,
  'geminiTimeoutMs' | 'geminiMaxAttempts'
> {
  return {
    geminiTimeoutMs: readInteger(
      'GEMINI_TIMEOUT_MS',
      20_000,
      1_000,
      MAX_GEMINI_TIMEOUT_MS,
    ),
    geminiMaxAttempts: readInteger(
      'GEMINI_MAX_ATTEMPTS',
      2,
      1,
      MAX_GEMINI_ATTEMPTS,
    ),
  };
}
