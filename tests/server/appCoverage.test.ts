import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/app.js';
import { errorHandler } from '../../server/lib/error-handler.js';

afterEach(() => vi.unstubAllEnvs());

describe('server edge cases', () => {
  it('allows configured CORS origins and handles preflight requests', async () => {
    vi.stubEnv('ALLOWED_ORIGINS', 'https://allowed.example');
    const app = createApp();
    const preflight = await request(app)
      .options('/api/health')
      .set('Origin', 'https://allowed.example')
      .set('Access-Control-Request-Method', 'GET');
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://allowed.example');
    const rejected = await request(app)
      .get('/api/health')
      .set('Origin', 'https://unlisted.example');

    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe(
      'https://allowed.example',
    );
    expect(preflight.headers['access-control-allow-methods']).toContain('GET');
    expect(preflight.headers['access-control-allow-headers']).toBe(
      'Content-Type',
    );
    expect(preflight.headers['access-control-allow-headers']).not.toContain(
      'Authorization',
    );
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'https://allowed.example',
    );
    expect(rejected.status).toBe(200);
    expect(rejected.headers['access-control-allow-origin']).toBeUndefined();
    expect(rejected.headers.vary).toContain('Origin');
  });

  it('forwards errors after the response has sent its headers', () => {
    const error = new Error('private internal detail');
    const next = vi.fn() as unknown as NextFunction;

    errorHandler(error, {} as Request, { headersSent: true } as Response, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
