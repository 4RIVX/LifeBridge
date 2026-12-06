import { afterEach, describe, expect, it, vi } from 'vitest';
import { getServerConfig } from '../../server/config.js';

afterEach(() => vi.unstubAllEnvs());

const configEnvironmentNames = [
  'ALLOWED_ORIGINS',
  'PORT',
  'TRUST_PROXY_HOPS',
  'RATE_LIMIT_PER_MIN',
  'ANALYZE_RATE_LIMIT_PER_MIN',
  'ANALYZE_DAILY_GLOBAL_LIMIT',
  'RATE_LIMIT_WINDOW_MS',
  'JSON_BODY_LIMIT_BYTES',
  'MAX_ANALYZE_TEXT_CHARS',
  'MAX_UPLOAD_BYTES',
  'MULTIPART_FIELD_SIZE_BYTES',
  'MULTIPART_MAX_FIELDS',
  'MULTIPART_MAX_PARTS',
  'GEMINI_TIMEOUT_MS',
  'GEMINI_MAX_ATTEMPTS',
  'LOW_CONFIDENCE_THRESHOLD',
  'FALLBACK_MAX_FIELDS',
  'FALLBACK_SUMMARY_MAX_CHARS',
  'FALLBACK_PATTERN_CONFIDENCE',
  'FALLBACK_GENERIC_CONFIDENCE',
  'STATIC_ASSET_MAX_AGE_SECONDS',
] as const;

describe('server configuration', () => {
  it('provides validated defaults for server, upload, and analysis limits', () => {
    for (const name of configEnvironmentNames) {
      vi.stubEnv(name, '');
    }

    expect(getServerConfig()).toEqual({
      port: 3000,
      trustProxyHops: 1,
      allowedOrigins: [],
      rateLimitPerMinute: 60,
      analyzeRateLimitPerMinute: 10,
      analyzeDailyGlobalLimit: 500,
      rateLimitWindowMs: 60_000,
      jsonBodyLimitBytes: 1_048_576,
      maxAnalyzeTextCharacters: 8_000,
      maxUploadBytes: 5_242_880,
      multipartFieldSizeBytes: 1_048_576,
      multipartMaxFiles: 1,
      multipartMaxFields: 3,
      multipartMaxParts: 4,
      geminiTimeoutMs: 20_000,
      geminiMaxAttempts: 2,
      lowConfidenceThreshold: 0.5,
      fallbackMaxFields: 3,
      fallbackSummaryMaxCharacters: 240,
      fallbackPatternConfidence: 0.8,
      fallbackGenericConfidence: 0.6,
      staticAssetMaxAgeSeconds: 31_536_000,
    });
  });

  it('uses validated environment overrides and checks multipart relationships', () => {
    vi.stubEnv('PORT', '8080');
    vi.stubEnv(
      'ALLOWED_ORIGINS',
      'https://allowed.example,http://localhost:5173',
    );
    vi.stubEnv('RATE_LIMIT_PER_MIN', '24');
    vi.stubEnv('ANALYZE_RATE_LIMIT_PER_MIN', '3');
    vi.stubEnv('ANALYZE_DAILY_GLOBAL_LIMIT', '750');
    vi.stubEnv('MAX_ANALYZE_TEXT_CHARS', '12000');
    vi.stubEnv('MAX_UPLOAD_BYTES', '2097152');
    vi.stubEnv('GEMINI_TIMEOUT_MS', '7500');
    vi.stubEnv('GEMINI_MAX_ATTEMPTS', '3');
    vi.stubEnv('LOW_CONFIDENCE_THRESHOLD', '0.3');
    vi.stubEnv('FALLBACK_PATTERN_CONFIDENCE', '0.7');
    vi.stubEnv('MULTIPART_MAX_FIELDS', '4');
    vi.stubEnv('MULTIPART_MAX_PARTS', '5');

    expect(getServerConfig()).toMatchObject({
      port: 8080,
      allowedOrigins: ['https://allowed.example', 'http://localhost:5173'],
      rateLimitPerMinute: 24,
      analyzeRateLimitPerMinute: 3,
      analyzeDailyGlobalLimit: 750,
      maxAnalyzeTextCharacters: 12_000,
      maxUploadBytes: 2_097_152,
      geminiTimeoutMs: 7_500,
      geminiMaxAttempts: 3,
      lowConfidenceThreshold: 0.3,
      fallbackPatternConfidence: 0.7,
      multipartMaxFields: 4,
      multipartMaxParts: 5,
    });
  });

  it.each([
    ['PORT', '65536'],
    ['ALLOWED_ORIGINS', 'https://*.example.com'],
    ['ALLOWED_ORIGINS', 'https://allowed.example/path'],
    ['ALLOWED_ORIGINS', 'ftp://allowed.example'],
    ['ALLOWED_ORIGINS', 'https://[invalid'],
    ['ALLOWED_ORIGINS', 'https://user:pass@allowed.example'],
    ['ALLOWED_ORIGINS', 'https://allowed.example?query=1'],
    ['RATE_LIMIT_PER_MIN', '0'],
    ['ANALYZE_DAILY_GLOBAL_LIMIT', '0'],
    ['ANALYZE_DAILY_GLOBAL_LIMIT', '1000001'],
    ['RATE_LIMIT_WINDOW_MS', '999'],
    ['MAX_UPLOAD_BYTES', '104857601'],
    ['MAX_ANALYZE_TEXT_CHARS', '1.5'],
    ['GEMINI_TIMEOUT_MS', 'invalid'],
    ['GEMINI_MAX_ATTEMPTS', '6'],
    ['LOW_CONFIDENCE_THRESHOLD', '1.1'],
    ['FALLBACK_PATTERN_CONFIDENCE', '-0.1'],
    ['MULTIPART_MAX_FIELDS', '2'],
    ['STATIC_ASSET_MAX_AGE_SECONDS', '-1'],
  ])('rejects invalid %s values', (name, value) => {
    vi.stubEnv(name, value);

    expect(() => getServerConfig()).toThrow(name);
  });

  it('rejects multipart part limits that cannot fit configured fields and a file', () => {
    vi.stubEnv('MULTIPART_MAX_FIELDS', '4');
    vi.stubEnv('MULTIPART_MAX_PARTS', '4');

    expect(() => getServerConfig()).toThrow(
      'MULTIPART_MAX_PARTS must allow every configured field and one file',
    );
  });
});
