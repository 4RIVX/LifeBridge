import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { analyze } from '../ai/analyze.js';
import { ActionLensSchema } from '../domain/schemas.js';

const megabyte = 1024 * 1024;
const analyzeRateLimitPerMinute = 10;

const analyzeRequestSchema = z.object({
  text: z.string().trim().max(8000).optional().default(''),
  lens: ActionLensSchema,
  language: z.string().trim().min(1),
});

const allowedMimeTypes: Record<string, readonly string[]> = {
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
  webm: ['audio/webm'],
  wav: ['audio/wav', 'audio/x-wav', 'audio/wave'],
  mp3: ['audio/mpeg', 'audio/mp3'],
  pdf: ['application/pdf'],
};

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

      if (request.file && !isSupportedFile(request.file)) {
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

function isSupportedFile(file: Express.Multer.File) {
  const type = detectFileType(file.buffer);
  return (
    type !== undefined &&
    allowedMimeTypes[type].includes(file.mimetype.toLowerCase())
  );
}

function detectFileType(
  buffer: Buffer,
): keyof typeof allowedMimeTypes | undefined {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpeg';
  }

  if (
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  if (buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return 'webm';
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return 'wav';
  }

  if (buffer.toString('ascii', 0, 5) === '%PDF-') {
    return 'pdf';
  }

  if (
    buffer.toString('ascii', 0, 3) === 'ID3' ||
    (buffer[0] === 0xff &&
      buffer.length >= 2 &&
      (buffer[1] & 0xe0) === 0xe0 &&
      (buffer[1] & 0x06) !== 0)
  ) {
    return 'mp3';
  }

  return undefined;
}
