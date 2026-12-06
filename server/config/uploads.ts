import { MAX_ANALYZE_TEXT_CHARACTERS } from '@shared/constants';
import type { ServerConfig } from './types.js';
import {
  BYTES_PER_MEGABYTE,
  MAX_CONFIGURED_BYTES,
  MAX_TEXT_CHARACTERS,
  readInteger,
} from './shared.js';

/** Reads request-body and multipart-upload bounds. */
export function readUploadConfig(): Pick<
  ServerConfig,
  | 'jsonBodyLimitBytes'
  | 'maxAnalyzeTextCharacters'
  | 'maxUploadBytes'
  | 'multipartFieldSizeBytes'
  | 'multipartMaxFiles'
  | 'multipartMaxFields'
  | 'multipartMaxParts'
> {
  const multipartMaxFields = readInteger('MULTIPART_MAX_FIELDS', 3, 3, 100);
  const multipartMaxParts = readInteger('MULTIPART_MAX_PARTS', 4, 4, 101);
  if (multipartMaxParts < multipartMaxFields + 1) {
    throw new Error(
      'MULTIPART_MAX_PARTS must allow every configured field and one file',
    );
  }
  return {
    jsonBodyLimitBytes: readInteger(
      'JSON_BODY_LIMIT_BYTES',
      BYTES_PER_MEGABYTE,
      1,
      MAX_CONFIGURED_BYTES,
    ),
    maxAnalyzeTextCharacters: readInteger(
      'MAX_ANALYZE_TEXT_CHARS',
      MAX_ANALYZE_TEXT_CHARACTERS,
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
  };
}
