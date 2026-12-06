import type { ServerConfig } from './types.js';
import {
  CONFIDENCE_BOUNDS,
  DEFAULT_LOW_CONFIDENCE_THRESHOLD,
  MAX_ASSET_CACHE_AGE_SECONDS,
  MAX_DAILY_ANALYZE_LIMIT,
  MAX_FALLBACK_FIELDS,
  MAX_FALLBACK_SUMMARY_CHARACTERS,
  MAX_RATE_PER_MINUTE,
  MAX_WINDOW_MS,
  readInteger,
  readNumber,
} from './shared.js';

/** Reads throttling, cache, confidence, and fallback policy limits. */
export function readLimitConfig(): Pick<
  ServerConfig,
  | 'rateLimitPerMinute'
  | 'analyzeRateLimitPerMinute'
  | 'analyzeDailyGlobalLimit'
  | 'rateLimitWindowMs'
  | 'lowConfidenceThreshold'
  | 'fallbackMaxFields'
  | 'fallbackSummaryMaxCharacters'
  | 'fallbackPatternConfidence'
  | 'fallbackGenericConfidence'
  | 'staticAssetMaxAgeSeconds'
> {
  return {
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
    analyzeDailyGlobalLimit: readInteger(
      'ANALYZE_DAILY_GLOBAL_LIMIT',
      500,
      1,
      MAX_DAILY_ANALYZE_LIMIT,
    ),
    rateLimitWindowMs: readInteger(
      'RATE_LIMIT_WINDOW_MS',
      60_000,
      1_000,
      MAX_WINDOW_MS,
    ),
    ...readFallbackLimits(),
  };
}

function readFallbackLimits(): Pick<
  ServerConfig,
  | 'lowConfidenceThreshold'
  | 'fallbackMaxFields'
  | 'fallbackSummaryMaxCharacters'
  | 'fallbackPatternConfidence'
  | 'fallbackGenericConfidence'
  | 'staticAssetMaxAgeSeconds'
> {
  return {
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
