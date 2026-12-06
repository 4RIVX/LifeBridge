/** Validated runtime settings shared by server middleware and analysis modules. */
export interface ServerConfig {
  port: number;
  trustProxyHops: number;
  allowedOrigins: string[];
  rateLimitPerMinute: number;
  analyzeRateLimitPerMinute: number;
  analyzeDailyGlobalLimit: number;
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
