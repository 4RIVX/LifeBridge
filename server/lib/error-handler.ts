import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

/** Converts validation and parser failures to safe HTTP errors without stack details. */
export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: 'Request validation failed',
      issues: error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    });
    return;
  }

  if (isBodyParserError(error, 'entity.too.large')) {
    response.status(413).json({ error: 'Request body too large' });
    return;
  }

  if (isBodyParserError(error, 'entity.parse.failed')) {
    response.status(400).json({ error: 'Invalid JSON body' });
    return;
  }

  response.status(500).json({ error: 'Internal server error' });
};

function isBodyParserError(error: unknown, type: string) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === type
  );
}
