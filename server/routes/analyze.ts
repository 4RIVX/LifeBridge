import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { analyze } from '../ai/analyze.js';
import { getServerConfig } from '../config.js';
import { ActionLensSchema, LanguageCodeSchema } from '@shared/schemas';
import { isSupportedFile } from '../lib/fileSignatures.js';

/** Creates the bounded multipart analysis endpoint and its route-specific limiter. */
export function createAnalyzeRouter() {
  const config = getServerConfig();
  const analyzeRequestSchema = createAnalyzeRequestSchema(
    config.maxAnalyzeTextCharacters,
  );
  const upload = createUploadMiddleware(config);
  const analyzeRouter = Router();

  analyzeRouter.post(
    '/',
    rateLimit({
      windowMs: config.rateLimitWindowMs,
      limit: config.analyzeRateLimitPerMinute,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many analysis requests. Please try again later.' },
    }),
    createMultipartParser(upload),
    async (request, response) => {
      const { text, lens, language } = analyzeRequestSchema.parse(
        request.body ?? {},
      );

      if (
        request.file &&
        !isSupportedFile(request.file.buffer, request.file.mimetype)
      ) {
        response.status(415).json({ error: 'Unsupported file type' });
        return;
      }
      if (!text && !request.file) {
        response.status(400).json({ error: 'Request validation failed' });
        return;
      }

      const result = await analyze(text, lens, language, {
        ...(request.file
          ? {
              attachment: {
                data: request.file.buffer,
                mimeType: geminiMimeType(request.file.mimetype),
              },
            }
          : {}),
      });
      response.locals.analysisMode = result.source;
      response.json(result);
    },
  );

  return analyzeRouter;
}

function createAnalyzeRequestSchema(maxAnalyzeTextCharacters: number) {
  return z
    .object({
      text: z
        .string()
        .trim()
        .max(maxAnalyzeTextCharacters)
        .optional()
        .default(''),
      lens: ActionLensSchema,
      language: LanguageCodeSchema,
    })
    .strict();
}

function createUploadMiddleware(config: ReturnType<typeof getServerConfig>) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: config.maxUploadBytes,
      files: config.multipartMaxFiles,
      fields: config.multipartMaxFields,
      fieldSize: config.multipartFieldSizeBytes,
      parts: config.multipartMaxParts,
    },
  });
}

function createMultipartParser(upload: ReturnType<typeof multer>) {
  const parseSingleFile = upload.single('file');
  return (
    request: Parameters<typeof parseSingleFile>[0],
    response: Parameters<typeof parseSingleFile>[1],
    next: Parameters<typeof parseSingleFile>[2],
  ) => {
    parseSingleFile(request, response, (error?: unknown) => {
      if (!error) {
        next();
        return;
      }

      if (error instanceof multer.MulterError) {
        const tooLarge =
          error.code === 'LIMIT_FILE_SIZE' ||
          error.code === 'LIMIT_FIELD_VALUE';
        response.status(tooLarge ? 413 : 400).json({
          error: tooLarge ? 'Request body too large' : 'Invalid upload',
        });
        return;
      }

      next(error);
    });
  };
}

function geminiMimeType(mimeType: string) {
  const normalizedType = mimeType.toLowerCase();
  return ['audio/x-wav', 'audio/wave'].includes(normalizedType)
    ? 'audio/wav'
    : normalizedType;
}
