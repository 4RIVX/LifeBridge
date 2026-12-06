import { CONFIDENCE_BOUNDS } from '@shared/schemas';

export { CONFIDENCE_BOUNDS };

/** Default warning boundary used when verification has no runtime override. */
export const DEFAULT_LOW_CONFIDENCE_THRESHOLD = 0.5;

export const BYTES_PER_MEGABYTE = 1024 * 1024;
export const MAX_CONFIGURED_BYTES = 100 * BYTES_PER_MEGABYTE;
export const MAX_TEXT_CHARACTERS = 1_000_000;
export const MAX_RATE_PER_MINUTE = 1_000_000;
export const MAX_DAILY_ANALYZE_LIMIT = 1_000_000;
export const MAX_WINDOW_MS = 60 * 60 * 1000;
export const MAX_GEMINI_TIMEOUT_MS = 120_000;
export const MAX_GEMINI_ATTEMPTS = 5;
export const MAX_PROXY_HOPS = 10;
export const MAX_FALLBACK_FIELDS = 20;
export const MAX_FALLBACK_SUMMARY_CHARACTERS = 10_000;
export const MAX_ASSET_CACHE_AGE_SECONDS = 31_536_000;

/** Reads a bounded integer environment override or its default. */
export function readInteger(
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) {
    return fallback;
  }
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new Error(
      `${name} must be an integer between ${minimum} and ${maximum}`,
    );
  }
  return value;
}

/** Reads a bounded finite-number environment override or its default. */
export function readNumber(
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) {
    return fallback;
  }
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(
      `${name} must be a number between ${minimum} and ${maximum}`,
    );
  }
  return value;
}
