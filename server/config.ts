import type { Urgency } from './domain/schemas.js';

const BYTES_PER_MEGABYTE = 1024 * 1024;
const MAX_RATE_PER_MINUTE = 1_000_000;
const MAX_WINDOW_MS = 60 * 60 * 1000;
const MAX_CONFIGURED_BYTES = 100 * BYTES_PER_MEGABYTE;
const MAX_TEXT_CHARACTERS = 1_000_000;
const MAX_GEMINI_TIMEOUT_MS = 120_000;
const MAX_GEMINI_ATTEMPTS = 5;
const MAX_PROXY_HOPS = 10;
const MAX_FALLBACK_FIELDS = 20;
const MAX_FALLBACK_SUMMARY_CHARACTERS = 10_000;
const MAX_ASSET_CACHE_AGE_SECONDS = 31_536_000;

/** Fixed confidence range accepted by the action-card contract. */
export const CONFIDENCE_BOUNDS = Object.freeze({ min: 0, max: 1 });

/** Default warning boundary used when verification is called without runtime config. */
export const DEFAULT_LOW_CONFIDENCE_THRESHOLD = 0.5;

/** Numeric ordering used to compare urgency floors consistently. */
export const URGENCY_RANK: Readonly<Record<Urgency, number>> = {
  INFO: 0,
  ROUTINE: 1,
  URGENT: 2,
  CRITICAL: 3,
};

/** Validated runtime settings shared by server middleware and analysis modules. */
export interface ServerConfig {
  port: number;
  trustProxyHops: number;
  rateLimitPerMinute: number;
  analyzeRateLimitPerMinute: number;
  rateLimitWindowMs: number;
  jsonBodyLimitBytes: number;
  maxAnalyzeTextCharacters: number;
  maxUploadBytes: number;
  multipartFieldSizeBytes: number;
  multipartMaxFiles: number;
  multipartMaxFields: number;
  multipartMaxParts: number;
  geminiTimeoutMs: number;
  geminiMaxAttempts: number;
  lowConfidenceThreshold: number;
  fallbackMaxFields: number;
  fallbackSummaryMaxCharacters: number;
  fallbackPatternConfidence: number;
  fallbackGenericConfidence: number;
  staticAssetMaxAgeSeconds: number;
}

/** Reads environment overrides and rejects values outside safe operational bounds. */
export function getServerConfig(): ServerConfig {
  const multipartMaxFields = readInteger('MULTIPART_MAX_FIELDS', 3, 3, 100);
  const multipartMaxParts = readInteger('MULTIPART_MAX_PARTS', 4, 4, 101);
  if (multipartMaxParts < multipartMaxFields + 1) {
    throw new Error(
      'MULTIPART_MAX_PARTS must allow every configured field and one file',
    );
  }

  return {
    port: readInteger('PORT', 3000, 1, 65_535),
    trustProxyHops: readInteger('TRUST_PROXY_HOPS', 1, 0, MAX_PROXY_HOPS),
    rateLimitPerMinute: readInteger(
      'RATE_LIMIT_PER_MIN',
      60,
      1,
      MAX_RATE_PER_MINUTE,
    ),
    analyzeRateLimitPerMinute: readInteger(
      'ANALYZE_RATE_LIMIT_PER_MIN',
      10,
      1,
      MAX_RATE_PER_MINUTE,
    ),
    rateLimitWindowMs: readInteger(
      'RATE_LIMIT_WINDOW_MS',
      60_000,
      1_000,
      MAX_WINDOW_MS,
    ),
    jsonBodyLimitBytes: readInteger(
      'JSON_BODY_LIMIT_BYTES',
      BYTES_PER_MEGABYTE,
      1,
      MAX_CONFIGURED_BYTES,
    ),
    maxAnalyzeTextCharacters: readInteger(
      'MAX_ANALYZE_TEXT_CHARS',
      8_000,
      1,
      MAX_TEXT_CHARACTERS,
    ),
    maxUploadBytes: readInteger(
      'MAX_UPLOAD_BYTES',
      5 * BYTES_PER_MEGABYTE,
      1,
      MAX_CONFIGURED_BYTES,
    ),
    multipartFieldSizeBytes: readInteger(
      'MULTIPART_FIELD_SIZE_BYTES',
      BYTES_PER_MEGABYTE,
      1,
      MAX_CONFIGURED_BYTES,
    ),
    multipartMaxFiles: 1,
    multipartMaxFields,
    multipartMaxParts,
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
    lowConfidenceThreshold: readNumber(
      'LOW_CONFIDENCE_THRESHOLD',
      DEFAULT_LOW_CONFIDENCE_THRESHOLD,
      CONFIDENCE_BOUNDS.min,
      CONFIDENCE_BOUNDS.max,
    ),
    fallbackMaxFields: readInteger(
      'FALLBACK_MAX_FIELDS',
      3,
      1,
      MAX_FALLBACK_FIELDS,
    ),
    fallbackSummaryMaxCharacters: readInteger(
      'FALLBACK_SUMMARY_MAX_CHARS',
      240,
      1,
      MAX_FALLBACK_SUMMARY_CHARACTERS,
    ),
    fallbackPatternConfidence: readNumber(
      'FALLBACK_PATTERN_CONFIDENCE',
      0.8,
      CONFIDENCE_BOUNDS.min,
      CONFIDENCE_BOUNDS.max,
    ),
    fallbackGenericConfidence: readNumber(
      'FALLBACK_GENERIC_CONFIDENCE',
      0.6,
      CONFIDENCE_BOUNDS.min,
      CONFIDENCE_BOUNDS.max,
    ),
    staticAssetMaxAgeSeconds: readInteger(
      'STATIC_ASSET_MAX_AGE_SECONDS',
      MAX_ASSET_CACHE_AGE_SECONDS,
      0,
      MAX_ASSET_CACHE_AGE_SECONDS,
    ),
  };
}

function readInteger(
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

function readNumber(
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
