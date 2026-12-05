import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { analyze } from '../ai/analyze.js';
import { ActionLensSchema } from '../domain/schemas.js';
import { isSupportedFile } from '../lib/fileSignatures.js';

const megabyte = 1024 * 1024;
const analyzeRateLimitPerMinute = 10;

const analyzeRequestSchema = z.object({
  text: z.string().trim().max(8000).optional().default(''),
  lens: ActionLensSchema,
  language: z.string().trim().min(1),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * megabyte,
    files: 1,
    fields: 3,
    fieldSize: megabyte,
    parts: 4,
  },
});

/** Creates the bounded multipart analysis endpoint and its route-specific limiter. */
export function createAnalyzeRouter() {
  const analyzeRouter = Router();

  analyzeRouter.post(
    '/',
    rateLimit({
      windowMs: 60_000,
      limit: analyzeRateLimitPerMinute,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many analysis requests. Please try again later.' },
    }),
    parseMultipart,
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
      response.json(result);
    },
  );

  return analyzeRouter;
}

function parseMultipart(
  request: Parameters<ReturnType<typeof upload.single>>[0],
  response: Parameters<ReturnType<typeof upload.single>>[1],
  next: Parameters<ReturnType<typeof upload.single>>[2],
) {
  upload.single('file')(request, response, (error?: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      const tooLarge =
        error.code === 'LIMIT_FILE_SIZE' || error.code === 'LIMIT_FIELD_VALUE';
      response.status(tooLarge ? 413 : 400).json({
        error: tooLarge ? 'Request body too large' : 'Invalid upload',
      });
      return;
    }

    next(error);
  });
}

function geminiMimeType(mimeType: string) {
  const normalizedType = mimeType.toLowerCase();
  return ['audio/x-wav', 'audio/wave'].includes(normalizedType)
    ? 'audio/wav'
    : normalizedType;
}
