import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/** Logs safe request metadata with a unique identifier. */
export function requestLogger(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const requestId = randomUUID();
  const path = request.path;
  const startedAt = process.hrtime.bigint();
  response.setHeader('X-Request-Id', requestId);
  response.once('finish', () => {
    const status = response.statusCode;
    let level: 'error' | 'info' | 'warn' = 'info';
    if (status >= 400) {
      level = 'warn';
    }
    if (status >= 500) {
      level = 'error';
    }

    const analysisMode = response.locals.analysisMode;
    let mode: 'fallback' | 'gemini' | null = null;
    if (analysisMode === 'gemini' || analysisMode === 'fallback') {
      mode = analysisMode;
    }

    const elapsedNs = process.hrtime.bigint() - startedAt;
    const durationMs = Number(elapsedNs) / 1_000_000;
    const logEntry = {
      level,
      requestId,
      method: request.method,
      path,
      status,
      durationMs,
      mode,
    };
    console.log(JSON.stringify(logEntry));
  });
  next();
}
