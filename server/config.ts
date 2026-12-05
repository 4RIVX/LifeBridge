import type { Urgency } from './domain/schemas.js';
import { readGeminiConfig } from './config/gemini.js';
import { readLimitConfig } from './config/limits.js';
import { readSecurityConfig } from './config/security.js';
import { readUploadConfig } from './config/uploads.js';
import type { ServerConfig } from './config/types.js';

export { CONFIDENCE_BOUNDS } from './config/shared.js';
export { DEFAULT_LOW_CONFIDENCE_THRESHOLD } from './config/shared.js';
export type { ServerConfig } from './config/types.js';

/** Numeric ordering used to compare urgency floors consistently. */
export const URGENCY_RANK: Readonly<Record<Urgency, number>> = {
  INFO: 0,
  ROUTINE: 1,
  URGENT: 2,
  CRITICAL: 3,
};

/** Aggregates validated settings from focused configuration readers. */
export function getServerConfig(): ServerConfig {
  return {
    ...readSecurityConfig(),
    ...readLimitConfig(),
    ...readUploadConfig(),
    ...readGeminiConfig(),
  };
}
